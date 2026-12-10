'use client';
import { useState } from 'react';
import { CircleCheck, Search, UsersRound } from 'lucide-react';
import { adminIssuesApi } from '@/features/adminIssues/adminIssues.api';
import { getErrorMessage } from '@/lib/apiError';
import { useUiStore } from '@/store/uiStore';
import { formatDateTime } from '@civic/domain';

import PageHeader from '@/components/ui/PageHeader';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import Avatar from '@/components/ui/Avatar';
import EmptyState from '@/components/ui/EmptyState';
import Field, { CONTROL_CLASSES, borderClass, FormError } from '@/components/ui/Field';

const SQUAD_STATUS_TONES = {
  active: 'success',
  completed: 'primary',
};

/** A text box with its label, for the two plain forms on this page. */
function TextInput({ id, label, value, onChange, placeholder, hint, required = false, mono = false }) {
  return (
    <Field label={label} htmlFor={id} hint={hint} required={required}>
      {({ describedBy, invalid }) => (
        <input
          id={id}
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          required={required}
          aria-describedby={describedBy}
          aria-invalid={invalid}
          className={`${CONTROL_CLASSES} ${borderClass(invalid)} ${mono ? 'font-mono' : ''}`}
        />
      )}
    </Field>
  );
}

/** One person in a squad: initials, name and phone. */
function SquadMember({ person, role }) {
  return (
    <li className="flex items-center gap-3 rounded-control border border-divider p-2.5">
      <Avatar name={person.name} size="sm" tone={role === 'Lead' ? 'brand' : 'muted'} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-ink">{person.name || 'Unnamed worker'}</p>
        {person.phone && <p className="tabular truncate text-caption text-ink-subtle">{person.phone}</p>}
      </div>
      <Badge tone={role === 'Lead' ? 'primary' : 'neutral'}>{role}</Badge>
    </li>
  );
}

export default function SquadsPage() {
  const [issueId, setIssueId] = useState('');
  const [leadWorkerId, setLeadWorkerId] = useState('');
  const [assistantIds, setAssistantIds] = useState('');
  const [notes, setNotes] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Lookup state
  const [lookupId, setLookupId] = useState('');
  const [squad, setSquad] = useState(null);
  const [lookupError, setLookupError] = useState('');
  const [isLookingUp, setIsLookingUp] = useState(false);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);
    setLoading(true);
    try {
      const squad = await adminIssuesApi.createSquad(issueId.trim(), {
        lead_worker_id: leadWorkerId.trim(),
        assistant_ids: assistantIds
          .split(',')
          .map((assistantId) => assistantId.trim())
          .filter(Boolean),
        ...(notes.trim() && { notes: notes.trim() }),
      });
      setResult(squad);
      useUiStore.getState().addToast('Squad created', 'success');
      setIssueId('');
      setLeadWorkerId('');
      setAssistantIds('');
      setNotes('');
    } catch (err) {
      const errorMsg = getErrorMessage(err, 'Failed to create squad');
      setError(errorMsg);
      useUiStore.getState().addToast(errorMsg, 'error');
    }
    setLoading(false);
  };

  const handleLookup = async (event) => {
    event.preventDefault();
    if (!lookupId.trim()) return;
    setLookupError('');
    setSquad(null);
    setIsLookingUp(true);
    try {
      setSquad(await adminIssuesApi.getSquad(lookupId.trim()));
    } catch (err) {
      setLookupError(getErrorMessage(err, 'Squad not found'));
    }
    setIsLookingUp(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Squads"
        subtitle="Send several workers to one issue that needs a team, and look up who is on it."
      />

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card title="Create a squad" subtitle="One lead worker, plus any assistants.">
          <form onSubmit={handleCreate} className="space-y-4">
            <FormError message={error} />
            <TextInput
              id="squad-issue-id"
              label="Issue ID"
              value={issueId}
              onChange={setIssueId}
              placeholder="e.g. 2a904bc9-30fd-4999-..."
              required
              mono
            />
            <TextInput
              id="squad-lead-id"
              label="Lead worker ID"
              value={leadWorkerId}
              onChange={setLeadWorkerId}
              placeholder="The lead worker's ID"
              required
              mono
            />
            <TextInput
              id="squad-assistant-ids"
              label="Assistant worker IDs"
              value={assistantIds}
              onChange={setAssistantIds}
              placeholder="worker-id-1, worker-id-2"
              hint="Separate several IDs with commas."
              mono
            />
            <Field label="Notes" htmlFor="squad-notes" hint="Optional instructions for the squad.">
              {({ describedBy, invalid }) => (
                <textarea
                  id="squad-notes"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Instructions for the squad…"
                  rows={3}
                  aria-describedby={describedBy}
                  className={`${CONTROL_CLASSES} h-auto resize-none py-2.5 leading-relaxed ${borderClass(invalid)}`}
                />
              )}
            </Field>
            <div className="flex justify-end border-t border-divider pt-4">
              <Button type="submit" isLoading={loading} loadingText="Creating…">
                Create squad
              </Button>
            </div>
          </form>

          {result && (
            <div
              role="status"
              className="mt-4 flex items-start gap-2.5 rounded-control bg-success-soft px-3.5 py-2.5 text-sm text-success-strong"
            >
              <CircleCheck size={18} strokeWidth={2} aria-hidden="true" className="mt-px shrink-0" />
              <span>
                Squad created. ID: <span className="font-mono">{result.id}</span>
              </span>
            </div>
          )}
        </Card>

        <Card title="Find a squad" subtitle="Look up the squad working on an issue.">
          <form onSubmit={handleLookup} className="flex items-end gap-2.5">
            <div className="min-w-0 flex-1">
              <TextInput
                id="squad-lookup-id"
                label="Issue ID"
                value={lookupId}
                onChange={setLookupId}
                placeholder="Issue ID"
                mono
              />
            </div>
            <Button
              type="submit"
              variant="secondary"
              className="mb-px h-11"
              isLoading={isLookingUp}
              leadingIcon={<Search size={16} strokeWidth={2} aria-hidden="true" />}
            >
              Search
            </Button>
          </form>

          <div className="mt-4">
            <FormError message={lookupError} />

            {squad ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Badge tone={SQUAD_STATUS_TONES[squad.status] ?? 'neutral'} size="md">
                    {squad.status ? squad.status[0].toUpperCase() + squad.status.slice(1) : 'Unknown'}
                  </Badge>
                  {squad.created_at && (
                    <span className="text-caption text-ink-subtle">Created {formatDateTime(squad.created_at)}</span>
                  )}
                </div>
                <ul className="space-y-2">
                  {squad.lead_worker && <SquadMember person={squad.lead_worker} role="Lead" />}
                  {squad.assistants?.map((assistant) => (
                    <SquadMember key={assistant.id} person={assistant} role="Assistant" />
                  ))}
                </ul>
                {squad.notes && (
                  <div className="rounded-control bg-surface-alt p-3.5">
                    <p className="text-caption font-semibold text-ink-subtle">Notes</p>
                    <p className="mt-1 text-sm text-ink-muted">{squad.notes}</p>
                  </div>
                )}
              </div>
            ) : (
              !lookupError && (
                <EmptyState
                  size="sm"
                  icon={UsersRound}
                  title="No squad looked up yet"
                  description="Enter an issue ID to see its lead worker, assistants and notes."
                />
              )
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
