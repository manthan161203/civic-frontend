'use client';

/**
 * Issue types citizens typed under "other", most used first: approve, unapprove, rename, delete.
 *
 * Approving offers the type to every citizen in the state, so only the state admin
 * may change a type; other admins see the list read-only. An approved type used to
 * stay on every citizen's report screen for good, with no way to take it back (B58). The old screen had a "rejected" tab the server refused
 * with a 400 and a "reject" action that always threw: rejection is not tracked, so
 * both are gone.
 */

import { useId, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { customIssueTypesApi } from '@/features/customIssueTypes/customIssueTypes.api';
import { getErrorMessage, getFieldErrors } from '@/lib/apiError';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import PageHeader from '@/components/ui/PageHeader';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import Modal from '@/components/ui/Modal';
import Field, { CONTROL_CLASSES, borderClass } from '@/components/ui/Field';
import { useConfirm } from '@/components/ui/ConfirmDialog';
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

const LABEL_MAX_LENGTH = 100;

/** Rename one type; the server's 409 (label taken) or 422 (no letters) shows under the box. */
function RenameModal({ customType, onClose }) {
  const queryClient = useQueryClient();
  const inputId = useId();
  const [label, setLabel] = useState(customType.label);
  const [error, setError] = useState('');

  const rename = useMutation({
    mutationFn: () => customIssueTypesApi.rename(customType.id, label.trim()),
    onSuccess: (renamed) => {
      useUiStore.getState().addToast(`Renamed to "${renamed.label}".`, 'success');
      queryClient.invalidateQueries({ queryKey: ['admin', 'custom-issue-types'] });
      onClose();
    },
    onError: (err) => {
      // A 422 names the field ("must contain at least one letter or digit"); a 409 says which
      // type already has the name.
      const labelError = getFieldErrors(err)?.label;
      setError(labelError ? `The name ${labelError}.`.replace(/\.\.$/, '.') : getErrorMessage(err, 'Could not rename that type.'));
    },
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!label.trim()) {
      setError('Enter a name.');
      return;
    }
    setError('');
    rename.mutate();
  };

  return (
    <Modal
      open
      onClose={onClose}
      icon="types"
      title={`Rename "${customType.label}"`}
      description="Citizens see the new name from now on."
      size="sm"
      dismissible={!rename.isPending}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={rename.isPending}>
            Cancel
          </Button>
          <Button type="submit" form="rename-type-form" isLoading={rename.isPending} loadingText="Saving…">
            Rename
          </Button>
        </>
      }
    >
      <form id="rename-type-form" onSubmit={handleSubmit} noValidate>
        <Field label="Name" htmlFor={inputId} error={error || undefined} required>
          {({ describedBy, invalid }) => (
            <input
              id={inputId}
              value={label}
              maxLength={LABEL_MAX_LENGTH}
              onChange={(event) => setLabel(event.target.value)}
              aria-describedby={describedBy}
              aria-invalid={invalid}
              className={`${CONTROL_CLASSES} ${borderClass(invalid)}`}
            />
          )}
        </Field>
      </form>
    </Modal>
  );
}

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

  const confirm = useConfirm();
  const [renaming, setRenaming] = useState(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin', 'custom-issue-types'] });
  const reportError = (fallback) => (error) =>
    useUiStore.getState().addToast(getErrorMessage(error, fallback), 'error');

  const unapprove = useMutation({
    mutationFn: (typeId) => customIssueTypesApi.unapprove(typeId),
    onSuccess: (unapproved) => {
      useUiStore.getState().addToast(`"${unapproved.label}" is no longer offered to citizens.`, 'success');
      refresh();
    },
    onError: reportError('Could not unapprove that type.'),
  });

  const remove = useMutation({
    mutationFn: (customType) => customIssueTypesApi.delete(customType.id),
    onSuccess: (_result, customType) => {
      useUiStore.getState().addToast(`"${customType.label}" deleted.`, 'success');
      refresh();
    },
    onError: reportError('Could not delete that type.'),
  });

  const askUnapprove = async (customType) => {
    const isConfirmed = await confirm({
      title: `Stop offering "${customType.label}"?`,
      description: 'It leaves every citizen’s report screen. The times it was used so far stay counted.',
      confirmLabel: 'Unapprove',
    });
    if (isConfirmed) unapprove.mutate(customType.id);
  };

  const askDelete = async (customType) => {
    const isConfirmed = await confirm({
      title: `Delete "${customType.label}"?`,
      description: customType.is_approved
        ? 'It leaves every citizen’s report screen and this list. This cannot be undone.'
        : 'It leaves this list. This cannot be undone.',
      tone: 'danger',
      confirmLabel: 'Delete',
    });
    if (isConfirmed) remove.mutate(customType);
  };

  const isBusy = approve.isPending || unapprove.isPending || remove.isPending;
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
                    ) : (
                      !canApprove && <Badge tone="warning" size="md" dot>Waiting</Badge>
                    )}
                    {canApprove && (
                      <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                        {customType.is_approved ? (
                          <Button
                            size="sm"
                            variant="secondary"
                            isLoading={unapprove.isPending && unapprove.variables === customType.id}
                            disabled={isBusy}
                            onClick={() => askUnapprove(customType)}
                            aria-label={`Unapprove ${customType.label}`}
                          >
                            Unapprove
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="primary"
                            isLoading={approve.isPending && approve.variables === customType.id}
                            disabled={isBusy}
                            onClick={() => approve.mutate(customType.id)}
                            aria-label={`Approve ${customType.label}`}
                          >
                            Approve
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={isBusy}
                          onClick={() => setRenaming(customType)}
                          aria-label={`Rename ${customType.label}`}
                        >
                          Rename
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          tone="danger"
                          isLoading={remove.isPending && remove.variables?.id === customType.id}
                          disabled={isBusy}
                          onClick={() => askDelete(customType)}
                          aria-label={`Delete ${customType.label}`}
                        >
                          Delete
                        </Button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </AsyncBoundary>
      </TabPanel>

      {renaming && <RenameModal customType={renaming} onClose={() => setRenaming(null)} />}
    </div>
  );
}
