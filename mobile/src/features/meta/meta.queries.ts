/** TanStack Query hook for the server's feature switches, fetched once per app run. */

import { useQuery } from '@tanstack/react-query';

import { metaApi } from './meta.api';

export const metaKeys = {
  all: ['meta'] as const,
};

export function useApiMeta() {
  return useQuery({
    queryKey: metaKeys.all,
    queryFn: metaApi.get,
    // The switches change only with a server release; one read per run is enough.
    staleTime: Infinity,
  });
}
