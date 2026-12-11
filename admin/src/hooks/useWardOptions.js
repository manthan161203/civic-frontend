'use client';

import { useMemo } from 'react';
import { useLocationTree } from '@/features/locations/locations.queries';

/**
 * Ward names by id, for rendering a worker's ward in a table cell, read from `useLocationTree`,
 * the one cached copy every screen shares. Picking a ward goes through `PlacePicker`, which
 * cascades district → taluka → ward instead of listing every ward in the state at once.
 */
export function useWardOptions() {
  const { tree, isPending, error } = useLocationTree();

  const wardNames = useMemo(() => {
    const map = {};
    for (const district of tree) {
      for (const taluka of district.talukas ?? []) {
        for (const ward of taluka.wards ?? []) map[ward.id] = ward.name;
      }
    }
    return map;
  }, [tree]);

  return { wardNames, tree, isPending, error };
}

export default useWardOptions;
