import { apiRequest, type ApiResponse } from './client';
import type { ActivityItem } from '../types';

export type ActivityFilter = 'all' | 'expenses' | 'settlements' | 'groups';

export async function getActivityApi(params?: {
  filter?: ActivityFilter;
  groupId?: string;
  limit?: number;
}): Promise<ApiResponse<{ activities: ActivityItem[] }>> {
  const qs = new URLSearchParams();
  if (params?.filter && params.filter !== 'all') qs.set('filter', params.filter);
  if (params?.groupId) qs.set('groupId', params.groupId);
  if (params?.limit) qs.set('limit', String(params.limit));
  const query = qs.toString();
  return apiRequest<{ activities: ActivityItem[] }>(`/activity${query ? `?${query}` : ''}`);
}
