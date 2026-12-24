export interface ApiResponse<T = unknown> {
  success: boolean;
  statusCode: number;
  message: string;
  data: T;
  errors?: string[] | null;
  traceId?: string | null;
  timestamp: string;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface PaginationQuery {
  pageNumber?: number;
  pageSize?: number;
  search?: string;
  tenantId?: number;
  [key: string]: string | number | boolean | undefined | null;
}

// ── Enums aligned with TRAMSAPI.Domain.Enums ──────────────────────────────────

export enum VehicleMasterStatus {
  Inactive = 0,
  Active = 1,
  Deleted = 2,
}

export enum OwnerShipType {
  Own = 1,
  Rental = 2,
  Lease = 3,
}

export enum AssetStatus {
  Active = 1,
  Inactive = 2,
  Maintenance = 3,
  Available = 4,
  Assigned = 5,
}

export enum SettlementType {
  Fully_Paid = 1,
  Partially_Paid = 2,
}

export enum TransactionType {
  Salary = 1,
  Bonus = 2,
  Investment = 3,
  Withdrawal = 4,
  Fine = 5,
  Other = 6,
}

export enum UnitsType {
  Hours = 1,
  Kilometers = 2,
  Days = 3,
  Feet = 4,
  Bag = 5,
  Acre = 6,
  Ton = 7,
  Trip = 8,
  Load = 9,
  Fixed = 10,
}

export enum ChargeType {
  Base_Vehicle_Charge = 1,
  Extra_Unit_Charge = 2,
  Implement_Charge = 3,
  Crew_Manpower_Charge = 4,
  Waiting_Charge = 5,
  Bata_Toll_Other = 6,
}

export enum SalaryBasisType {
  Monthly_Fixed = 1,
  Daily_Wage = 2,
  Per_Hour = 3,
  Per_Km = 4,
  Per_Trip = 5,
  Per_Ton = 6,
  Per_Bag = 7,
  Per_Acre = 8,
  Percentage_Of_Job_Amount = 9,
  Fixed_Per_Job = 10,
}

export enum JobStatusType {
  Scheduled = 1,
  In_Progress = 2,
  Completed = 3,
  Cancelled = 4,
}

export enum AuditActionType {
  INSERT = 1,
  UPDATE = 2,
  DELETE = 3,
}

export enum EventType {
  LOGIN = 1,
  LOGOUT = 2,
  FAILED_LOGIN = 3,
}

// ── Auth & Tenant Registration ────────────────────────────────────────────────

export interface AllowedMenu {
  menuId: number;
  menuKey: string;
  menuName: string;
  parentMenuId?: number | null;
  displayOrder?: number;
  actions: string[];
}

export interface AuthUser {
  userId: number;
  tenantId: number;
  tenantName: string;
  tenantCode: string;
  name: string;
  email?: string | null;
  phoneNo: string;
  isSystemUser: boolean;
  isActive?: boolean;
  roles: string[];
  allowedMenus: AllowedMenu[];
}

export interface LoginResponse extends AuthUser {
  token: string;
  tokenType: string;
  expiresAt: string;
}

export interface TenantRegistrationRequest {
  businessName: string;
  companyEmail: string;
  companyPhoneNo: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhoneNo: string;
  alternatePhoneNo?: string;
  address?: string;
  password: string;
  confirmPassword: string;
}

export interface TenantRegistrationResponse {
  tenantId: number;
  tenantCode: string;
  businessName: string;
  userId: number;
  ownerEmail: string;
  verificationRequired: boolean;
  isActive: boolean;
  otpExpirySeconds: number;
}

export interface VerifyTenantEmailResponse {
  verified: boolean;
  tenantId: number;
  tenantCode: string;
  businessName: string;
  userId: number;
  ownerEmail: string;
}

// ── Domain Entity DTOs ────────────────────────────────────────────────────────

export interface TenantDto {
  tenantId: number;
  businessName: string;
  tenantCode: string;
  companyEmail?: string | null;
  companyPhoneNo?: string | null;
  logoUrl?: string | null;
  isActive: boolean;
  createdAt: string;
  createdBy?: number | null;
  updatedAt?: string | null;
}

export interface RoleSummaryDto {
  roleId: number;
  roleName: string;
}

export interface UserDto {
  userId: number;
  tenantId: number;
  name: string;
  email?: string | null;
  phoneNo: string;
  alternatePhoneNo?: string | null;
  address?: string | null;
  profileImageUrl?: string | null;
  isSystemUser: boolean;
  isActive: boolean;
  createdAt: string;
  roles: RoleSummaryDto[];
}

export interface RoleDto {
  roleId: number;
  tenantId: number;
  roleName: string;
  description?: string | null;
  isSystemRole: boolean;
  isGlobal?: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface UserRoleMappingDto {
  userRoleId: number;
  tenantId: number;
  userId: number;
  userName?: string | null;
  userEmail?: string | null;
  roleId: number;
  roleName?: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface DriverOperatorDto {
  driverOperatorId: number;
  tenantId: number;
  userId: number;
  driverName?: string | null;
  driverEmail?: string | null;
  driverPhone?: string | null;
  licenseNo?: string | null;
  licenseExpiryDate?: string | null;
  licenseFrontUrl?: string | null;
  licenseBackUrl?: string | null;
  experienceYears?: number | null;
  specialization?: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface MenuDto {
  menuId: number;
  menuName: string;
  menuKey: string;
  parentMenuId?: number | null;
  parentMenuName?: string | null;
  isSystemMenu?: boolean;
  displayOrder?: number;
  isActive: boolean;
  createdAt: string;
}

export interface ActionDto {
  actionId: number;
  actionName: string;
  description?: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface MenuActionMappingDto {
  menuActionMappingId: number;
  menuId: number;
  menuName?: string | null;
  menuKey?: string | null;
  parentMenuId?: number | null;
  actionId: number;
  actionName?: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface AccessPermissionDto {
  accessPermissionId: number;
  tenantId: number;
  roleId?: number | null;
  roleName?: string | null;
  userId?: number | null;
  userName?: string | null;
  menuId?: number | null;
  menuName?: string | null;
  menuKey?: string | null;
  actionId: number;
  actionName?: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface PermissionMenuActionItem {
  menuId: number;
  actionId: number;
}

export interface PermissionMatrixActionDto {
  actionId: number;
  actionName: string;
  description?: string | null;
}

export interface PermissionMatrixMenuDto {
  menuId: number;
  menuName: string;
  menuKey: string;
  parentMenuId?: number | null;
  parentMenuName?: string | null;
  isSystemMenu?: boolean;
  displayOrder?: number;
  actions: PermissionMatrixActionDto[];
}

export interface FuelTypeDto {
  fuelTypeId: number;
  tenantId?: number;
  isGlobal?: boolean;
  fuelName: string;
  status: VehicleMasterStatus;
  statusLabel?: string;
}

export interface VehicleBrandDto {
  vehicleBrandId: number;
  tenantId?: number;
  isGlobal?: boolean;
  brandName: string;
  description?: string | null;
  status: VehicleMasterStatus;
  statusLabel?: string;
}

export interface VehicleCategoryDto {
  vehicleCategoryId: number;
  tenantId?: number;
  isGlobal?: boolean;
  categoryName: string;
  description?: string | null;
  status: VehicleMasterStatus;
  statusLabel?: string;
}

export interface VehicleTypeDto {
  vehicleTypeId: number;
  tenantId?: number;
  isGlobal?: boolean;
  vehicleCategoryId: number;
  categoryName?: string | null;
  typeName: string;
  description?: string | null;
  status: VehicleMasterStatus;
  statusLabel?: string;
}

export interface VehicleDto {
  vehicleId: number;
  tenantId: number;
  vehicleTypeId: number;
  typeName?: string | null;
  vehicleBrandId: number;
  brandName?: string | null;
  fuelTypeId: number;
  fuelName?: string | null;
  vehicleNumber: string;
  modelName?: string | null;
  manufacturingYear?: number | null;
  purchaseDate?: string | null;
  purchasePrice?: number | null;
  currentKilometers?: number | null;
  topSpeed?: number | null;
  isImplement: boolean;
  ownershipType: OwnerShipType;
  ownershipTypeLabel?: string;
  vehicleStatus: AssetStatus;
  vehicleStatusLabel?: string;
  imageUrl?: string | null;
  rcBookUrl?: string | null;
  insuranceUrl?: string | null;
  fitnessCertUrl?: string | null;
  permitUrl?: string | null;
  description?: string | null;
  createdAt: string;
}

export interface ImplementationMasterDto {
  implementationMasterId: number;
  tenantId: number;
  vehicleTypeId?: number | null;
  typeName?: string | null;
  implementationName: string;
  description?: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface ImplementAssetDto {
  implementAssetId: number;
  tenantId: number;
  implementMasterId?: number | null;
  implementationName?: string | null;
  implementCode: string;
  name?: string | null;
  ownershipType: OwnerShipType;
  ownershipTypeLabel?: string;
  status: AssetStatus;
  statusLabel?: string;
  imageUrl?: string | null;
  description?: string | null;
  createdAt: string;
}

export interface MaintenanceTypeDto {
  maintenanceTypeId: number;
  tenantId: number;
  maintenanceName: string;
  description?: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface VehicleMaintenanceRecordDto {
  vehicleMaintenanceRecordId: number;
  tenantId: number;
  vehicleId?: number | null;
  vehicleNumber?: string | null;
  implementAssetId?: number | null;
  implementCode?: string | null;
  implementName?: string | null;
  maintenanceTypeId: number;
  maintenanceName?: string | null;
  serviceDate: string;
  serviceReading?: number | null;
  servicePerformedBy?: string | null;
  serviceProviderName?: string | null;
  invoiceUrl?: string | null;
  description?: string | null;
  nextServiceReading?: number | null;
  createdAt: string;
}

export interface VehicleMaintenanceFilter extends PaginationQuery {
  vehicleId?: number;
  implementAssetId?: number;
  maintenanceTypeId?: number;
  fromDate?: string;
  toDate?: string;
}

export interface ImplementAssetFilter extends PaginationQuery {
  ImplementMasterId?: number;
  Status?: AssetStatus;
  OwnershipType?: OwnerShipType;
}

export interface ExpenseCategoryDto {
  expenseCategoryId: number;
  tenantId: number;
  categoryName: string;
  description?: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface ExpenseFilter extends PaginationQuery {
  ExpenseCategoryId?: number;
  VehicleId?: number;
  ImplementAssetId?: number;
  VehicleMaintenanceRecordId?: number;
  IsForVehicle?: boolean;
  FromDate?: string;
  ToDate?: string;
  PaymentMode?: string;
}

export interface ExpenseDto {
  expenseId: number;
  tenantId: number;
  expenseCategoryId: number;
  categoryName?: string | null;
  isForVehicle: boolean;
  vehicleId?: number | null;
  vehicleNumber?: string | null;
  implementMasterId?: number | null;
  implementationName?: string | null;
  implementAssetId?: number | null;
  implementCode?: string | null;
  implementName?: string | null;
  vehicleMaintenanceRecordId?: number | null;
  expenseDate: string;
  title: string;
  amount: number;
  paymentMode: string;
  vendorName?: string | null;
  billNumber?: string | null;
  billImageUrl?: string | null;
  description?: string | null;
  createdAt: string;
}

export interface ExpenseMutationPayload {
  expenseCategoryId: number;
  isForVehicle: boolean;
  vehicleId: number | null;
  implementAssetId: number | null;
  vehicleMaintenanceRecordId: number | null;
  expenseDate: string;
  title: string;
  amount: number;
  paymentMode: string;
  vendorName: string | null;
  billNumber: string | null;
  billImageUrl?: string | null;
  description: string | null;
}

export interface ExpenseSummaryDto {
  totalAmount: number;
  totalCount: number;
  byCategory: {
    expenseCategoryId: number;
    categoryName: string;
    totalAmount: number;
    count: number;
  }[];
}

export interface RateCardItemDto {
  rateCardItemId: number;
  tenantId: number;
  rateCardId: number;
  chargeType: ChargeType;
  chargeTypeLabel?: string;
  unitType: UnitsType;
  unitTypeLabel?: string;
  unitRate: number;
  minUnits?: number | null;
  isMandatory: boolean;
}

export interface UpsertRateCardItemRequest {
  rateCardItemId?: number | null;
  chargeType: ChargeType;
  unitType: UnitsType;
  unitRate: number;
  minUnits?: number | null;
  isMandatory: boolean;
}

export interface RateCardDto {
  rateCardId: number;
  tenantId: number;
  rateCardName: string;
  vehicleTypeId?: number | null;
  vehicleTypeName?: string | null;
  vehicleId?: number | null;
  vehicleNumber?: string | null;
  implementMasterId?: number | null;
  implementationName?: string | null;
  implementAssetId?: number | null;
  implementCode?: string | null;
  implementName?: string | null;
  customerId?: number | null;
  customerName?: string | null;
  waitingChargePerHour?: number | null;
  isActive: boolean;
  description?: string | null;
  items: RateCardItemDto[];
  createdAt: string;
  updatedAt?: string | null;
}

export interface RateCardMutationPayload {
  rateCardName: string;
  vehicleTypeId?: number | null;
  vehicleId?: number | null;
  implementMasterId?: number | null;
  implementAssetId?: number | null;
  customerId?: number | null;
  waitingChargePerHour?: number | null;
  isActive: boolean;
  description?: string | null;
  items: UpsertRateCardItemRequest[];
}

export interface CustomerDropdownDto {
  userId: number;
  name: string;
  email?: string | null;
  phoneNo: string;
}

export interface CrewCandidateDropdownDto {
  userId: number;
  name: string;
  phoneNo: string;
  roles: string[];
  hasDriverProfile: boolean;
  suggestedRoleId: number;
  suggestedRoleName?: string | null;
}

export interface JobBillingItemDto {
  jobBillingItemId: number;
  tenantId: number;
  jobVehicleLogId: number;
  chargeType: ChargeType;
  chargeTypeLabel?: string;
  unitType: UnitsType;
  unitTypeLabel?: string;
  quantity: number;
  ratePerUnit: number;
  amount: number;
  description?: string | null;
}

export interface UpsertJobBillingItemRequest {
  jobBillingItemId?: number | null;
  chargeType: ChargeType;
  unitType: UnitsType;
  quantity: number;
  ratePerUnit: number;
  description?: string | null;
}

export interface JobCrewAssignmentDto {
  jobCrewId: number;
  tenantId: number;
  jobVehicleLogId: number;
  userId: number;
  userName?: string | null;
  roleId: number;
  roleName?: string | null;
  salaryConfigId?: number | null;
  earnedAmount: number;
  bataAllowance?: number | null;
  isSettled: boolean;
  createdAt: string;
}

export interface UpsertJobCrewAssignmentRequest {
  jobCrewId?: number | null;
  userId: number;
  roleId: number;
  salaryConfigId?: number | null;
  earnedAmount?: number | null;
  bataAllowance?: number | null;
}

export interface JobWaitingChargeDto {
  waitingId: number;
  tenantId: number;
  jobId: number;
  jobVehicleLogId?: number | null;
  waitingStartTime: string;
  waitingEndTime: string;
  amount: number;
  reason?: string | null;
  createdAt: string;
}

export interface UpsertJobWaitingChargeRequest {
  waitingId?: number | null;
  waitingStartTime: string;
  waitingEndTime: string;
  amount?: number | null;
  reason?: string | null;
}

export interface JobVehicleLogDto {
  jobVehicleLogId: number;
  tenantId: number;
  jobId: number;
  workDate: string;
  vehicleId: number;
  vehicleNumber?: string | null;
  implementAssetId?: number | null;
  implementCode?: string | null;
  implementName?: string | null;
  rateCardId?: number | null;
  rateCardName?: string | null;
  startReading?: number | null;
  endReading?: number | null;
  startTime?: string | null;
  endTime?: string | null;
  lineTotalAmount: number;
  remarks?: string | null;
  billingItems: JobBillingItemDto[];
  waitingCharges?: JobWaitingChargeDto[];
  crewAssignments: JobCrewAssignmentDto[];
  createdAt: string;
}

export interface UpsertJobVehicleLogRequest {
  jobVehicleLogId?: number | null;
  workDate: string;
  vehicleId: number;
  implementAssetId?: number | null;
  rateCardId?: number | null;
  startReading?: number | null;
  endReading?: number | null;
  startTime?: string | null;
  endTime?: string | null;
  remarks?: string | null;
  billingItems: UpsertJobBillingItemRequest[];
  waitingCharges?: UpsertJobWaitingChargeRequest[];
  crewAssignments: UpsertJobCrewAssignmentRequest[];
}

export interface JobDto {
  jobId: number;
  tenantId: number;
  jobKey: string;
  customerId: number;
  customerName?: string | null;
  jobStartDate: string;
  jobEndDate?: string | null;
  workLocation?: string | null;
  jobStatus: JobStatusType;
  jobStatusLabel?: string;
  subtotalAmount: number;
  additionalAmount: number;
  totalAmount: number;
  paidAmount?: number;
  balanceAmount?: number;
  notes?: string | null;
  vehicleSummary?: string | null;
  crewSummary?: string | null;
  vehicleLogs: JobVehicleLogDto[];
  createdAt: string;
  updatedAt?: string | null;
}

export interface JobMutationPayload {
  customerId: number;
  jobStartDate: string;
  jobEndDate?: string | null;
  workLocation?: string | null;
  jobStatus: JobStatusType;
  notes?: string | null;
  vehicleLogs: UpsertJobVehicleLogRequest[];
}

export interface JobImplementOptionDto {
  implementAssetId: number;
  implementCode: string;
  name?: string | null;
  implementMasterId?: number | null;
  implementationName?: string | null;
  status: AssetStatus;
  statusLabel?: string;
}

export interface JobVehicleSetupDto {
  vehicleId: number;
  vehicleNumber: string;
  vehicleTypeId: number;
  isImplement: boolean;
  currentKilometers?: number | null;
  lastEndReading?: number | null;
  selectedImplementAssetId?: number | null;
  implements: JobImplementOptionDto[];
  rateCards: RateCardDto[];
}

export interface AdditionalJobDto {
  waitingId: number;
  tenantId: number;
  jobId: number;
  jobKey?: string | null;
  jobVehicleLogId?: number | null;
  vehicleNumber?: string | null;
  workDate?: string | null;
  waitingStartTime: string;
  waitingEndTime: string;
  amount: number;
  reason?: string | null;
  createdAt: string;
}

export interface JobPaymentDto {
  jobPaymentId: number;
  tenantId: number;
  jobId: number;
  jobKey: string;
  customerId?: number | null;
  customerName?: string | null;
  jobTotalAmount?: number | null;
  collectedAmount: number;
  discount?: number | null;
  settlementStatus?: SettlementType | null;
  settlementStatusLabel?: string | null;
  paymentType?: string | null;
  createdAt: string;
  updatedAt?: string | null;
}

export interface ClientBatchJobPaymentPayload {
  customerId: number;
  jobIds: number[];
  collectedAmount: number;
  discount?: number | null;
  paymentType?: string | null;
}

export interface AccountNumberDto {
  accountId: number;
  tenantId: number;
  userId: number;
  userName?: string | null;
  accountNo: string;
  nonencrypted: number;
  bankName: string;
  ifsc: string;
  branchName: string;
  mobileNumber: string;
  createdAt: string;
}

export interface IfscLookupDto {
  ifsc: string;
  bank: string;
  branch: string;
  city?: string | null;
  district?: string | null;
  state?: string | null;
  address?: string | null;
}

export interface AmountTallyDto {
  amountTallyId: number;
  tenantId: number;
  userId: number;
  userName?: string | null;
  jobCrewId?: number | null;
  jobKey?: string | null;
  workDate?: string | null;
  vehicleNumber?: string | null;
  roleId?: number | null;
  crewRoleLabel?: string | null;
  amount: number;
  transactionType: TransactionType;
  transactionTypeLabel?: string;
  incentive?: number | null;
  createdAt: string;
}

export interface UnsettledCrewAssignmentDto {
  jobCrewId: number;
  jobId: number;
  jobKey: string;
  jobVehicleLogId: number;
  workDate: string;
  vehicleNumber?: string | null;
  userId: number;
  userName?: string | null;
  roleId: number;
  roleName?: string | null;
  salaryConfigId?: number | null;
  earnedAmount: number;
  bataAllowance: number;
  totalPayable: number;
}

export interface SalaryConfigDto {
  salaryConfigId: number;
  tenantId: number;
  userId?: number | null;
  userName?: string | null;
  roleId: number;
  roleName?: string | null;
  vehicleTypeId?: number | null;
  vehicleTypeName?: string | null;
  vehicleId?: number | null;
  vehicleNumber?: string | null;
  implementMasterId?: number | null;
  implementationName?: string | null;
  implementAssetId?: number | null;
  implementCode?: string | null;
  salaryBasis: SalaryBasisType;
  salaryBasisLabel?: string;
  salaryAmount: number;
  defaultBata?: number | null;
  effectiveFrom: string;
  effectiveTo?: string | null;
  isTemporaryOverride: boolean;
  notes?: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface ResolveSalaryRuleDto {
  matched: boolean;
  salaryConfigId?: number | null;
  matchTier: string;
  salaryBasis: SalaryBasisType;
  salaryBasisLabel?: string;
  rateApplied: number;
  defaultBata: number;
  isTemporaryOverride: boolean;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  notes?: string | null;
}

export interface MonthlyPayrollSummaryDto {
  userId: number;
  userName: string;
  year: number;
  month: number;
  daysInMonth: number;
  monthlyFixedBase: number;
  dailyWageOverrideDays: number;
  proratedMonthlyPay: number;
  dailyWageEarned: number;
  otherJobWagesEarned: number;
  bataTotal: number;
  grossCalculatedPay: number;
  paidSoFar: number;
  netBalanceDue: number;
}

export interface DashboardSummaryDto {
  totalVehicles: number;
  activeDrivers: number;
  totalJobs: number;
  totalJobRevenue: number;
  totalCollectedPayments: number;
  pendingReceivables: number;
  totalExpenses: number;
  maintenanceRecordsCount: number;
  netOperatingBalance: number;
}

export interface FinancialReportRowDto {
  jobKey: string;
  jobDate: string;
  vehicleNumber?: string | null;
  driverName?: string | null;
  jobAmount: number;
  waitingCharges: number;
  collectedAmount: number;
  discount: number;
  balanceAmount: number;
  settlementStatus: string;
}

export interface VehicleUtilizationReportRowDto {
  vehicleId: number;
  vehicleNumber: string;
  modelName?: string | null;
  jobsCount: number;
  totalJobRevenue: number;
  totalExpenses: number;
  maintenanceCount: number;
  netProfit: number;
}

export interface DriverPayrollReportRowDto {
  userId: number;
  driverName: string;
  phoneNo: string;
  configuredSalary?: number | null;
  salaryType?: string | null;
  completedJobs: number;
  totalEarnedWages: number;
  totalPaidSalaryAndBonuses: number;
  totalIncentives: number;
  totalDeductions: number;
}

export interface ErrorLogDto {
  errorLogId: number;
  tenantId?: number | null;
  userId?: number | null;
  requestPath?: string | null;
  httpMethod?: number | null;
  httpMethodLabel?: string | null;
  statusCode?: number | null;
  errorMessage?: string | null;
  exceptionType?: string | null;
  stackTrace?: string | null;
  source?: string | null;
  createdAt: string;
}

export interface DataAuditDto {
  dataAuditId: number;
  tenantId?: number | null;
  tableName: string;
  recordId: string;
  action: AuditActionType;
  actionLabel?: string;
  oldValues?: string | null;
  newValues?: string | null;
  changedColumns?: string | null;
  userId?: number | null;
  timestamp: string;
}

export interface TableListDto {
  tableListId: number;
  tableName: string;
  createdAt: string;
}

export interface UserLoginHistoryDto {
  loginHistoryId: number;
  tenantId?: number | null;
  userId?: number | null;
  userName?: string | null;
  userEmail?: string | null;
  eventType: EventType;
  eventTypeLabel?: string;
  eventTime: string;
  ipAddress?: string | null;
  deviceInfo?: string | null;
}

export interface CachedClientError {
  id: string;
  requestPath?: string;
  httpMethod?: string;
  statusCode?: number;
  errorMessage: string;
  exceptionType?: string;
  stackTrace?: string;
  source: string;
  occurredAt: string;
  synced: boolean;
}

export type AppLanguage = 'en' | 'ta' | 'hi';
export type AppTheme =
  | 'corporate-blue'
  | 'glass-curve'
  | 'aurora-indigo'
  | 'industrial-lime'
  | 'forest-green'
  | 'minimal-slate'
  | 'midnight-teal'
  | 'light'
  | 'corporate-slate'
  | 'ocean-teal'
  | 'warm-amber'
  | 'royal-violet'
  | 'dark'
  | 'midnight-indigo'
  | 'dark-obsidian';
export type VoiceLanguage = 'auto' | 'en-IN' | 'ta-IN' | 'hi-IN';

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface TranslateBatchRequest {
  targetLanguage: AppLanguage;
  sourceLanguage?: string;
  texts: string[];
}

export interface TranslateBatchResponse {
  targetLanguage: AppLanguage;
  translations: Record<string, string>;
}

export interface UploadAssetResponse {
  url: string;
  publicId?: string | null;
  folder?: string | null;
  resourceType?: string | null;
  deliveryType?: string | null;
  format?: string | null;
  bytes?: number | null;
  width?: number | null;
  height?: number | null;
}

export interface DeleteUploadRequest {
  publicId?: string | null;
  url?: string | null;
  resourceType?: string | null;
  deliveryType?: string | null;
}

export interface ApiHealthStatus {
  status: string;
  databaseConnected?: boolean;
  totalTablesSeeded?: number;
  seededAdminUser?: {
    userId?: number;
    name?: string;
    email?: string;
    isActive?: boolean;
  };
}
