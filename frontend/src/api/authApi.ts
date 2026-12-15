import { apiRequest } from './client';
import type {
  AuthResponseDto,
  LoginRequestDto,
  RegisterRequestDto,
  UserDto,
} from '../types/api';

export const authApi = {
  register(payload: RegisterRequestDto): Promise<AuthResponseDto> {
    return apiRequest<AuthResponseDto>('/auth/register', {
      method: 'POST',
      body: payload,
      auth: false,
    });
  },

  login(payload: LoginRequestDto): Promise<AuthResponseDto> {
    return apiRequest<AuthResponseDto>('/auth/login', {
      method: 'POST',
      body: payload,
      auth: false,
    });
  },

  me(): Promise<UserDto> {
    return apiRequest<UserDto>('/auth/me', { method: 'GET', auth: true });
  },
};
