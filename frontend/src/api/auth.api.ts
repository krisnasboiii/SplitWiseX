import { apiRequest, type ApiResponse } from './client';
import type { User } from '../types';

export interface RegisterPayload {
  fullName: string;
  username: string;
  email: string;
  password: string;
  phone?: string;
}

export interface LoginPayload {
  identifier: string; // username or email
  password: string;
}

export async function registerApi(payload: RegisterPayload): Promise<ApiResponse<{ user: User }>> {
  return apiRequest<{ user: User }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function loginApi(payload: LoginPayload): Promise<ApiResponse<{ user: User }>> {
  return apiRequest<{ user: User }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function logoutApi(): Promise<ApiResponse<{ message: string }>> {
  return apiRequest<{ message: string }>('/auth/logout', {
    method: 'POST',
  });
}

export async function getMeApi(): Promise<ApiResponse<{ user: User }>> {
  return apiRequest<{ user: User }>('/auth/me', {
    method: 'GET',
  });
}
