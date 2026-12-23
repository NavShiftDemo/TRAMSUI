import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckSquare, ListFilter, Square, Users } from 'lucide-react';
import { Alert, Spinner } from '@/components/feedback';
import { Badge, Button, Input, Modal, Select } from '@/components/ui';
import { jobPaymentsService, jobsService } from '@/services/modules.service';
import { CustomerDropdownDto, JobDto, JobStatusType, SettlementType } from '@/types';
import { useTranslation } from '@/hooks';
import { useToastStore } from '@/store';
import { extractErrorMessage, formatCurrency, validateCurrencyAmount } from '@/utils';
import { formatEnumLabel, getJobStatusBadgeColor } from './jobOptions';

interface ClientPaymentModalProps {
  isOpen: boolean;
  customers: CustomerDropdownDto[];
  allJobs: JobDto[];
  initialCustomerId?: number | null;
  initialJobId?: number | null;
  onClose: () => void;
  onSaved: () => void;
}

interface AllocationRow {
  job: JobDto;
  due: number;
  appliedCollected: number;
  appliedDiscount: number;
  appliedTotal: number;
  remainingAfter: number;
  nextStatus: SettlementType | null;
}

const paymentModeOptions = [
  { value: 'UPI', label: 'UPI' },
  { value: 'Cash', label: 'Cash' },
  { value: 'Bank Transfer', label: 'Bank Transfer' },
  { value: 'Cheque', label: 'Cheque' },
];

function getJobDue(job: JobDto): number {
  return Math.max(0, Number(job.balanceAmount ?? job.totalAmount ?? 0));
}

