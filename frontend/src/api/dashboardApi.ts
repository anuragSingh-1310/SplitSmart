import { apiRequest } from './client';
import type { DashboardDto } from '../types/api';

export const dashboardApi = {
  getDashboard(): Promise<DashboardDto> {
    return apiRequest<DashboardDto>('/dashboard');
  },
};
