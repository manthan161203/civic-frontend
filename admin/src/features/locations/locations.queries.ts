/**
 * The location hierarchy for screens: one cached copy of the tree, and the
 * district → taluka → ward cascade every picker is built from.
 *
 * The tree changes about never, so every screen shares one query with a long
 * `staleTime`. Pickers read their levels out of it instead of calling the
 * per-level endpoints, so a cascade costs one request, not three.
 */

'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  filterLocationsInScope,
  findTalukas,
  findWards,
  type DistrictNode,
  type LocationScope,
} from '@civic/domain';
import type { DistrictTreeResponse } from '@civic/api-types';

import { qk } from '@/api/queryKeys';
import { locationsApi } from './locations.api';

const LOCATION_TREE_STALE_MS = 10 * 60_000;

const EMPTY_TREE: DistrictTreeResponse[] = [];

export function useLocationTree({ enabled = true }: { enabled?: boolean } = {}) {
  const query = useQuery({
    queryKey: qk.locations.all,
    queryFn: ({ signal }) => locationsApi.listTree({ signal }),
    staleTime: LOCATION_TREE_STALE_MS,
    enabled,
  });
  return { ...query, tree: query.data ?? EMPTY_TREE };
}

export interface LocationCascadeSelection {
  districtId?: string | null;
  talukaId?: string | null;
  /** Narrows each level to what this admin may pick; omit for no narrowing. */
  scope?: LocationScope | null;
  enabled?: boolean;
}

/** The options for each level of a district → taluka → ward picker. */
export function useLocationCascade({ districtId, talukaId, scope, enabled = true }: LocationCascadeSelection) {
  const { tree, isPending, error } = useLocationTree({ enabled });
  // The generated response types and the domain's tree types describe the same JSON.
  const nodes = tree as DistrictNode[];

  return useMemo(
    () => ({
      districts: filterLocationsInScope(nodes, scope, 'district'),
      talukas: filterLocationsInScope(findTalukas(nodes, districtId), scope, 'taluka'),
      wards: filterLocationsInScope(findWards(nodes, talukaId), scope, 'ward'),
      isPending,
      error,
    }),
    [nodes, districtId, talukaId, scope, isPending, error],
  );
}
