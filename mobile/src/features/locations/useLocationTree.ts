/**
 * The district → taluka → ward tree for pickers, fetched once per app session.
 *
 * The tree changes about never, so every screen shares one in-memory copy. A
 * failed fetch is not cached: the next screen that asks tries again.
 */

import { useEffect, useState } from 'react';
import type { DistrictNode } from '@civic/domain';

import { locationsApi } from './locations.api';

let cachedTree: DistrictNode[] | null = null;
let treeRequest: Promise<DistrictNode[]> | null = null;

/** The cached tree, fetched on first use; for screens that load it inside their own effect. */
export function loadLocationTree(): Promise<DistrictNode[]> {
  if (cachedTree) return Promise.resolve(cachedTree);
  if (!treeRequest) {
    treeRequest = locationsApi
      .listTree()
      .then((tree) => {
        // The generated response types and the domain's tree types describe the same JSON.
        cachedTree = (tree ?? []) as DistrictNode[];
        return cachedTree;
      })
      .finally(() => {
        treeRequest = null;
      });
  }
  return treeRequest;
}

export function useLocationTree({ enabled = true }: { enabled?: boolean } = {}) {
  const [tree, setTree] = useState<DistrictNode[]>(cachedTree ?? []);
  const [isLoading, setIsLoading] = useState(enabled && !cachedTree);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    if (!enabled) return undefined;
    let isCurrent = true;
    setIsLoading(!cachedTree);
    loadLocationTree()
      .then((loadedTree) => {
        if (!isCurrent) return;
        setTree(loadedTree);
        setError(null);
      })
      .catch((loadError) => {
        if (isCurrent) setError(loadError);
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });
    return () => {
      isCurrent = false;
    };
  }, [enabled]);

  return { tree, isLoading, error };
}