export const ClientPaymentModal: React.FC<ClientPaymentModalProps> = ({
  isOpen,
  customers,
  allJobs,
  initialCustomerId,
  initialJobId,
  onClose,
  onSaved,
}) => {
  const { t } = useTranslation();
  const toastSuccess = useToastStore((s) => s.success);

  const [customerId, setCustomerId] = useState('');
  const [clientJobs, setClientJobs] = useState<JobDto[]>([]);
  const [statusFilters, setStatusFilters] = useState<JobStatusType[]>([]);
  const [filterOpen, setFilterOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement | null>(null);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [selectedJobIds, setSelectedJobIds] = useState<number[]>([]);
  const [collectedAmount, setCollectedAmount] = useState('');
  const [discount, setDiscount] = useState('');
  const [paymentType, setPaymentType] = useState('UPI');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const unpaidSummaryByCustomer = useMemo(() => {
    const map = new Map<number, { count: number; totalDue: number }>();
    for (const j of allJobs) {
      if (j.jobStatus === JobStatusType.Cancelled) continue;
      const due = getJobDue(j);
      if (due <= 0.01) continue;
      const existing = map.get(j.customerId) ?? { count: 0, totalDue: 0 };
      map.set(j.customerId, {
        count: existing.count + 1,
        totalDue: existing.totalDue + due,
      });
    }
    return map;
  }, [allJobs]);

  const customerOptions = useMemo(
    () =>
      customers.map((c) => {
        const stats = unpaidSummaryByCustomer.get(c.userId);
        const suffix = stats
          ? ` — ${stats.count} ${stats.count === 1 ? 'job' : 'jobs'} • ${formatCurrency(stats.totalDue)} due`
          : '';
        return {
          value: c.userId,
          label: `${c.name}${c.phoneNo ? ` (${c.phoneNo})` : ''}${suffix}`,
        };
      }),
    [customers, unpaidSummaryByCustomer]
  );

  const resetModalState = useCallback(() => {
    setCustomerId('');
    setClientJobs([]);
    setStatusFilters([]);
    setFilterOpen(false);
    setSelectedJobIds([]);
    setCollectedAmount('');
    setDiscount('');
    setPaymentType('UPI');
    setFormError('');
    setSaving(false);
  }, []);

  const loadClientUnpaidJobs = useCallback(
    async (cid: number, preselectJobId?: number | null) => {
      setLoadingJobs(true);
      setFormError('');
      try {
        const res = await jobsService.getAll({
          customerId: cid,
          pageNumber: 1,
          pageSize: 100,
        });
        const unpaid = (res.items || [])
          .filter((j) => j.jobStatus !== JobStatusType.Cancelled && getJobDue(j) > 0.01)
          .sort((a, b) => {
            if (preselectJobId) {
              if (a.jobId === preselectJobId && b.jobId !== preselectJobId) return -1;
              if (b.jobId === preselectJobId && a.jobId !== preselectJobId) return 1;
            }
            const dateCmp = String(a.jobStartDate || '').localeCompare(String(b.jobStartDate || ''));
            return dateCmp !== 0 ? dateCmp : a.jobId - b.jobId;
          });
        setClientJobs(unpaid);
        if (preselectJobId) {
          setSelectedJobIds(unpaid.some((j) => j.jobId === preselectJobId) ? [preselectJobId] : []);
        } else {
          setSelectedJobIds(unpaid.map((j) => j.jobId));
        }
      } catch (err) {
        setClientJobs([]);
        setSelectedJobIds([]);
        setFormError(extractErrorMessage(err, 'Could not load unpaid jobs for the selected client.'));
      } finally {
        setLoadingJobs(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!isOpen) {
      resetModalState();
      return;
    }
    if (initialCustomerId && initialCustomerId > 0) {
      setCustomerId(String(initialCustomerId));
      setStatusFilters([]);
      setFilterOpen(false);
      setFormError('');
      void loadClientUnpaidJobs(initialCustomerId, initialJobId);
    }
  }, [isOpen, initialCustomerId, initialJobId, resetModalState, loadClientUnpaidJobs]);

  useEffect(() => {
    if (!filterOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setFilterOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFilterOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [filterOpen]);

  const handleCustomerChange = (nextVal: string) => {
    setCustomerId(nextVal);
    setStatusFilters([]);
    setFilterOpen(false);
    setFormError('');
    const num = Number(nextVal);
    if (!nextVal || Number.isNaN(num) || num <= 0) {
      setClientJobs([]);
      setSelectedJobIds([]);
      return;
    }
    void loadClientUnpaidJobs(num);
  };

  const statusCounts = useMemo(() => {
    let completed = 0;
    let inProgress = 0;
    let scheduled = 0;
    for (const j of clientJobs) {
      if (j.jobStatus === JobStatusType.Completed) completed += 1;
      else if (j.jobStatus === JobStatusType.In_Progress) inProgress += 1;
      else if (j.jobStatus === JobStatusType.Scheduled) scheduled += 1;
    }
    return {
      all: clientJobs.length,
      completed,
      inProgress,
      scheduled,
    };
  }, [clientJobs]);

  const filteredClientJobs = useMemo(() => {
    if (statusFilters.length === 0) return clientJobs;
    const allowed = new Set(statusFilters);
    return clientJobs.filter((j) => allowed.has(j.jobStatus));
  }, [clientJobs, statusFilters]);

  const selectedSet = useMemo(() => new Set(selectedJobIds), [selectedJobIds]);

  const selectedJobs = useMemo(
    () => filteredClientJobs.filter((j) => selectedSet.has(j.jobId)),
    [filteredClientJobs, selectedSet]
  );

  const selectedTotalDue = useMemo(
    () => selectedJobs.reduce((sum, j) => sum + getJobDue(j), 0),
    [selectedJobs]
  );

  const syncSelectionForStatuses = (nextStatuses: JobStatusType[]) => {
    const allowed = nextStatuses.length > 0 ? new Set(nextStatuses) : null;
    const visibleIds = new Set(
      (allowed ? clientJobs.filter((j) => allowed.has(j.jobStatus)) : clientJobs).map((j) => j.jobId)
    );
    setSelectedJobIds((prev) => prev.filter((id) => visibleIds.has(id)));
  };

  const toggleStatusFilter = (status: JobStatusType) => {
    setFormError('');
    setStatusFilters((prev) => {
      const next = prev.includes(status) ? prev.filter((s) => s !== status) : [...prev, status];
      syncSelectionForStatuses(next);
      return next;
    });
  };

  const clearStatusFilters = () => {
    setFormError('');
    setStatusFilters([]);
    syncSelectionForStatuses([]);
  };

  const toggleJobSelection = (jobId: number) => {
    setFormError('');
    setSelectedJobIds((prev) =>
      prev.includes(jobId) ? prev.filter((id) => id !== jobId) : [...prev, jobId]
    );
  };

  const allSelected =
    filteredClientJobs.length > 0 && selectedJobs.length === filteredClientJobs.length;

  const toggleSelectAll = () => {
    setFormError('');
    if (allSelected) {
      const visibleIds = new Set(filteredClientJobs.map((j) => j.jobId));
      setSelectedJobIds((prev) => prev.filter((id) => !visibleIds.has(id)));
    } else {
      setSelectedJobIds(filteredClientJobs.map((j) => j.jobId));
    }
  };

  const parsedCollected = useMemo(() => {
    if (collectedAmount.trim() === '') return 0;
    const n = Number(collectedAmount);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  }, [collectedAmount]);

  const parsedDiscount = useMemo(() => {
    if (discount.trim() === '') return 0;
    const n = Number(discount);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  }, [discount]);

  const allocationPreview = useMemo(() => {
    const rows = new Map<number, AllocationRow>();
    let remCollected = parsedCollected;
    let remDiscount = parsedDiscount;
    let fullyPaidCount = 0;
    let partiallyPaidCount = 0;

    for (const job of selectedJobs) {
      const due = getJobDue(job);
      const allocCollected = Math.min(due, remCollected);
      const dueAfterCash = due - allocCollected;
      const allocDiscount = Math.min(dueAfterCash, remDiscount);
      const appliedTotal = allocCollected + allocDiscount;

      remCollected -= allocCollected;
      remDiscount -= allocDiscount;

      const remainingAfter = Math.max(0, due - appliedTotal);
      let nextStatus: SettlementType | null = null;
      if (appliedTotal > 0) {
        if (remainingAfter <= 0.01) {
          nextStatus = SettlementType.Fully_Paid;
          fullyPaidCount += 1;
        } else {
          nextStatus = SettlementType.Partially_Paid;
          partiallyPaidCount += 1;
        }
      }

      rows.set(job.jobId, {
        job,
        due,
        appliedCollected: allocCollected,
        appliedDiscount: allocDiscount,
        appliedTotal,
        remainingAfter,
        nextStatus,
      });
    }

    return {
      rows,
      fullyPaidCount,
      partiallyPaidCount,
      totalApplied: parsedCollected + parsedDiscount,
      remainingBalanceAfter: Math.max(0, selectedTotalDue - (parsedCollected + parsedDiscount)),
    };
  }, [selectedJobs, parsedCollected, parsedDiscount, selectedTotalDue]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cid = Number(customerId);
    if (!customerId || Number.isNaN(cid) || cid <= 0) {
      setFormError('Select a client to record payment.');
      return;
    }

    if (selectedJobs.length === 0) {
      setFormError('Select at least one unpaid job for this client.');
      return;
    }

    const colErr = collectedAmount.trim() !== '' ? validateCurrencyAmount(collectedAmount) : null;
    if (colErr) {
      setFormError(colErr);
      return;
    }

    const discErr = discount.trim() !== '' ? validateCurrencyAmount(discount) : null;
    if (discErr) {
      setFormError(discErr);
      return;
    }

    const totalApplied = parsedCollected + parsedDiscount;
    if (totalApplied <= 0) {
      setFormError('Enter a collected amount or discount greater than zero.');
      return;
    }

    if (totalApplied > selectedTotalDue + 0.01) {
      setFormError(
        `Total payment (${formatCurrency(totalApplied)}) exceeds the selected jobs due (${formatCurrency(selectedTotalDue)}).`
      );
      return;
    }

    setSaving(true);
    try {
      const res = await jobPaymentsService.createClientBatch({
        customerId: cid,
        jobIds: selectedJobs.map((j) => j.jobId),
        collectedAmount: Number(parsedCollected.toFixed(2)),
        discount: parsedDiscount > 0 ? Number(parsedDiscount.toFixed(2)) : null,
        paymentType: paymentType || null,
      });
      toastSuccess(res.message || 'Client payment recorded successfully.');
      onSaved();
      onClose();
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Failed to record client payment.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Record Client Payment"
      subtitle="Select a client and check the jobs being paid"
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && <Alert type="error" message={formError} />}

        <Select
          id="client-payment-customer"
          label="Customer / Client"
          required
          searchable
          clearable
          placeholder="Search and select client..."
          value={customerId}
          options={customerOptions}
          onChange={(e) => handleCustomerChange(e.target.value)}
        />

        {customerId && (
          <div className="rounded-xl border border-line bg-elevated/40">
            <div className="px-3.5 py-2.5 border-b border-line bg-surface/60 rounded-t-xl flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-accent-text shrink-0" />
                <span className="text-xs font-semibold text-ink">
                  {t('Unpaid Jobs')} ({filteredClientJobs.length})
                </span>
                {selectedJobs.length > 0 && (
                  <Badge color="blue">
                    {selectedJobs.length} {t('selected')}
                  </Badge>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                {clientJobs.length > 0 && (
                  <div ref={filterRef} className="relative">
                    <button
                      type="button"
                      onClick={() => setFilterOpen((o) => !o)}
                      aria-expanded={filterOpen}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                        statusFilters.length > 0 || filterOpen
                          ? 'bg-accent/15 border-accent text-accent-text'
                          : 'bg-surface border-line text-secondary hover:text-ink hover:border-line-strong'
                      }`}
                    >
                      <ListFilter className="w-3.5 h-3.5" />
                      <span>{t('Filter')}</span>
                      {statusFilters.length > 0 && (
                        <span className="px-1.5 py-0.2 rounded-full bg-accent text-accent-ink text-[10px] font-semibold leading-tight">
                          {statusFilters.length}
                        </span>
                      )}
                    </button>

                    {filterOpen && (
                      <div className="absolute right-0 mt-1.5 w-56 rounded-xl border border-line bg-surface shadow-xl z-30 p-2 space-y-1.5">
                        <div className="flex items-center justify-between px-1.5 py-1 border-b border-line">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-secondary">
                            {t('Job Status')}
                          </span>
                          {statusFilters.length > 0 && (
                            <button
                              type="button"
                              onClick={clearStatusFilters}
                              className="text-[11px] font-medium text-accent-text hover:underline"
                            >
                              {t('Clear')}
                            </button>
                          )}
                        </div>

                        {[
                          { status: JobStatusType.Completed, label: 'Completed', count: statusCounts.completed },
                          { status: JobStatusType.In_Progress, label: 'In Progress', count: statusCounts.inProgress },
                          { status: JobStatusType.Scheduled, label: 'Scheduled', count: statusCounts.scheduled },
                        ].map((opt) => {
                          const isChecked = statusFilters.includes(opt.status);
                          return (
                            <label
                              key={opt.status}
                              className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-xs cursor-pointer transition-colors ${
                                isChecked
                                  ? 'bg-accent/10 text-ink font-medium'
                                  : 'text-secondary hover:bg-subtle hover:text-ink'
                              }`}
                            >
                              <span className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => toggleStatusFilter(opt.status)}
                                  className="w-3.5 h-3.5 rounded border-line-strong bg-surface accent-accent"
                                />
                                <span>{t(opt.label)}</span>
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-subtle text-[10px] font-semibold tabular-nums text-secondary">
                                {opt.count}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {filteredClientJobs.length > 0 && (
                  <button
                    type="button"
                    onClick={toggleSelectAll}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-accent-text hover:underline"
                  >
                    {allSelected ? (
                      <>
                        <CheckSquare className="w-3.5 h-3.5" />
                        {t('Deselect All')}
                      </>
                    ) : (
                      <>
                        <Square className="w-3.5 h-3.5" />
                        {t('Select All')}
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {loadingJobs ? (
              <div className="py-6 flex justify-center">
                <Spinner />
              </div>
            ) : filteredClientJobs.length === 0 ? (
              <p className="py-5 px-4 text-xs text-secondary text-center">
                {clientJobs.length === 0
                  ? t('No pending unpaid jobs found for this client.')
                  : t('No unpaid jobs match the selected job status.')}
              </p>
            ) : (
              <div className="max-h-60 overflow-y-auto divide-y divide-line">
                {filteredClientJobs.map((job) => {
                  const checked = selectedSet.has(job.jobId);
                  const due = getJobDue(job);
                  const paid = Number(job.paidAmount ?? 0);
                  const preview = checked ? allocationPreview.rows.get(job.jobId) : undefined;

                  return (
                    <label
                      key={job.jobId}
                      className={`flex items-center justify-between gap-3 px-3.5 py-2.5 cursor-pointer transition-colors ${
                        checked ? 'bg-accent/5 hover:bg-accent/10' : 'hover:bg-subtle/60 opacity-75'
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleJobSelection(job.jobId)}
                          className="mt-0.5 w-4 h-4 shrink-0 rounded border-line-strong bg-surface accent-accent"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-ink">
                              {job.jobKey}
                            </span>
                            <Badge translate color={getJobStatusBadgeColor(job.jobStatus)}>
                              {formatEnumLabel(job.jobStatusLabel || JobStatusType[job.jobStatus])}
                            </Badge>
                            <span className="text-[11px] text-secondary">{job.jobStartDate}</span>
                            {job.vehicleSummary && (
                              <span className="text-[11px] text-secondary truncate">
                                • {job.vehicleSummary}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-muted mt-0.5">
                            {t('Total')}: {formatCurrency(job.totalAmount)}
                            {paid > 0 ? ` • ${t('Paid')}: ${formatCurrency(paid)}` : ''}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0 space-y-1">
                        <div className="text-xs font-semibold text-ink tabular-nums">
                          {formatCurrency(due)} {t('due')}
                        </div>
                        {preview && allocationPreview.totalApplied > 0 && (
                          <div>
                            {preview.nextStatus === SettlementType.Fully_Paid ? (
                              <Badge color="green">
                                {t('Fully Paid')} ({formatCurrency(preview.appliedTotal)})
                              </Badge>
                            ) : preview.nextStatus === SettlementType.Partially_Paid ? (
                              <Badge color="amber">
                                {t('Partially Paid')} ({formatCurrency(preview.appliedTotal)})
                              </Badge>
                            ) : (
                              <Badge color="slate">{t('Unpaid')}</Badge>
                            )}
                          </div>
                        )}
                      </div>
                    </label>
                  );
                })}
              </div>
            )}

            {filteredClientJobs.length > 0 && (
              <div className="px-3.5 py-2.5 border-t border-line bg-surface/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-secondary">
                  {t('Selected Jobs Total Due')} ({selectedJobs.length})
                </span>
                <div className="flex items-center gap-2.5">
                  <span className="font-bold text-ink text-sm tabular-nums">
                    {formatCurrency(selectedTotalDue)}
                  </span>
                  {selectedTotalDue > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setDiscount('');
                        setCollectedAmount(selectedTotalDue.toFixed(2));
                        setFormError('');
                      }}
                      className="px-2 py-1 rounded-md text-[11px] font-semibold bg-accent/15 text-accent-text hover:bg-accent/25 transition-colors"
                    >
                      {t('Pay Full')}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            id="client-payment-collected"
            label="Collected Amount"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            required
            placeholder="e.g. 6000.00"
            value={collectedAmount}
            onChange={(e) => {
              setCollectedAmount(e.target.value);
              setFormError('');
            }}
          />
          <Input
            id="client-payment-discount"
            label="Discount"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            placeholder="e.g. 0.00"
            value={discount}
            onChange={(e) => {
              setDiscount(e.target.value);
              setFormError('');
            }}
          />
          <Select
            id="client-payment-mode"
            label="Payment Mode"
            value={paymentType}
            options={paymentModeOptions}
            translateOptions
            onChange={(e) => setPaymentType(e.target.value)}
          />
        </div>

        {selectedJobs.length > 0 && allocationPreview.totalApplied > 0 && (
          <div className="rounded-xl border border-line bg-surface px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
            <div className="text-secondary">
              {t('Applying')}{' '}
              <strong className="text-ink">{formatCurrency(allocationPreview.totalApplied)}</strong>{' '}
              {t('across')}{' '}
              <strong className="text-ink">{selectedJobs.length}</strong> {t('selected job(s)')}:{' '}
              {allocationPreview.fullyPaidCount > 0 && (
                <span className="text-success-text font-semibold">
                  {allocationPreview.fullyPaidCount} {t('Fully Paid')}
                </span>
              )}
              {allocationPreview.fullyPaidCount > 0 && allocationPreview.partiallyPaidCount > 0 && ', '}
              {allocationPreview.partiallyPaidCount > 0 && (
                <span className="text-warning-text font-semibold">
                  {allocationPreview.partiallyPaidCount} {t('Partially Paid')}
                </span>
              )}
            </div>
            <div className="font-semibold text-ink tabular-nums">
              {t('Remaining Due')}: {formatCurrency(allocationPreview.remainingBalanceAfter)}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-line">
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
            {t('Cancel')}
          </Button>
          <Button
            type="submit"
            isLoading={saving}
            disabled={!customerId || selectedJobs.length === 0}
          >
            {t('Submit Payment')}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
