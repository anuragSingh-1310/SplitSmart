import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/authApi';
import {
  clearStoredToken,
  getStoredToken,
  registerUnauthorizedHandler,
  setStoredToken,
} from '../api/client';
import type { LoginRequestDto, RegisterRequestDto, UserDto } from '../types/api';

interface AuthContextValue {
  user: UserDto | null;
  isAuthenticated: boolean;
  isRestoring: boolean;
  login: (payload: LoginRequestDto) => Promise<UserDto>;
  register: (payload: RegisterRequestDto) => Promise<UserDto>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserDto | null>(null);
  const [isRestoring, setIsRestoring] = useState<boolean>(() => Boolean(getStoredToken()));

  const logout = useCallback(() => {
    clearStoredToken();
    setUser(null);
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      setUser(null);
    });
    return () => registerUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setIsRestoring(false);
      return;
    }

    let cancelled = false;
    authApi
      .me()
      .then((me) => {
        if (!cancelled) {
          setUser(me);
        }
      })
      .catch(() => {
        clearStoredToken();
        if (!cancelled) {
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsRestoring(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (payload: LoginRequestDto): Promise<UserDto> => {
    const response = await authApi.login(payload);
    setStoredToken(response.accessToken);
    setUser(response.user);
    return response.user;
  }, []);

  const register = useCallback(async (payload: RegisterRequestDto): Promise<UserDto> => {
    const response = await authApi.register(payload);
    setStoredToken(response.accessToken);
    setUser(response.user);
    return response.user;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isRestoring,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
