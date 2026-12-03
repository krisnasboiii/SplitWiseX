import { apiRequest, type ApiResponse } from './client';
import type { Settlement, SettlementMethod } from '../types';

export interface CreateSettlementPayload {
  fromUserId: string;
  toUserId: string;
  amountPaise: number;
  method: SettlementMethod;
  note?: string | null;
}

export async function getSettlementsApi(
  groupId: string
): Promise<ApiResponse<{ settlements: Settlement[] }>> {
  return apiRequest<{ settlements: Settlement[] }>(`/groups/${groupId}/settlements`);
}

export async function createSettlementApi(
  groupId: string,
  payload: CreateSettlementPayload
): Promise<ApiResponse<{ settlement: Settlement }>> {
  return apiRequest<{ settlement: Settlement }>(`/groups/${groupId}/settlements`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function deleteSettlementApi(
  groupId: string,
  settlementId: string
): Promise<ApiResponse<{ message: string }>> {
  return apiRequest<{ message: string }>(`/groups/${groupId}/settlements/${settlementId}`, {
    method: 'DELETE',
  });
}
