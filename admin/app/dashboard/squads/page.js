'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CircleCheck, UsersRound, X } from 'lucide-react';
import { adminIssuesApi } from '@/features/adminIssues/adminIssues.api';
import { adminWorkersApi } from '@/features/adminWorkers/adminWorkers.api';
import { formatIssueOption, formatWorkerOption } from '@/features/adminIssues/squadPickers.utils';
import { qk } from '@/api/queryKeys';
import { getErrorMessage } from '@/lib/apiError';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useUiStore } from '@/store/uiStore';
import { formatDateTime } from '@civic/domain';

import PageHeader from '@/components/ui/PageHeader';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import Avatar from '@/components/ui/Avatar';
import EmptyState from '@/components/ui/EmptyState';
import SearchPicker from '@/components/ui/SearchPicker';
import Field, { CONTROL_CLASSES, borderClass, FormError } from '@/components/ui/Field';

const PICKER_SIZE = 20;

const SQUAD_STATUS_TONES = {
  active: 'success',
  completed: 'primary',
};

/**
 * Issues in the admin's area matching `query` (the issue list's own `search`), as picker
 * options. Squads used to need the issue's id pasted in (B57).
 */
function useIssueOptions(query) {
  const search = useDebouncedValue(query.trim());
  const params = { search: search || undefined, page: 1, size: PICKER_SIZE };
  const issuesQuery = useQuery({
    queryKey: qk.issues.list({ ...params, purpose: 'squad-picker' }),
    queryFn: ({ signal }) => adminIssuesApi.list(params, { signal }),
  });
  const options = (issuesQuery.data?.items ?? []).map((issue) => ({ value: issue.id, label: formatIssueOption(issue) }));
  return { options, isLoading: issuesQuery.isPending, error: issuesQuery.error };
}

/** Active workers in the admin's area matching `query` (the worker list's `search`). */
function useWorkerOptions(query) {
  const search = useDebouncedValue(query.trim());
  const params = { search: search || undefined, page: 1, size: PICKER_SIZE };
  const workersQuery = useQuery({
    queryKey: qk.workers.list({ ...params, purpose: 'squad-picker' }),
    queryFn: ({ signal }) => adminWorkersApi.list(params, { signal }),
  });
  const options = (workersQuery.data?.items ?? []).map((worker) => ({
    value: worker.id,
    label: formatWorkerOption(worker),
  }));
  return { options, isLoading: workersQuery.isPending, error: workersQuery.error };
}

/** An issue picked by searching; `onPick` gets the option, so its label can be shown later. */
function IssuePicker({ label, picked, onPick, required = false }) {
  const [query, setQuery] = useState('');
  const issues = useIssueOptions(query);
  return (
    <SearchPicker
      label={label}
      query={query}
      onQueryChange={setQuery}
      options={issues.options}
      value={picked?.value ?? ''}
      selectedOption={picked}
      onChange={(issueId) => onPick(issues.options.find((option) => option.value === issueId) ?? null)}
      isLoading={issues.isLoading}
      searchPlaceholder="Search by words in the report or its address"
      placeholder="Select an issue"
      error={issues.error ? getErrorMessage(issues.error, 'Could not load issues.') : undefined}
      required={required}
    />
  );
}

