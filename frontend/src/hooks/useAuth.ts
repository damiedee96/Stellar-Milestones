import { useState } from 'react';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { CreateUserDto, LoginDto, User, AuthTokens } from '@stellar-milestones/shared';

interface AuthResponse {
  data: { user: User; tokens: AuthTokens };
}

export function useAuth() {
  const [isLoading, setIsLoading] = useState(false);
  const setAuth = useAuthStore(s => s.setAuth);

  const login = async (dto: LoginDto) => {
    setIsLoading(true);
    try {
      const res = await api.post<AuthResponse>('/auth/login', dto);
      const { user, tokens } = res.data.data;
      setAuth(user, tokens.accessToken, tokens.refreshToken);
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (dto: CreateUserDto) => {
    setIsLoading(true);
    try {
      const res = await api.post<AuthResponse>('/auth/register', dto);
      const { user, tokens } = res.data.data;
      setAuth(user, tokens.accessToken, tokens.refreshToken);
    } finally {
      setIsLoading(false);
    }
  };

  return { login, register, isLoading };
}
