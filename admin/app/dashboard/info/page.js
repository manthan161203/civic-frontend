'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  HardHat,
  Landmark,
  MapPinned,
  Route,
  ShieldCheck,
  UserRound,
  Users,
} from 'lucide-react';

import Card from '@/components/ui/Card';
import Icon from '@/components/ui/Icon';
import PageHeader from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/Badge';
import { NAV_DESCRIPTIONS } from '@/components/layout/navigation.constants';
import { buildVisibleNavGroups } from '@/components/layout/navigation.utils';
import { useAuthStore } from '@/store/authStore';

/*
 * The Help page for officers using the console: who does what, how an issue moves, how places
 * nest, one card per page they can open, and the questions that come up most. The page cards
 * come from the sidebar's own list (navigation.constants.ts), filtered by the same `canVisit`
 * check, so this page cannot drift from the console or point anyone at a page they cannot open.
 */

const ROLES = [
  {
    role: 'admin',
    label: 'Super admin',
    icon: ShieldCheck,
    description:
      'Sees every district. Creates district, taluka and ward admins, changes roles, and can lend an admin access outside their own area.',
  },
  {
    role: 'district_admin',
    label: 'District admin',
    icon: Landmark,
    description:
      'Runs one district: its issues, workers and places. Creates taluka and ward admins and posts district-wide notices.',
  },
  {
    role: 'taluka_admin',
    label: 'Taluka admin',
    icon: MapPinned,
    description: 'Runs the wards of one taluka. Creates ward admins and follows up on deadlines across the taluka.',
  },
  {
    role: 'ward_admin',
    label: 'Ward admin',
    icon: Route,
    description: 'Runs one ward day to day: checks new issues, assigns workers and clears what is blocked.',
  },
  {
    role: 'worker',
    label: 'Worker',
    icon: HardHat,
    description:
      'Field staff, on the mobile app. Gets tasks, updates their status and uploads an after-photo when the job is done.',
  },
  {
    role: 'citizen',
    label: 'Citizen',
    icon: Users,
    description: 'Anyone who signs up on the app. Reports issues with a photo, follows them, upvotes and comments.',
  },
];

const LIFECYCLE = [
  { status: 'open', description: 'A citizen reports it. It waits for a worker.' },
  {
    status: 'assigned',
    description: 'A worker is given the task, automatically or by an admin. If they never start, it returns to open.',
  },
  { status: 'in_progress', description: 'The worker has started on site.' },
  {
    status: 'resolved',
    description: 'The worker uploads an after-photo and marks it done. The citizen is told, and can dispute it if it is not fixed.',
  },
  { status: 'closed', description: 'Finished; nothing more to do.' },
];

const FLAGS = [
  { flag: 'escalated', description: 'Past its deadline for its priority, so the admins above are alerted.' },
  { flag: 'blocked', description: 'The worker has stopped and said why. See Blocked tasks.' },
  { flag: 'sos', description: 'An emergency. While it is active it shows in a red banner on every page.' },
];

const PLACES = [
  { level: 'District', description: 'The largest area. A district admin sees everything inside it.' },
  { level: 'Taluka', description: 'A part of a district, holding several wards.' },
  { level: 'Ward', description: 'The smallest area. Every issue and worker belongs to one ward.' },
];

const FAQ = [
  {
    question: 'Why can I not see an issue from a neighbouring ward?',
    answer:
      'You see only the places your role covers: your district, taluka or ward. If you need to cover another area for a while, a super admin can give you temporary access from the Overrides page.',
  },
  {
    question: 'How does an issue get a worker?',
    answer:
      'When it can, Civic Seva assigns a new issue to an on-duty worker in that ward. Anything left waiting shows on the Issues page, where Assign suggests the closest available workers and lets you pick one.',
  },
  {
    question: 'What does "escalated" mean?',
    answer:
      'Each priority has a deadline. An issue that passes it keeps its status but gets the escalated flag, and the admins one level up are told. The SLA monitor lists what is close to that point, so you can act first.',
  },
  {
    question: 'A citizen says the problem is not fixed. What now?',
    answer:
      'They can dispute the resolution from the app. Open Disputes, read what they say, and either accept it, which puts the issue back for a worker, or reject it, which confirms the fix. Add a note either way.',
  },
  {
    question: 'Announcement or bulk notification?',
    answer:
      'An announcement is a notice citizens read in the app, for the ward, taluka or district you pick. A bulk notification is a one-time push message to people within a distance of a point you pick on the map.',
  },
  {
    question: 'A worker has stopped on a task. Where do I see it?',
    answer:
      'Blocked tasks lists every task a worker has paused, with their reason. Sort out what they need, then unblock it so the work can carry on.',
  },
];

function SectionTitle({ children, description }) {
  return (
    <div className="mb-4">
      <h2 className="text-heading font-bold text-ink">{children}</h2>
      {description && <p className="mt-0.5 text-sm text-ink-subtle">{description}</p>}
    </div>
  );
}

