import api from './api';
import { ApiResponse, PagedResult, PaginationQuery } from '../types';
import { buildQueryParams } from '../utils';

export interface CrudService<TDto, TCreate = Partial<TDto>, TUpdate = Partial<TDto>, TFilter extends PaginationQuery = PaginationQuery> {
  getAll: (filter?: TFilter) => Promise<PagedResult<TDto>>;
  getById: (id: number | string) => Promise<TDto>;
  create: (payload: TCreate) => Promise<ApiResponse<TDto>>;
  update: (id: number | string, payload: TUpdate) => Promise<ApiResponse<TDto>>;
  remove: (id: number | string) => Promise<ApiResponse<boolean>>;
}

export function createCrudService<
  TDto,
  TCreate = Partial<TDto>,
  TUpdate = Partial<TDto>,
  TFilter extends PaginationQuery = PaginationQuery,
>(basePath: string): CrudService<TDto, TCreate, TUpdate, TFilter> {
  return {
    async getAll(filter?: TFilter): Promise<PagedResult<TDto>> {
      const qs = buildQueryParams(filter);
      const res = await api.get<ApiResponse<PagedResult<TDto>>>(`${basePath}${qs}`);
      return res.data.data;
    },

    async getById(id: number | string): Promise<TDto> {
      const res = await api.get<ApiResponse<TDto>>(`${basePath}/${id}`);
      return res.data.data;
    },

    async create(payload: TCreate): Promise<ApiResponse<TDto>> {
      const res = await api.post<ApiResponse<TDto>>(basePath, payload);
      return res.data;
    },

    async update(id: number | string, payload: TUpdate): Promise<ApiResponse<TDto>> {
      const res = await api.put<ApiResponse<TDto>>(`${basePath}/${id}`, payload);
      return res.data;
    },

    async remove(id: number | string): Promise<ApiResponse<boolean>> {
      const res = await api.delete<ApiResponse<boolean>>(`${basePath}/${id}`);
      return res.data;
    },
  };
}
