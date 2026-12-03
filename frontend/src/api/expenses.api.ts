import { apiRequest, type ApiResponse } from './client';
import type { Expense, ExpenseCategory, SplitType } from '../types';

export interface UpsertExpensePayload {
  title: string;
  amountPaise: number;
  paidByUserId: string;
  splitType: SplitType;
  category: ExpenseCategory;
  notes?: string | null;
  participantIds: string[];
  unequalPaiseMap?: Record<string, number>;
  percentageMap?: Record<string, number>;
}

export async function createExpenseApi(
  groupId: string,
  payload: UpsertExpensePayload
): Promise<ApiResponse<{ expense: Expense }>> {
  return apiRequest<{ expense: Expense }>(`/groups/${groupId}/expenses`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateExpenseApi(
  groupId: string,
  expenseId: string,
  payload: UpsertExpensePayload
): Promise<ApiResponse<{ expense: Expense }>> {
  return apiRequest<{ expense: Expense }>(`/groups/${groupId}/expenses/${expenseId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteExpenseApi(
  groupId: string,
  expenseId: string
): Promise<ApiResponse<{ message: string }>> {
  return apiRequest<{ message: string }>(`/groups/${groupId}/expenses/${expenseId}`, {
    method: 'DELETE',
  });
}