export default function HelpPage() {
  const role = useAuthStore((state) => state.user?.role);
  const groups = useMemo(() => buildVisibleNavGroups(role ? { role } : null), [role]);

  return (
    <div className="mx-auto max-w-6xl space-y-10">
      <PageHeader
        title="Help"
        subtitle="Who does what, how an issue moves from report to fix, and where to find each tool."
      />

      <section aria-labelledby="help-roles">
        <SectionTitle description="Each admin works inside their own area; workers and citizens use the mobile app.">
          <span id="help-roles">Who does what</span>
        </SectionTitle>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ROLES.map((entry) => (
            <li key={entry.role} className="rounded-card border border-border bg-surface p-5 shadow-elevation-1">
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-primary-soft text-primary">
                  <entry.icon size={20} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-bold text-ink">{entry.label}</h3>
                  {entry.role === role && <p className="text-caption font-semibold text-primary">Your role</p>}
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">{entry.description}</p>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        <section aria-labelledby="help-lifecycle" className="lg:col-span-3">
          <Card>
            <SectionTitle description="Every issue has exactly one status at a time.">
              <span id="help-lifecycle">How an issue moves</span>
            </SectionTitle>
            <ol className="space-y-3">
              {LIFECYCLE.map((step, index) => (
                <li key={step.status} className="flex items-start gap-3">
                  <span className="tabular flex size-7 shrink-0 items-center justify-center rounded-full bg-surface-alt text-caption font-bold text-ink-muted">
                    {index + 1}
                  </span>
                  <div className="min-w-0 pt-0.5">
                    <StatusBadge kind="issueStatus" value={step.status} size="md" />
                    <p className="mt-1 text-sm text-ink-muted">{step.description}</p>
                  </div>
                </li>
              ))}
            </ol>
            <h3 className="mb-2 mt-6 text-label text-ink">Flags that can sit beside any status</h3>
            <ul className="space-y-2">
              {FLAGS.map((entry) => (
                <li key={entry.flag} className="flex items-start gap-3">
                  <span className="w-24 shrink-0 pt-0.5">
                    <StatusBadge kind="issueFlag" value={entry.flag} />
                  </span>
                  <p className="text-sm text-ink-muted">{entry.description}</p>
                </li>
              ))}
            </ul>
          </Card>
        </section>

        <section aria-labelledby="help-places" className="lg:col-span-2">
          <Card className="h-full">
            <SectionTitle description="Places nest in three levels; the Locations page keeps the list.">
              <span id="help-places">Places</span>
            </SectionTitle>
            <ol className="space-y-2">
              {PLACES.map((place, index) => (
                <li key={place.level}>
                  <div className="rounded-control border border-border bg-surface-alt p-3.5">
                    <p className="flex items-center gap-2 font-bold text-ink">
                      <Icon name="mapPin" size={16} className="text-primary" />
                      {place.level}
                    </p>
                    <p className="mt-1 text-sm text-ink-muted">{place.description}</p>
                  </div>
                  {index < PLACES.length - 1 && (
                    <ChevronDown size={18} strokeWidth={2} aria-hidden="true" className="mx-auto my-1 text-ink-subtle" />
                  )}
                </li>
              ))}
            </ol>
          </Card>
        </section>
      </div>

      <section aria-labelledby="help-pages">
        <SectionTitle description="The pages your role can open, grouped as in the sidebar.">
          <span id="help-pages">Pages in this console</span>
        </SectionTitle>
        <div className="space-y-6">
          {groups.map((group) => (
            <div key={group.id}>
              <h3 className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.08em] text-ink-subtle">{group.label}</h3>
              <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {group.items.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="group flex h-full items-start gap-3 rounded-card border border-border bg-surface p-4 shadow-elevation-1 transition-[border-color,box-shadow] duration-[var(--duration-short-4)] hover:border-primary/40 hover:shadow-elevation-2"
                    >
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-primary-soft text-primary">
                        <Icon name={item.icon} size={20} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1 font-bold text-ink group-hover:text-primary">
                          {item.label}
                          <ArrowRight
                            size={15}
                            strokeWidth={2}
                            aria-hidden="true"
                            className="opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                          />
                        </span>
                        <span className="mt-0.5 block text-sm text-ink-muted">{NAV_DESCRIPTIONS[item.href]}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="help-faq">
        <SectionTitle>
          <span id="help-faq">Common questions</span>
        </SectionTitle>
        <div className="divide-y divide-divider overflow-hidden rounded-card border border-border bg-surface shadow-elevation-1">
          {FAQ.map((entry) => (
            <details key={entry.question} className="group">
              <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4 font-semibold text-ink hover:bg-surface-alt [&::-webkit-details-marker]:hidden">
                <ChevronRight
                  size={18}
                  strokeWidth={2}
                  aria-hidden="true"
                  className="shrink-0 text-ink-subtle transition-transform duration-[var(--duration-short-4)] group-open:rotate-90"
                />
                {entry.question}
              </summary>
              <p className="px-5 pb-4 pl-12 text-sm leading-relaxed text-ink-muted">{entry.answer}</p>
            </details>
          ))}
        </div>
        <p className="mt-4 flex items-center gap-2 text-sm text-ink-subtle">
          <UserRound size={16} strokeWidth={1.75} aria-hidden="true" />
          Still stuck? Ask the admin above you through Messages.
        </p>
      </section>
    </div>
  );
}
