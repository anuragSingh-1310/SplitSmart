import { apiRequest } from './client';
import type {
  CreateSettlementRequestDto,
  GroupBalanceDto,
  SettlementDto,
  SuggestedTransferDto,
} from '../types/api';

export const settlementApi = {
  getMySettlements(): Promise<SettlementDto[]> {
    return apiRequest<SettlementDto[]>('/settlements');
  },

  getSuggestedTransfers(): Promise<SuggestedTransferDto[]> {
    return apiRequest<SuggestedTransferDto[]>('/settlements/suggested');
  },

  getGroupSuggestedTransfers(groupId: string): Promise<SuggestedTransferDto[]> {
    return apiRequest<SuggestedTransferDto[]>(`/settlements/group/${groupId}/suggested`);
  },

  getGroupSettlements(groupId: string): Promise<SettlementDto[]> {
    return apiRequest<SettlementDto[]>(`/settlements/group/${groupId}`);
  },

  getGroupBalances(groupId: string): Promise<GroupBalanceDto[]> {
    return apiRequest<GroupBalanceDto[]>(`/settlements/group/${groupId}/balances`);
  },

  createSettlement(payload: CreateSettlementRequestDto): Promise<SettlementDto> {
    return apiRequest<SettlementDto>('/settlements', {
      method: 'POST',
      body: payload,
    });
  },

  completeSettlement(settlementId: string): Promise<SettlementDto> {
    return apiRequest<SettlementDto>(`/settlements/${settlementId}/complete`, {
      method: 'PATCH',
    });
  },
};
