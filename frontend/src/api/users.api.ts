import { apiRequest, type ApiResponse } from './client';
import type { User } from '../types';

export async function searchUsersApi(query: string): Promise<ApiResponse<{ users: User[] }>> {
  return apiRequest<{ users: User[] }>(`/users/search?q=${encodeURIComponent(query)}`);
}
