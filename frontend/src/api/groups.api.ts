import { apiRequest, type ApiResponse } from './client';
import type { DashboardSummary, Group, GroupDetailsData } from '../types';

export interface CreateGroupPayload {
  name: string;
  description?: string;
  memberIds: string[];
}

export interface UpdateGroupPayload {
  name: string;
  description?: string | null;
}

export async function getGroupsApi(): Promise<
  ApiResponse<{ groups: Group[]; dashboardSummary: DashboardSummary }>
> {
  return apiRequest<{ groups: Group[]; dashboardSummary: DashboardSummary }>('/groups');
}

export async function getGroupByIdApi(id: string): Promise<ApiResponse<GroupDetailsData>> {
  return apiRequest<GroupDetailsData>(`/groups/${id}`);
}

export async function createGroupApi(
  payload: CreateGroupPayload
): Promise<ApiResponse<{ group: Group }>> {
  return apiRequest<{ group: Group }>('/groups', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateGroupApi(
  id: string,
  payload: UpdateGroupPayload
): Promise<ApiResponse<{ group: Group }>> {
  return apiRequest<{ group: Group }>(`/groups/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function addGroupMembersApi(
  id: string,
  memberIds: string[]
): Promise<ApiResponse<{ message: string }>> {
  return apiRequest<{ message: string }>(`/groups/${id}/members`, {
    method: 'POST',
    body: JSON.stringify({ memberIds }),
  });
}

export async function removeGroupMemberApi(
  groupId: string,
  userId: string
): Promise<ApiResponse<{ message: string }>> {
  return apiRequest<{ message: string }>(`/groups/${groupId}/members/${userId}`, {
    method: 'DELETE',
  });
}

export async function deleteGroupApi(id: string): Promise<ApiResponse<{ message: string }>> {
  return apiRequest<{ message: string }>(`/groups/${id}`, {
    method: 'DELETE',
  });
}
