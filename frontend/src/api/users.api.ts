import { apiRequest, type ApiResponse } from './client';
import type {
  ContrastMode,
  CurrencySymbol,
  LayoutDensity,
  PersonalExpensesData,
  User,
} from '../types';

export interface UpdateProfilePayload {
  fullName: string;
  email: string;
  phone?: string | null;
}

export interface UpdatePreferencesPayload {
  currencySymbol?: CurrencySymbol;
  contrastMode?: ContrastMode;
  density?: LayoutDensity;
  notifExpenseAdded?: boolean;
  notifSettlementReceived?: boolean;
  notifGroupInvitations?: boolean;
  notifWeeklySummary?: boolean;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export async function searchUsersApi(query: string): Promise<ApiResponse<{ users: User[] }>> {
  return apiRequest<{ users: User[] }>(`/users/search?q=${encodeURIComponent(query)}`);
}

export async function getPersonalExpensesApi(): Promise<ApiResponse<PersonalExpensesData>> {
  return apiRequest<PersonalExpensesData>('/users/expenses');
}

export async function updateProfileApi(
  payload: UpdateProfilePayload
): Promise<ApiResponse<{ user: User }>> {
  return apiRequest<{ user: User }>('/users/profile', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function updatePreferencesApi(
  payload: UpdatePreferencesPayload
): Promise<ApiResponse<{ user: User }>> {
  return apiRequest<{ user: User }>('/users/preferences', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function changePasswordApi(
  payload: ChangePasswordPayload
): Promise<ApiResponse<{ message: string }>> {
  return apiRequest<{ message: string }>('/users/password', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}
