'use client';

import { useMemo, useState } from 'react';
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { adminWorkersApi } from '@/features/adminWorkers/adminWorkers.api';
import { adminIssuesApi } from '@/features/adminIssues/adminIssues.api';
import { useLocationTree } from '@/features/locations/locations.queries';
import { qk } from '@/api/queryKeys';
import { getErrorMessage } from '@civic/api-client';
import { useUiStore } from '@/store/uiStore';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import { SearchInput } from '@/components/ui/Toolbar';
import AsyncBoundary from '@/components/ui/AsyncBoundary';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import Avatar from '@/components/ui/Avatar';
import { Check } from 'lucide-react';

/**
 * Pick a worker for an issue.
 *
 * Extracted from `page.js`, where it was one of two inline modals inside a
 * 634-line file. Behaviour preserved; three things fixed:
 *
 *  - `.catch(() => {})` on the workers fetch rendered an empty list that was
 *    indistinguishable from "no workers in your jurisdiction".
 *  - The dialog could be dismissed by a text-selection drag that ended outside
 *    the panel, losing the selection (see the note in Modal.jsx).
 *  - Nothing indicated *why* a worker might be a poor choice. Presence is now
 *    shown as a labelled dot rather than an unexplained coloured circle.
 *  - It fetched the first 50 workers and searched those on the client, so a
 *    worker beyond them could not be found. The search now runs on the server
 *    (name or phone), debounced, over up to 100 workers a request.
 */

/** The most workers the list endpoint returns in one page. */
const WORKER_PAGE_SIZE = 100;
const SEARCH_DEBOUNCE_MS = 300;
export default function AssignModal({ open, issue, onClose, onAssigned }) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const addToast = useUiStore((s) => s.addToast);

  const searchText = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS);
  const workerParams = {
    size: WORKER_PAGE_SIZE,
    is_active: true,
    ...(searchText && { search: searchText }),
  };
  const workersQuery = useQuery({
    queryKey: qk.workers.list(workerParams),
    queryFn: ({ signal }) => adminWorkersApi.list(workerParams, { signal }),
    enabled: open,
    // The current list stays while the next search loads, instead of flashing a skeleton.
    placeholderData: keepPreviousData,
  });

  // The location tree is only needed to turn ward_id into a readable name. It
  // rarely changes, so it is cached far longer than the worker list.
  const treeQuery = useLocationTree({ enabled: open });

  const wardNames = useMemo(() => {
    const names = {};
    for (const district of treeQuery.data ?? []) {
      for (const taluka of district.talukas ?? []) {
        for (const ward of taluka.wards ?? []) names[ward.id] = ward.name;
      }
    }
    return names;
  }, [treeQuery.data]);

  const workers = useMemo(() => workersQuery.data?.items ?? [], [workersQuery.data]);
  const totalWorkers = workersQuery.data?.total ?? 0;

  const assign = useMutation({
    // One route assigns and reassigns.
    mutationFn: (workerId) => adminIssuesApi.assign(issue.id, workerId),
    onSuccess: () => {
      addToast(issue.assigned_worker_id ? 'Issue reassigned' : 'Issue assigned', 'success');
      onAssigned?.();
      close();
    },
    // The backend rejects an assignment for several concrete reasons — worker
    // offline, not accepting tasks, outside the admin's jurisdiction, at
    // capacity. Surfacing the server's own message beats a generic failure.
    onError: (error) => addToast(getErrorMessage(error, 'Could not assign worker'), 'error'),
  });

  function close() {
    setSearch('');
    setSelected(null);
    onClose();
  }

  if (!issue) return null;

  return (
    <Modal
      open={open}
      onClose={close}
      title={issue.assigned_worker_id ? 'Reassign worker' : 'Assign worker'}
      description={issue.description}
      size="md"
      icon="workers"
      // Closing mid-request would leave the user unsure whether it applied.
      dismissible={!assign.isPending}
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button
            disabled={!selected}
            isLoading={assign.isPending}
            loadingText="Assigning…"
            onClick={() => assign.mutate(selected)}
          >
            {issue.assigned_worker_id ? 'Reassign' : 'Assign'}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by name or phone…"
          width="w-full"
          label="Search workers"
        />

        <AsyncBoundary
          loading={workersQuery.isPending}
          error={workersQuery.error}
          onRetry={workersQuery.refetch}
          isEmpty={workers.length === 0}
          skeleton={
            <div className="space-y-2">
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="flex items-center gap-3 rounded-control border border-divider p-2.5">
                  <Skeleton width={32} height={32} />
                  <div className="flex-1">
                    <Skeleton width="45%" height={11} />
                    <Skeleton width="30%" height={9} className="mt-1.5" />
                  </div>
                </div>
              ))}
            </div>
          }
          empty={
            <EmptyState
              size="sm"
              icon="users"
              title={search ? 'No workers match that search' : 'No workers available'}
              description={
                search
                  ? 'Try a different name or phone number.'
                  : 'Workers must be active and within your jurisdiction to appear here.'
              }
            />
          }
        >
          <ul className="max-h-72 space-y-2 overflow-y-auto p-0.5">
            {workers.map((worker) => {
              const isSelected = selected === worker.id;
              return (
                <li key={worker.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(worker.id)}
                    aria-pressed={isSelected}
                    className={`flex w-full items-center gap-3 rounded-control border-2 p-2.5 text-left transition-colors duration-[var(--duration-short-2)] ${
                      isSelected
                        ? 'border-primary bg-primary-soft'
                        : 'border-divider bg-surface hover:border-border-strong/40'
                    }`}
                  >
                    <Avatar
                      name={worker.name}
                      size="sm"
                      tone={worker.is_online ? 'brand' : 'muted'}
                      status={worker.is_online ? 'online' : 'offline'}
                    />

                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-ink">{worker.name}</span>
                      <span className="block truncate text-caption font-normal text-ink-subtle">
                        {worker.ward_id ? wardNames[worker.ward_id] ?? 'Unknown ward' : 'No ward'}
                        {/* Spelled out rather than left as a coloured dot: a dot
                            requires a legend the dialog does not have. */}
                        {' · '}
                        {worker.is_online ? 'Online' : 'Offline'}
                      </span>
                    </span>

                    {isSelected && (
                      <Check size={18} strokeWidth={2.5} aria-hidden="true" className="shrink-0 text-primary" />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
          {totalWorkers > workers.length && (
            <p className="mt-2 text-caption text-ink-subtle">
              Showing {workers.length} of {totalWorkers} workers. Search to find someone else.
            </p>
          )}
        </AsyncBoundary>
      </div>
    </Modal>
  );
}
