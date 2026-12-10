'use client';

/**
 * Issue types citizens typed under "other", most used first, and approving them.
 *
 * Approving offers the type to every citizen in the state, so only the state admin
 * may do it (`POST /api/v1/admin/custom-issue-types/{id}/approve`); other admins
 * see the list read-only. The old screen had a "rejected" tab the server refused
 * with a 400 and a "reject" action that always threw: rejection is not tracked, so
 * both are gone.
 */

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { customIssueTypesApi } from '@/features/customIssueTypes/customIssueTypes.api';
import { getErrorMessage } from '@/lib/apiError';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import PageHeader from '@/components/ui/PageHeader';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import Tabs, { TabPanel } from '@/components/ui/Tabs';
import { Tags } from 'lucide-react';
import EmptyState from '@/components/ui/EmptyState';
import AsyncBoundary from '@/components/ui/AsyncBoundary';
import { SkeletonText } from '@/components/ui/Skeleton';

const TABS = [
  { key: 'pending', label: 'Waiting for approval', isApproved: false },
  { key: 'approved', label: 'Approved', isApproved: true },
];

const customTypesKey = (isApproved) => ['admin', 'custom-issue-types', isApproved];

export default function CustomIssueTypesPage() {
  const [tabKey, setTabKey] = useState('pending');
  const tab = TABS.find((candidate) => candidate.key === tabKey) ?? TABS[0];
  const { user } = useAuthStore();
  const canApprove = user?.role === 'admin';
  const queryClient = useQueryClient();

  const typesQuery = useQuery({
    queryKey: customTypesKey(tab.isApproved),
    queryFn: () => customIssueTypesApi.list(tab.isApproved),
  });

  const approve = useMutation({
    mutationFn: (typeId) => customIssueTypesApi.approve(typeId),
    onSuccess: (approved) => {
      useUiStore.getState().addToast(`"${approved.label}" is now offered to every citizen.`, 'success');
      queryClient.invalidateQueries({ queryKey: ['admin', 'custom-issue-types'] });
    },
    onError: (error) =>
      useUiStore.getState().addToast(getErrorMessage(error, 'Could not approve that type.'), 'error'),
  });

  const types = typesQuery.data ?? [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Issue types"
        count={typesQuery.isPending ? undefined : types.length}
        subtitle={
          canApprove
            ? 'Labels citizens typed under "Other". Approve the common ones so everyone can pick them.'
            : 'Labels citizens typed under "Other". Only the state admin can approve them.'
        }
      />

      <Tabs
        tabs={TABS.map((candidate) => ({ id: candidate.key, label: candidate.label }))}
        value={tabKey}
        onChange={setTabKey}
        label="Approval status"
      />

      <TabPanel id={tabKey} value={tabKey}>
        <AsyncBoundary
          loading={typesQuery.isPending}
          error={typesQuery.error}
          onRetry={typesQuery.refetch}
          skeleton={<SkeletonText lines={5} />}
        >
          {types.length === 0 ? (
            <Card>
              <EmptyState
                icon={Tags}
                title={tab.isApproved ? 'No approved types yet' : 'Nothing waiting for approval'}
                description={
                  tab.isApproved
                    ? 'Approved types appear in the report screen for every citizen.'
                    : 'When citizens type a label under "Other", it shows up here with how often it was used.'
                }
              />
            </Card>
          ) : (
            <Card flush>
              <ul className="divide-y divide-divider">
                {types.map((customType) => (
                  <li key={customType.id} className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-surface-alt">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-primary-soft text-primary">
                      <Tags size={18} strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-ink">{customType.label}</p>
                      <p className="tabular text-caption text-ink-subtle">
                        Used {customType.usage_count.toLocaleString()}{' '}
                        {customType.usage_count === 1 ? 'time' : 'times'}
                      </p>
                    </div>
                    {customType.is_approved ? (
                      <Badge tone="success" size="md" dot>Approved</Badge>
                    ) : canApprove ? (
                      <Button
                        size="sm"
                        variant="primary"
                        isLoading={approve.isPending && approve.variables === customType.id}
                        disabled={approve.isPending}
                        onClick={() => approve.mutate(customType.id)}
                        aria-label={`Approve ${customType.label}`}
                      >
                        Approve
                      </Button>
                    ) : (
                      <Badge tone="warning" size="md" dot>Waiting</Badge>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </AsyncBoundary>
      </TabPanel>
    </div>
  );
}
