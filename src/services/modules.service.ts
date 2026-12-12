import api from './api';
import { createCrudService } from './crud.service';
import { buildQueryParams } from '../utils';
import {
  AccessPermissionDto,
  AccountNumberDto,
  ActionDto,
  AdditionalJobDto,
  AmountTallyDto,
  ApiResponse,
  CustomerDropdownDto,
  DashboardSummaryDto,
  DataAuditDto,
  DriverOperatorDto,
  DriverPayrollReportRowDto,
  ErrorLogDto,
  ExpenseCategoryDto,
  ExpenseDto,
  ExpenseFilter,
  ExpenseMutationPayload,
  ExpenseSummaryDto,
  FinancialReportRowDto,
  FuelTypeDto,
  IfscLookupDto,
  ImplementAssetDto,
  ImplementAssetFilter,
  ImplementationMasterDto,
  JobDto,
  JobPaymentDto,
  MaintenanceTypeDto,
  MenuActionMappingDto,
  MenuDto,
  PagedResult,
  PaginationQuery,
  PermissionMatrixMenuDto,
  PermissionMenuActionItem,
  RateCardDto,
  RoleDto,
  SalaryConfigDto,
  TableListDto,
  TenantDto,
  UserDto,
  UserLoginHistoryDto,
  UserRoleMappingDto,
  VehicleBrandDto,
  VehicleCategoryDto,
  VehicleDto,
  VehicleMaintenanceFilter,
  VehicleMaintenanceRecordDto,
  VehicleTypeDto,
  VehicleUtilizationReportRowDto,
} from '../types';

export const tenantsService = {
  ...createCrudService<TenantDto>('/tenants'),
  async getAllCatalog(): Promise<TenantDto[]> {
    const res = await api.get<ApiResponse<PagedResult<TenantDto>>>('/tenants?pageNumber=1&pageSize=100', {
      headers: { 'X-Skip-Tenant-Header': '1' },
    });
    return res.data.data?.items || [];
  },
};
export const usersService = createCrudService<UserDto>('/users');
export const rolesService = createCrudService<RoleDto>('/roles');
export const userRolesService = {
  ...createCrudService<UserRoleMappingDto>('/user-roles'),
  async sync(payload: { userId: number; roleIds: number[] }) {
    const res = await api.post<ApiResponse<UserRoleMappingDto[]>>('/user-roles/sync', payload);
    return res.data;
  },
  async toggleStatus(id: number, isActive: boolean) {
    const res = await api.patch<ApiResponse<boolean>>(`/user-roles/${id}/status?isActive=${isActive}`);
    return res.data;
  },
};
export const driversService = createCrudService<DriverOperatorDto>('/drivers');

export const menusService = {
  ...createCrudService<MenuDto>('/menus'),
  async toggleStatus(id: number, isActive: boolean) {
    const res = await api.patch<ApiResponse<boolean>>(`/menus/${id}/status`, { isActive });
    return res.data;
  },
};
export const actionsService = createCrudService<ActionDto>('/actions');
export const menuActionsService = {
  ...createCrudService<MenuActionMappingDto>('/menu-actions'),
  async sync(payload: { menuId: number; actionIds: number[]; isActive?: boolean }) {
    const res = await api.post<ApiResponse<MenuActionMappingDto[]>>('/menu-actions/sync', payload);
    return res.data;
  },
  async toggleStatus(id: number, isActive: boolean) {
    const res = await api.patch<ApiResponse<boolean>>(`/menu-actions/${id}/status?isActive=${isActive}`);
    return res.data;
  },
};
export const accessPermissionsService = {
  ...createCrudService<AccessPermissionDto>('/access-permissions'),
  async getMatrix(roleId?: number) {
    const res = await api.get<ApiResponse<PermissionMatrixMenuDto[]>>('/access-permissions/matrix', {
      params: roleId ? { roleId } : undefined,
    });
    return res.data.data || [];
  },
  async sync(payload: {
    roleId?: number;
    userId?: number;
    actionIds?: number[];
    permissions?: PermissionMenuActionItem[];
  }) {
    const res = await api.post<ApiResponse<boolean>>('/access-permissions/sync', {
      ...payload,
      actionIds: payload.actionIds ?? [],
    });
    return res.data;
  },
  async toggleStatus(id: number, isActive: boolean) {
    const res = await api.patch<ApiResponse<boolean>>(`/access-permissions/${id}/status?isActive=${isActive}`);
    return res.data;
  },
};

