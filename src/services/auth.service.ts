import api from './api';
import {
  ApiResponse,
  AuthUser,
  ChangePasswordRequest,
  LoginResponse,
  TenantRegistrationRequest,
  TenantRegistrationResponse,
  VerifyTenantEmailResponse,
} from '../types';

export const authService = {
  async login(credentials: { email: string; password: string }): Promise<ApiResponse<LoginResponse>> {
    const response = await api.post<ApiResponse<LoginResponse>>('/auth/login', credentials);
    return response.data;
  },

  async logout(): Promise<void> {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network/expired errors when clearing session client-side
    }
  },

  async getCurrentUser(): Promise<ApiResponse<AuthUser>> {
    const response = await api.get<ApiResponse<AuthUser>>('/auth/me');
    return response.data;
  },

  async registerTenant(payload: TenantRegistrationRequest): Promise<ApiResponse<TenantRegistrationResponse>> {
    const response = await api.post<ApiResponse<TenantRegistrationResponse>>('/tenant-registration', payload);
    return response.data;
  },

  async verifyTenantEmail(payload: { email: string; otpCode: string }): Promise<ApiResponse<VerifyTenantEmailResponse>> {
    const response = await api.post<ApiResponse<VerifyTenantEmailResponse>>('/tenant-registration/verify-email', payload);
    return response.data;
  },

  async resendTenantOtp(payload: { email: string }): Promise<ApiResponse<TenantRegistrationResponse>> {
    const response = await api.post<ApiResponse<TenantRegistrationResponse>>('/tenant-registration/resend-otp', payload);
    return response.data;
  },

  async forgotPassword(payload: { email: string }): Promise<ApiResponse<boolean>> {
    const response = await api.post<ApiResponse<boolean>>('/auth/forgot-password', payload);
    return response.data;
  },

  async verifyOtp(payload: { email: string; otpCode: string; purpose?: number }): Promise<ApiResponse<{ verified: boolean; resetToken?: string }>> {
    const response = await api.post<ApiResponse<{ verified: boolean; resetToken?: string }>>('/auth/verify-otp', {
      email: payload.email,
      otpCode: payload.otpCode,
      purpose: payload.purpose ?? 1,
    });
    return response.data;
  },

  async resetPassword(payload: {
    email: string;
    resetToken: string;
    newPassword: string;
    confirmPassword: string;
  }): Promise<ApiResponse<boolean>> {
    const response = await api.post<ApiResponse<boolean>>('/auth/reset-password', payload);
    return response.data;
  },

  async changePassword(payload: ChangePasswordRequest): Promise<ApiResponse<boolean>> {
    const response = await api.post<ApiResponse<boolean>>('/auth/change-password', payload);
    return response.data;
  },
};
