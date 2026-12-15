import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '../api/client.js';
import { useDebouncedValue } from './useDebouncedValue.js';

export const ENTITIES_QUERY_KEY = ['entities'];

export function useEntities(segment, search = '') {
  const debouncedSearch = useDebouncedValue(search, 200);

  return useQuery({
    queryKey: [...ENTITIES_QUERY_KEY, segment, debouncedSearch],
    queryFn: () => {
      const params = new URLSearchParams({ segment });

      if (debouncedSearch.trim()) {
        params.set('search', debouncedSearch.trim());
      }

      return apiFetch(`/api/entities?${params.toString()}`);
    },
    enabled: Boolean(segment),
  });
}
