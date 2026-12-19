import React, { useEffect, useState } from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import { formatCurrency } from '@/utils';

export interface DonutCategoryItem {
  expenseCategoryId: number;
  categoryName: string;
  count: number;
  totalAmount: number;
}

interface ExpenseDonutChartProps {
  categories: DonutCategoryItem[];
  totalAmount: number;
  totalCount: number;
}

const SLICE_COLORS = [
  'rgb(var(--trams-accent))',
  'rgb(var(--trams-success))',
  'rgb(var(--trams-orange))',
  'rgb(var(--trams-warning))',
  'rgb(var(--trams-sidebar))',
  'rgb(var(--trams-text-secondary))',
];

export const ExpenseDonutChart: React.FC<ExpenseDonutChartProps> = ({
  categories,
  totalAmount,
  totalCount,
}) => {
  const { t, enqueueStrings } = useTranslation();
  const [hoveredId, setHoveredId] = useState<number | null>(null);

  const categoryKey = categories.map((c) => c.categoryName).join('\0');

  useEffect(() => {
    if (categories.length > 0) {
      enqueueStrings(categoryKey.split('\0'));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryKey, enqueueStrings]);

  const safeTotal = totalAmount > 0 ? totalAmount : categories.reduce((acc, c) => acc + c.totalAmount, 0);
  const size = 180;
  const strokeWidth = 24;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativeFraction = 0;
  const segments = categories.map((cat, idx) => {
    const fraction = safeTotal > 0 ? cat.totalAmount / safeTotal : 0;
    const dashLength = Math.max(0, fraction * circumference);
    const gap = categories.length > 1 && dashLength > 0 ? Math.min(3, dashLength * 0.25) : 0;
    const strokeDasharray =
      dashLength <= 0 ? `0 ${circumference}` : `${Math.max(0.5, dashLength - gap)} ${circumference}`;
    const strokeDashoffset = -cumulativeFraction * circumference;
    cumulativeFraction += fraction;

    return {
      ...cat,
      hasArc: dashLength > 0,
      sharePct: Math.round(fraction * 100),
      color: SLICE_COLORS[idx % SLICE_COLORS.length],
      strokeDasharray,
      strokeDashoffset,
    };
  });

  const activeItem = segments.find((s) => s.expenseCategoryId === hoveredId);

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 xl:grid-cols-1 min-[1760px]:grid-cols-12 gap-5 items-center">
      {/* SVG Donut Visualization */}
      <div className="md:col-span-5 xl:col-span-1 min-[1760px]:col-span-5 flex flex-col items-center justify-center">
        <div className="relative w-40 h-40 sm:w-44 sm:h-44 flex items-center justify-center">
          <svg
            viewBox={`0 0 ${size} ${size}`}
            className="w-full h-full -rotate-90 overflow-visible"
            role="img"
            aria-label={t('Expense category breakdown donut chart')}
          >
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="rgb(var(--trams-subtle))"
              strokeWidth={strokeWidth}
            />
            {segments.filter((seg) => seg.hasArc).map((seg) => {
              const isHovered = hoveredId === seg.expenseCategoryId;
              const isDimmed = hoveredId !== null && !isHovered;
              return (
                <circle
                  key={seg.expenseCategoryId}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={isHovered ? strokeWidth + 4 : strokeWidth}
                  strokeDasharray={seg.strokeDasharray}
                  strokeDashoffset={seg.strokeDashoffset}
                  strokeLinecap="butt"
                  opacity={isDimmed ? 0.35 : 1}
                  className="transition-all duration-200 cursor-pointer"
                  onClick={() =>
                    setHoveredId((prev) =>
                      prev === seg.expenseCategoryId ? null : seg.expenseCategoryId
                    )
                  }
                  onMouseEnter={() => setHoveredId(seg.expenseCategoryId)}
                  onMouseLeave={() => setHoveredId(null)}
                />
              );
            })}
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 pointer-events-none">
            <span className="text-[11px] font-medium text-secondary break-words leading-tight max-w-[116px]">
              {activeItem ? t(activeItem.categoryName) : t('Total Spend')}
            </span>
            <span className="text-base font-bold text-ink tabular-nums mt-0.5">
              {formatCurrency(activeItem ? activeItem.totalAmount : safeTotal)}
            </span>
            <span className="text-[11px] text-secondary tabular-nums">
              {activeItem ? `${activeItem.sharePct}% (${activeItem.count})` : `${totalCount} ${t('entries')}`}
            </span>
          </div>
        </div>
      </div>

      {/* Category Breakdown Legend */}
      <div className="md:col-span-7 xl:col-span-1 min-[1760px]:col-span-7 space-y-2 min-w-0">
        {segments.map((seg) => {
          const isHovered = hoveredId === seg.expenseCategoryId;
          return (
            <button
              key={seg.expenseCategoryId}
              type="button"
              onClick={() => setHoveredId((prev) => (prev === seg.expenseCategoryId ? null : seg.expenseCategoryId))}
              onMouseEnter={() => setHoveredId(seg.expenseCategoryId)}
              onMouseLeave={() => setHoveredId(null)}
              onFocus={() => setHoveredId(seg.expenseCategoryId)}
              onBlur={() => setHoveredId(null)}
              className={`w-full text-left flex flex-wrap min-[380px]:flex-nowrap items-center justify-between gap-2 sm:gap-3 px-3 py-2 rounded-xl border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${isHovered
                  ? 'bg-accent-soft border-accent-border'
                  : 'bg-elevated border-line hover:border-line-strong'
                }`}
            >
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-line"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="text-xs font-medium text-ink truncate">{t(seg.categoryName)}</span>
                <span className="text-[11px] text-secondary tabular-nums shrink-0">
                  ({seg.count})
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0 tabular-nums">
                <span className="text-xs font-semibold text-ink">
                  {formatCurrency(seg.totalAmount)}
                </span>
                <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded-md bg-surface border border-line text-secondary min-w-[42px] text-center">
                  {seg.sharePct}%
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