/** A worker picked by searching their name; `exclude` leaves out workers already chosen. */
function WorkerPicker({ label, picked, onPick, exclude = [], placeholder = 'Select a worker', required = false }) {
  const [query, setQuery] = useState('');
  const workers = useWorkerOptions(query);
  const options = workers.options.filter((option) => !exclude.includes(option.value));
  return (
    <SearchPicker
      label={label}
      query={query}
      onQueryChange={setQuery}
      options={options}
      value={picked?.value ?? ''}
      selectedOption={picked}
      onChange={(workerId) => onPick(options.find((option) => option.value === workerId) ?? null)}
      isLoading={workers.isLoading}
      searchPlaceholder="Type part of a name"
      placeholder={placeholder}
      error={workers.error ? getErrorMessage(workers.error, 'Could not load workers.') : undefined}
      required={required}
    />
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

/** The lead and assistants by name, with the notes. `SquadResponse` already carries the names. */
function SquadDetails({ squad }) {
  return (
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
  );
}

export default function SquadsPage() {
  const [issue, setIssue] = useState(null);
  const [lead, setLead] = useState(null);
  const [assistants, setAssistants] = useState([]);
  // Bumped to clear the "add an assistant" picker after each pick.
  const [assistantPickerKey, setAssistantPickerKey] = useState(0);
  const [notes, setNotes] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [formKey, setFormKey] = useState(0);

  // Lookup state
  const [lookupIssue, setLookupIssue] = useState(null);
  const [squad, setSquad] = useState(null);
  const [lookupError, setLookupError] = useState('');
  const [isLookingUp, setIsLookingUp] = useState(false);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);
    if (!issue || !lead) {
      setError('Pick the issue and its lead worker.');
      return;
    }
    setLoading(true);
    try {
      const created = await adminIssuesApi.createSquad(issue.value, {
        lead_worker_id: lead.value,
        assistant_ids: assistants.map((assistant) => assistant.value),
        ...(notes.trim() && { notes: notes.trim() }),
      });
      setResult(created);
      useUiStore.getState().addToast('Squad created', 'success');
      setIssue(null);
      setLead(null);
      setAssistants([]);
      setNotes('');
      setFormKey((current) => current + 1);
    } catch (err) {
      const errorMsg = getErrorMessage(err, 'Failed to create squad');
      setError(errorMsg);
      useUiStore.getState().addToast(errorMsg, 'error');
    }
    setLoading(false);
  };

  const lookUp = async (picked) => {
    setLookupIssue(picked);
    setLookupError('');
    setSquad(null);
    if (!picked) return;
    setIsLookingUp(true);
    try {
      setSquad(await adminIssuesApi.getSquad(picked.value));
    } catch (err) {
      setLookupError(getErrorMessage(err, 'This issue has no squad.'));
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
            <div key={formKey} className="space-y-4">
              <IssuePicker label="Issue" picked={issue} onPick={setIssue} required />
              <WorkerPicker
                label="Lead worker"
                picked={lead}
                onPick={setLead}
                exclude={assistants.map((assistant) => assistant.value)}
                required
              />
              <div className="space-y-2">
                <WorkerPicker
                  key={assistantPickerKey}
                  label="Add an assistant"
                  picked={null}
                  placeholder="Select a worker to add"
                  exclude={[lead?.value, ...assistants.map((assistant) => assistant.value)].filter(Boolean)}
                  onPick={(worker) => {
                    if (worker) setAssistants((current) => [...current, worker]);
                    setAssistantPickerKey((current) => current + 1);
                  }}
                />
                {assistants.length > 0 && (
                  <ul className="flex flex-wrap gap-2" aria-label="Assistants">
                    {assistants.map((assistant) => (
                      <li
                        key={assistant.value}
                        className="flex items-center gap-1.5 rounded-full border border-border bg-surface-alt py-1 pl-3 pr-1 text-sm text-ink"
                      >
                        {assistant.label}
                        <button
                          type="button"
                          aria-label={`Remove ${assistant.label}`}
                          onClick={() =>
                            setAssistants((current) => current.filter((candidate) => candidate.value !== assistant.value))
                          }
                          className="flex size-6 items-center justify-center rounded-full text-ink-subtle hover:bg-surface hover:text-ink"
                        >
                          <X size={14} strokeWidth={2} aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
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
              <span>Squad created.</span>
            </div>
          )}
          {result && (
            <div className="mt-4">
              <SquadDetails squad={result} />
            </div>
          )}
        </Card>

        <Card title="Find a squad" subtitle="Look up the squad working on an issue.">
          <IssuePicker label="Issue" picked={lookupIssue} onPick={lookUp} />

          <div className="mt-4">
            <FormError message={lookupError} />

            {isLookingUp ? (
              <p role="status" className="text-sm text-ink-subtle">
                Looking up the squad…
              </p>
            ) : squad ? (
              <SquadDetails squad={squad} />
            ) : (
              !lookupError && (
                <EmptyState
                  size="sm"
                  icon={UsersRound}
                  title="No squad looked up yet"
                  description="Pick an issue to see its lead worker, assistants and notes."
                />
              )
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
