import { useSyncExternalStore } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  apiFetch,
  clearSessionExpired,
  getSessionExpired,
  subscribeSessionExpired,
} from '../api/client.js';

export const AUTH_QUERY_KEY = ['auth', 'me'];

export function useAuth() {
  const sessionExpired = useSyncExternalStore(
    subscribeSessionExpired,
    getSessionExpired,
    getSessionExpired
  );

  const meQuery = useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: () => apiFetch('/api/auth/me'),
    retry: false,
  });

  const user = sessionExpired ? null : meQuery.data?.user ?? null;

  return {
    user,
    isLoading: meQuery.isLoading,
    isError: meQuery.isError,
    error: meQuery.error,
    isAuthenticated: Boolean(user),
    sessionExpired,
  };
}

export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ email, password }) =>
      apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }),
    onSuccess: (data) => {
      clearSessionExpired();
      queryClient.setQueryData(AUTH_QUERY_KEY, data);
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => apiFetch('/api/auth/logout', { method: 'POST' }),
    onSuccess: () => {
      clearSessionExpired();
      queryClient.setQueryData(AUTH_QUERY_KEY, null);
    },
  });
}
