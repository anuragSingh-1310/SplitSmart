import { apiRequest } from './client';
import type {
  AddGroupMemberRequestDto,
  BackendGroupRole,
  CreateGroupRequestDto,
  GroupDto,
  GroupMemberDto,
} from '../types/api';

export const groupApi = {
  getMyGroups(): Promise<GroupDto[]> {
    return apiRequest<GroupDto[]>('/groups');
  },

  getGroup(groupId: string): Promise<GroupDto> {
    return apiRequest<GroupDto>(`/groups/${groupId}`);
  },

  createGroup(payload: CreateGroupRequestDto): Promise<GroupDto> {
    return apiRequest<GroupDto>('/groups', {
      method: 'POST',
      body: payload,
    });
  },

  getMembers(groupId: string): Promise<GroupMemberDto[]> {
    return apiRequest<GroupMemberDto[]>(`/groups/${groupId}/members`);
  },

  addMember(groupId: string, payload: AddGroupMemberRequestDto): Promise<GroupMemberDto> {
    return apiRequest<GroupMemberDto>(`/groups/${groupId}/members`, {
      method: 'POST',
      body: payload,
    });
  },

  updateMemberRole(
    groupId: string,
    userId: string,
    role: BackendGroupRole
  ): Promise<GroupMemberDto> {
    return apiRequest<GroupMemberDto>(
      `/groups/${groupId}/members/${userId}/role?role=${encodeURIComponent(role)}`,
      { method: 'PATCH' }
    );
  },
};