export const fuelTypesService = createCrudService<FuelTypeDto>('/vehicle-master/fuel-types');
export const vehicleBrandsService = createCrudService<VehicleBrandDto>('/vehicle-master/vehicle-brands');
export const vehicleCategoriesService = createCrudService<VehicleCategoryDto>('/vehicle-master/vehicle-categories');
export const vehicleTypesService = createCrudService<VehicleTypeDto>('/vehicle-master/vehicle-types');
export const vehiclesService = createCrudService<VehicleDto>('/vehicle-master/vehicles');

export const implementationMastersService = createCrudService<ImplementationMasterDto>('/implementation-masters');
export const implementAssetsService = {
  ...createCrudService<ImplementAssetDto, Record<string, unknown>, Record<string, unknown>, ImplementAssetFilter>('/implement-assets'),
  async getAllByFilter(filter?: ImplementAssetFilter): Promise<PagedResult<ImplementAssetDto>> {
    const res = await api.get<ApiResponse<PagedResult<ImplementAssetDto>>>(
      `/implement-assets${buildQueryParams(filter)}`
    );
    return res.data.data;
  },
};

export const maintenanceTypesService = createCrudService<MaintenanceTypeDto>('/maintenance-types');
export const maintenanceRecordsService = {
  ...createCrudService<VehicleMaintenanceRecordDto, Record<string, unknown>, Record<string, unknown>, VehicleMaintenanceFilter>('/vehicle-maintenance-records'),
  async getByVehicle(
    vehicleId: number,
    filter?: Omit<VehicleMaintenanceFilter, 'vehicleId'>
  ): Promise<PagedResult<VehicleMaintenanceRecordDto>> {
    const res = await api.get<ApiResponse<PagedResult<VehicleMaintenanceRecordDto>>>(
      `/vehicle-maintenance-records${buildQueryParams({
        pageNumber: 1,
        pageSize: 100,
        ...filter,
        vehicleId,
      })}`
    );
    return res.data.data;
  },
};

export const expenseCategoriesService = createCrudService<ExpenseCategoryDto>('/expense-categories');
export const expensesService = {
  ...createCrudService<ExpenseDto, ExpenseMutationPayload | Record<string, unknown>, ExpenseMutationPayload | Record<string, unknown>, ExpenseFilter>('/expenses'),
  async getSummary(filter?: PaginationQuery): Promise<ExpenseSummaryDto> {
    const res = await api.get<ApiResponse<ExpenseSummaryDto>>(`/expenses/summary${buildQueryParams(filter)}`);
    return res.data.data;
  },
};

export const rateCardsService = createCrudService<RateCardDto>('/rate-cards');
export const jobsService = {
  ...createCrudService<JobDto>('/jobs'),
  async getCustomers(filter?: PaginationQuery): Promise<PagedResult<CustomerDropdownDto>> {
    const res = await api.get<ApiResponse<PagedResult<CustomerDropdownDto>>>(
      `/jobs/customers${buildQueryParams(filter)}`
    );
    return res.data.data;
  },
};
export const additionalJobsService = createCrudService<AdditionalJobDto>('/additional-jobs');
export const jobPaymentsService = createCrudService<JobPaymentDto>('/job-payments');

