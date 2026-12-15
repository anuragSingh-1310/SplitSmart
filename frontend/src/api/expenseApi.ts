import { apiRequest } from './client';
import type { CreateExpenseRequestDto, ExpenseDto } from '../types/api';

export const expenseApi = {
  getMyExpenses(): Promise<ExpenseDto[]> {
    return apiRequest<ExpenseDto[]>('/expenses');
  },

  getGroupExpenses(groupId: string): Promise<ExpenseDto[]> {
    return apiRequest<ExpenseDto[]>(`/expenses/group/${groupId}`);
  },

  createExpense(payload: CreateExpenseRequestDto): Promise<ExpenseDto> {
    return apiRequest<ExpenseDto>('/expenses', {
      method: 'POST',
      body: payload,
    });
  },
};
