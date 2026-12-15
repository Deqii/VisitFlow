import { useState } from 'react';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { apiFetch } from '../api/client.js';

export const ACTIVITIES_QUERY_KEY = ['activities'];

function isDateRangeInvalid(filters) {
  return Boolean(filters.from && filters.to && filters.from > filters.to);
}

function buildActivityUrl(filters) {
  const params = new URLSearchParams();

  if (filters.segment && filters.segment !== 'All') {
    params.set('segment', filters.segment);
  }

  if (filters.status && filters.status !== 'All') {
    params.set('status', filters.status);
  }

  if (filters.from) {
    params.set('from', filters.from);
  }

  if (filters.to) {
    params.set('to', filters.to);
  }

  const search = filters.search?.trim();

  if (search) {
    params.set('search', search);
  }

  const query = params.toString();
  return query ? `/api/activities?${query}` : '/api/activities';
}

export function useActivities(filters = {}) {
  const dateInvalid = isDateRangeInvalid(filters);

  return useQuery({
    queryKey: [...ACTIVITIES_QUERY_KEY, filters],
    queryFn: () => apiFetch(buildActivityUrl(filters)),
    enabled: !dateInvalid,
    placeholderData: keepPreviousData,
  });
}

export function useCreateActivity() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) =>
      apiFetch('/api/activities', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ACTIVITIES_QUERY_KEY });
    },
  });
}

export function useUpdateActivityStatus() {
  const queryClient = useQueryClient();
  const [savingId, setSavingId] = useState(null);
  const [saveError, setSaveError] = useState(null);

  const mutation = useMutation({
    mutationFn: ({ id, status }) =>
      apiFetch(`/api/activities/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    onMutate: ({ id }) => {
      setSavingId(id);
      setSaveError(null);
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ACTIVITIES_QUERY_KEY }),
    onError: (error, variables) => {
      setSaveError({
        id: variables.id,
        status: variables.status,
        message:
          error.status === 403
            ? error.message
            : 'Status could not be saved.',
      });
    },
    onSettled: () => {
      setSavingId(null);
    },
  });

  return {
    ...mutation,
    savingId,
    saveError,
    clearSaveError: () => setSaveError(null),
  };
}
