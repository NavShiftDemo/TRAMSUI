import {
  ChargeType,
  JobStatusType,
  RoleDto,
  SalaryBasisType,
  SettlementType,
  UnitsType,
} from '@/types';

export const DEFAULT_CREW_ROLE_ID = 4; // Seeded Driver role

const EXCLUDED_CREW_ROLE_NAMES = new Set(['owner', 'client/customer']);

function normalizeRoleName(name?: string | null): string {
  return (name || '')
    .trim()
    .toLowerCase()
    .replace(/\s*\/\s*/g, '/');
}

export function isCrewEligibleRole(role: RoleDto): boolean {
  if (!role.isActive || role.isSystemRole) return false;
  return !EXCLUDED_CREW_ROLE_NAMES.has(normalizeRoleName(role.roleName));
}

export function buildCrewRoleOptions(roles: RoleDto[]): Array<{ value: number; label: string }> {
  return roles
    .filter(isCrewEligibleRole)
    .map((r) => ({ value: r.roleId, label: r.roleName }));
}

export function resolveDefaultCrewRoleId(roles: RoleDto[]): number {
  const driver = roles.find(
    (r) => isCrewEligibleRole(r) && normalizeRoleName(r.roleName) === 'driver'
  );
  return driver?.roleId ?? DEFAULT_CREW_ROLE_ID;
}

export function buildRoleNameMap(roles: RoleDto[]): Map<number, string> {
  const map = new Map<number, string>();
  roles.forEach((r) => {
    map.set(r.roleId, r.roleName);
  });
  return map;
}

export function withFallbackRoleOption(
  options: Array<{ value: number; label: string }>,
  roleId?: number | null,
  roleName?: string | null
): Array<{ value: number; label: string }> {
  if (!roleId || options.some((opt) => opt.value === roleId)) {
    return options;
  }
  return [...options, { value: roleId, label: roleName || `Role #${roleId}` }];
}

export const unitTypeOptions = [
  { value: UnitsType.Hours, label: 'Hours' },
  { value: UnitsType.Kilometers, label: 'Kilometers' },
  { value: UnitsType.Days, label: 'Days' },
  { value: UnitsType.Feet, label: 'Feet' },
  { value: UnitsType.Bag, label: 'Bag' },
  { value: UnitsType.Acre, label: 'Acre' },
  { value: UnitsType.Ton, label: 'Ton' },
  { value: UnitsType.Trip, label: 'Trip' },
  { value: UnitsType.Load, label: 'Load' },
  { value: UnitsType.Fixed, label: 'Fixed (Lump-sum)' },
];

export const chargeTypeOptions = [
  { value: ChargeType.Base_Vehicle_Charge, label: 'Base Vehicle Charge' },
  { value: ChargeType.Extra_Unit_Charge, label: 'Extra Unit Charge (Ton/Bag/Acre)' },
  { value: ChargeType.Implement_Charge, label: 'Implement Charge' },
  { value: ChargeType.Crew_Manpower_Charge, label: 'Crew / Manpower Charge' },
  { value: ChargeType.Waiting_Charge, label: 'Waiting Charge' },
  { value: ChargeType.Bata_Toll_Other, label: 'Bata / Toll / Other' },
];

export const salaryBasisOptions = [
  { value: SalaryBasisType.Monthly_Fixed, label: 'Monthly Fixed' },
  { value: SalaryBasisType.Daily_Wage, label: 'Daily Wage' },
  { value: SalaryBasisType.Per_Hour, label: 'Per Hour' },
  { value: SalaryBasisType.Per_Km, label: 'Per KM' },
  { value: SalaryBasisType.Per_Trip, label: 'Per Trip' },
  { value: SalaryBasisType.Per_Ton, label: 'Per Ton' },
  { value: SalaryBasisType.Per_Bag, label: 'Per Bag' },
  { value: SalaryBasisType.Per_Acre, label: 'Per Acre' },
  { value: SalaryBasisType.Percentage_Of_Job_Amount, label: '% of Job Amount' },
  { value: SalaryBasisType.Fixed_Per_Job, label: 'Fixed Per Job' },
];

export const jobStatusOptions = [
  { value: JobStatusType.Scheduled, label: 'Scheduled' },
  { value: JobStatusType.In_Progress, label: 'In Progress' },
  { value: JobStatusType.Completed, label: 'Completed' },
  { value: JobStatusType.Cancelled, label: 'Cancelled' },
];

export const settlementOptions = [
  { value: SettlementType.Fully_Paid, label: 'Fully Paid' },
  { value: SettlementType.Partially_Paid, label: 'Partially Paid' },
];

export function formatEnumLabel(value?: string | null, fallback = '-'): string {
  if (!value) return fallback;
  return value.replace(/_/g, ' ');
}

export function getJobStatusBadgeColor(status: JobStatusType): 'slate' | 'info' | 'green' | 'red' {
  switch (status) {
    case JobStatusType.Completed:
      return 'green';
    case JobStatusType.In_Progress:
      return 'info';
    case JobStatusType.Cancelled:
      return 'red';
    default:
      return 'slate';
  }
}

export function computeCrewEarnedPreview(
  basis: SalaryBasisType,
  rateApplied: number,
  workedUnits: number,
  lineTotalAmount: number
): number {
  if (!Number.isFinite(rateApplied)) return 0;
  switch (basis) {
    case SalaryBasisType.Monthly_Fixed:
      return 0;
    case SalaryBasisType.Percentage_Of_Job_Amount:
      return Math.round(lineTotalAmount * (rateApplied / 100) * 100) / 100;
    case SalaryBasisType.Fixed_Per_Job:
      return Math.round(rateApplied * (workedUnits > 0 ? workedUnits : 1) * 100) / 100;
    default:
      return Math.round((workedUnits || 0) * rateApplied * 100) / 100;
  }
}

export function inferWorkedUnitsForBasis(
  basis: SalaryBasisType,
  billingItems: Array<{ unitType: number; quantity: number }>
): number {
  const unitMap: Partial<Record<SalaryBasisType, UnitsType>> = {
    [SalaryBasisType.Per_Hour]: UnitsType.Hours,
    [SalaryBasisType.Per_Km]: UnitsType.Kilometers,
    [SalaryBasisType.Per_Trip]: UnitsType.Trip,
    [SalaryBasisType.Per_Ton]: UnitsType.Ton,
    [SalaryBasisType.Per_Bag]: UnitsType.Bag,
    [SalaryBasisType.Per_Acre]: UnitsType.Acre,
  };
  const targetUnit = unitMap[basis];
  if (targetUnit !== undefined) {
    const matchedQty = billingItems
      .filter((b) => b.unitType === targetUnit && Number(b.quantity) > 0)
      .reduce((acc, b) => acc + Number(b.quantity), 0);
    if (matchedQty > 0) return matchedQty;
  }
  return 1;
}