export const accountNumbersService = {
  ...createCrudService<AccountNumberDto>('/accounts'),
  async lookupIfsc(ifsc: string): Promise<IfscLookupDto> {
    const normalized = ifsc.trim().toUpperCase();
    try {
      const res = await api.get<ApiResponse<IfscLookupDto>>(
        `/accounts/ifsc/${encodeURIComponent(normalized)}`
      );
      return res.data.data;
    } catch (err: unknown) {
      const axiosErr = err as { response?: { status?: number; data?: { message?: string } } };
      const status = axiosErr?.response?.status;
      const msg = String(axiosErr?.response?.data?.message || '');
      const isIfscNotFoundFromApi = status === 404 && /ifsc code/i.test(msg);
      if (isIfscNotFoundFromApi) {
        throw err;
      }

      // Fallback directly to Razorpay IFSC API if the backend route isn't running/deployed yet
      if (status === 404 || !status) {
        const directRes = await fetch(`https://ifsc.razorpay.com/${encodeURIComponent(normalized)}`);
        if (!directRes.ok) {
          throw new Error(`IFSC lookup failed (${directRes.status})`);
        }
        const data = (await directRes.json()) as {
          IFSC?: string;
          BANK?: string;
          BRANCH?: string;
          CITY?: string;
          DISTRICT?: string;
          STATE?: string;
          ADDRESS?: string;
        };
        return {
          ifsc: data.IFSC || normalized,
          bank: data.BANK || '',
          branch: data.BRANCH || '',
          city: data.CITY || null,
          district: data.DISTRICT || null,
          state: data.STATE || null,
          address: data.ADDRESS || null,
        };
      }
      throw err;
    }
  },
};
export const amountTalliesService = createCrudService<AmountTallyDto>('/amount-tallies');
export const salaryConfigsService = createCrudService<SalaryConfigDto>('/salary-configs');

export const reportsService = {
  async getDashboard(): Promise<DashboardSummaryDto> {
    const res = await api.get<ApiResponse<DashboardSummaryDto>>('/reports/dashboard');
    return res.data.data;
  },
  async getFinancial(filter?: PaginationQuery): Promise<PagedResult<FinancialReportRowDto>> {
    const res = await api.get<ApiResponse<PagedResult<FinancialReportRowDto>>>(`/reports/financial${buildQueryParams(filter)}`);
    return res.data.data;
  },
  async getVehicleUtilization(filter?: PaginationQuery): Promise<PagedResult<VehicleUtilizationReportRowDto>> {
    const res = await api.get<ApiResponse<PagedResult<VehicleUtilizationReportRowDto>>>(`/reports/vehicle-utilization${buildQueryParams(filter)}`);
    return res.data.data;
  },
  async getDriverPayroll(filter?: PaginationQuery): Promise<PagedResult<DriverPayrollReportRowDto>> {
    const res = await api.get<ApiResponse<PagedResult<DriverPayrollReportRowDto>>>(`/reports/driver-payroll${buildQueryParams(filter)}`);
    return res.data.data;
  },
};

export const systemLogsService = {
  async getErrorLogs(filter?: PaginationQuery): Promise<PagedResult<ErrorLogDto>> {
    const res = await api.get<ApiResponse<PagedResult<ErrorLogDto>>>(`/system/error-logs${buildQueryParams(filter)}`);
    return res.data.data;
  },
  async getDataAudits(filter?: PaginationQuery): Promise<PagedResult<DataAuditDto>> {
    const res = await api.get<ApiResponse<PagedResult<DataAuditDto>>>(`/system/data-audits${buildQueryParams(filter)}`);
    return res.data.data;
  },
  async getTables(filter?: PaginationQuery): Promise<PagedResult<TableListDto>> {
    const res = await api.get<ApiResponse<PagedResult<TableListDto>>>(`/system/tables${buildQueryParams(filter)}`);
    return res.data.data;
  },
  async getLoginHistories(filter?: PaginationQuery): Promise<PagedResult<UserLoginHistoryDto>> {
    const res = await api.get<ApiResponse<PagedResult<UserLoginHistoryDto>>>(`/system/login-histories${buildQueryParams(filter)}`);
    return res.data.data;
  },
};
