import { apiRequest, type ApiResponse } from './client';
import type { Group } from '../types';

export interface CreateGroupPayload {
  name: string;
  description?: string;
  memberIds: string[];
}

export async function getGroupsApi(): Promise<ApiResponse<{ groups: Group[] }>> {
  return apiRequest<{ groups: Group[] }>('/groups');
}

export async function getGroupByIdApi(id: string): Promise<ApiResponse<{ group: Group }>> {
  return apiRequest<{ group: Group }>(`/groups/${id}`);
}

export async function createGroupApi(payload: CreateGroupPayload): Promise<ApiResponse<{ group: Group }>> {
  return apiRequest<{ group: Group }>('/groups', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function deleteGroupApi(id: string): Promise<ApiResponse<{ message: string }>> {
  return apiRequest<{ message: string }>(`/groups/${id}`, {
    method: 'DELETE',
  });
}
