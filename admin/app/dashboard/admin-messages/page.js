'use client';
import { useState, useEffect, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MessagesSquare, PenLine } from 'lucide-react';
import { adminOversightApi } from '@/features/adminOversight/adminOversight.api';
import {
  buildRecipientOptions,
  filterRecipientOptions,
} from '@/features/adminOversight/messageRecipients.utils';
import { qk } from '@/api/queryKeys';
import { getErrorMessage } from '@/lib/apiError';
import { useUiStore } from '@/store/uiStore';
import { useAuthStore } from '@/store/authStore';
import { formatDate, formatDateTime } from '@civic/domain';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import Badge from '@/components/ui/Badge';
import Avatar from '@/components/ui/Avatar';
import Card from '@/components/ui/Card';
import Tabs from '@/components/ui/Tabs';
import PageHeader from '@/components/ui/PageHeader';
import Pagination from '@/components/ui/Pagination';
import Skeleton, { SkeletonText } from '@/components/ui/Skeleton';
import EmptyState from '@/components/ui/EmptyState';
import Field, { CONTROL_CLASSES, borderClass, FormError } from '@/components/ui/Field';

const PAGE_SIZE = 20;
const UNREAD_REFRESH_MS = 30000;

const MESSAGE_TYPES = {
  general: { label: 'General', tone: 'neutral' },
  issue: { label: 'Issue', tone: 'primary' },
  worker: { label: 'Worker', tone: 'success' },
  incident: { label: 'Incident', tone: 'warning' },
  escalation: { label: 'Escalation', tone: 'danger' },
};

const URGENCY_TYPES = {
  normal: { label: 'Normal', tone: 'primary' },
  urgent: { label: 'Urgent', tone: 'warning' },
  critical: { label: 'Critical', tone: 'danger' },
};

function MessageChips({ message }) {
  const type = MESSAGE_TYPES[message.message_type];
  const urgency = URGENCY_TYPES[message.is_urgent];
  return (
    <span className="flex flex-wrap gap-1.5">
      {type && <Badge tone={type.tone}>{type.label}</Badge>}
      {message.is_urgent !== 'normal' && urgency && (
        <Badge tone={urgency.tone} dot>
          {urgency.label}
        </Badge>
      )}
    </span>
  );
}

const SELECT_CLASSES = `${CONTROL_CLASSES} ${borderClass(false)}`;

const RECIPIENT_FILTER_MIN_OPTIONS = 12;

/**
 * Compose, or reply when `replyTo` names who wrote.
 *
 * The recipients come from `GET /admin/messages/recipients`: the admins above the sender up to
 * the super admin, and those in their area below. The form used to load `GET /admin/admins`,
 * which refuses ward admins and lists nobody above the sender, so a ward admin could not write
 * at all and nobody could write upward (B77, B80).
 */
function SendMessageModal({ onClose, onSent, replyTo = null }) {
  const { addToast } = useUiStore();
  const [form, setForm] = useState({
    receiver_id: replyTo?.id ?? '',
    subject: '',
    body: '',
    message_type: 'general',
    is_urgent: 'normal',
  });
  const [recipientQuery, setRecipientQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const recipientsQuery = useQuery({
    queryKey: qk.messages.recipients(),
    queryFn: ({ signal }) => adminOversightApi.listMessageRecipients({ signal }),
  });
  const loading = recipientsQuery.isPending;
  const recipientOptions = buildRecipientOptions(recipientsQuery.data ?? [], replyTo);
  const visibleRecipientOptions = filterRecipientOptions(recipientOptions, recipientQuery, form.receiver_id);
  const recipientsError = recipientsQuery.error
    ? getErrorMessage(recipientsQuery.error, 'Could not load who you can write to.')
    : '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.receiver_id || !form.subject.trim() || !form.body.trim()) {
      setError('Please fill all required fields');
      return;
    }

    setError('');
    setSaving(true);

    try {
      await adminOversightApi.sendMessage(form);
      addToast('Message sent successfully', 'success');
      onSent?.();
      onClose();
    } catch (err) {
      // A refused send (403) carries the server's reason, e.g. that this admin is outside the
      // sender's chain and area; it is shown as is.
      setError(getErrorMessage(err, 'Could not send the message.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="New message"
      description="To another admin in the console."
      icon="messages"
      dismissible={!saving}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="send-message" isLoading={saving} loadingText="Sending…" disabled={loading}>
            Send
          </Button>
        </>
      }
    >
      {loading ? (
        // Shaped like the form it is about to show, so the panel does not jump size.
        <SkeletonText lines={5} />
      ) : (
        <form id="send-message" onSubmit={handleSubmit} className="space-y-4">
          <FormError message={error || recipientsError} />

          <Field
            label="Recipient"
            htmlFor="message-recipient"
            hint="Admins above you up to the state admin, and those in your area."
            required
          >
            {({ describedBy }) => (
              <div className="space-y-2">
                {recipientOptions.length > RECIPIENT_FILTER_MIN_OPTIONS && (
                  <input
                    type="search"
                    value={recipientQuery}
                    onChange={(e) => setRecipientQuery(e.target.value)}
                    placeholder="Filter by name, role or place"
                    aria-label="Filter recipients"
                    className={SELECT_CLASSES}
                  />
                )}
                <select
                  id="message-recipient"
                  value={form.receiver_id}
                  onChange={(e) => setForm({ ...form, receiver_id: e.target.value })}
                  aria-describedby={describedBy}
                  className={SELECT_CLASSES}
                >
                  <option value="">Select recipient</option>
                  {visibleRecipientOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Type" htmlFor="message-type">
              {() => (
                <select
                  id="message-type"
                  value={form.message_type}
                  onChange={(e) => setForm({ ...form, message_type: e.target.value })}
                  className={SELECT_CLASSES}
                >
                  {Object.entries(MESSAGE_TYPES).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Priority" htmlFor="message-urgency">
              {() => (
                <select
                  id="message-urgency"
                  value={form.is_urgent}
                  onChange={(e) => setForm({ ...form, is_urgent: e.target.value })}
                  className={SELECT_CLASSES}
                >
                  {Object.entries(URGENCY_TYPES).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              )}
            </Field>
          </div>

          <Field label="Subject" htmlFor="message-subject" hint={`${form.subject.length}/255`} required>
            {({ describedBy }) => (
              <input
                id="message-subject"
                type="text"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                maxLength={255}
                aria-describedby={describedBy}
                className={SELECT_CLASSES}
                placeholder="Message subject"
              />
            )}
          </Field>

          <Field label="Message" htmlFor="message-body" hint={`${form.body.length}/5000`} required>
            {({ describedBy }) => (
              <textarea
                id="message-body"
                value={form.body}
                onChange={(e) => setForm({ ...form, body: e.target.value })}
                maxLength={5000}
                rows={5}
                aria-describedby={describedBy}
                className={`${SELECT_CLASSES} h-auto resize-y py-2.5 leading-relaxed`}
                placeholder="Write your message…"
              />
            )}
          </Field>
        </form>
      )}
    </Modal>
  );
}

// Message Detail Modal
function MessageDetailModal({ messageId, currentUserId, onClose, onReply }) {
  const { addToast } = useUiStore();
  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminOversightApi.getMessage(messageId)
      .then((loaded) => {
        setMessage(loaded);
        setLoading(false);
      })
      .catch(err => {
        addToast(getErrorMessage(err), 'error');
        setLoading(false);
      });
  }, [messageId, addToast]);

  if (loading || !message) {
    return null;
  }

  const isReceiver = message.receiver?.id === currentUserId;

  return (
    <Modal
      open
      onClose={onClose}
      title={message.subject}
      icon="messages"
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          {isReceiver && (
            <Button
              onClick={() => {
                onReply?.(message.sender);
                onClose();
              }}
            >
              Reply
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-4">
        <MessageChips message={message} />
        <dl className="grid grid-cols-1 gap-3 rounded-2xl border border-border bg-surface-alt p-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-caption text-ink-subtle">From</dt>
            <dd className="mt-0.5 font-semibold text-ink">{message.sender?.name}</dd>
          </div>
          <div>
            <dt className="text-caption text-ink-subtle">To</dt>
            <dd className="mt-0.5 font-semibold text-ink">{message.receiver?.name}</dd>
          </div>
          <div>
            <dt className="text-caption text-ink-subtle">Date</dt>
            <dd className="tabular mt-0.5 font-semibold text-ink">{formatDateTime(message.created_at)}</dd>
          </div>
        </dl>
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-muted">{message.body}</p>
      </div>
    </Modal>
  );
}

// Main Page
export default function AdminMessagesPage() {
  const { user: currentUser } = useAuthStore();
  const { addToast } = useUiStore();
  const [tab, setTab] = useState('inbox');
  const [messages, setMessages] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [composeFor, setComposeFor] = useState(null);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadMessages = useCallback(async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      const messagePage =
        tab === 'inbox' ? await adminOversightApi.listInbox(page, PAGE_SIZE) : await adminOversightApi.listSent(page, PAGE_SIZE);
      setMessages(messagePage.items);
      setTotal(messagePage.total ?? messagePage.items.length);
    } catch (err) {
      addToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [tab, page, currentUser, addToast]);

  const loadUnreadCount = useCallback(async () => {
    if (!currentUser) return;
    try {
      const { unread_count: unread } = await adminOversightApi.getUnreadCount();
      setUnreadCount(unread);
    } catch {
      // Non-critical: the inbox still loads, only the count beside the tab is missing.
    }
  }, [currentUser]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  useEffect(() => {
    loadUnreadCount();
    const interval = setInterval(loadUnreadCount, UNREAD_REFRESH_MS);
    return () => clearInterval(interval);
  }, [loadUnreadCount]);

  const TABS = [
    { id: 'inbox', label: 'Inbox', badge: unreadCount > 0 ? unreadCount : undefined },
    { id: 'sent', label: 'Sent' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Messages"
        subtitle="Send and receive messages with other admins"
        actions={
          <Button onClick={() => setComposeFor('')} leadingIcon={<PenLine size={16} strokeWidth={2} aria-hidden="true" />}>
            New message
          </Button>
        }
      />

      <Tabs
        tabs={TABS}
        value={tab}
        onChange={(next) => {
          setTab(next);
          setPage(1);
        }}
        label="Mailbox"
      />

      <Card flush>
        {loading ? (
          <div className="divide-y divide-divider" role="status" aria-label="Loading messages">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="flex items-center gap-3 p-4">
                <Skeleton width={32} height={32} />
                <div className="flex-1 space-y-2">
                  <Skeleton height={13} width={`${45 + ((i * 11) % 30)}%`} />
                  <Skeleton height={11} width="85%" />
                </div>
              </div>
            ))}
          </div>
        ) : messages.length === 0 ? (
          <EmptyState
            size="sm"
            icon={MessagesSquare}
            title={tab === 'inbox' ? 'No messages' : 'Nothing sent yet'}
            description={
              tab === 'inbox'
                ? 'Messages from other admins in your jurisdiction appear here.'
                : 'Messages you send to other admins appear here.'
            }
          />
        ) : (
          <ul className="divide-y divide-divider">
            {messages.map((msg) => {
              const isUnread = tab === 'inbox' && !msg.is_read;
              const otherName = tab === 'inbox' ? msg.sender?.name : msg.receiver?.name;
              return (
                <li key={msg.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedMessage(msg.id)}
                    className={`flex w-full items-start gap-3 px-5 py-4 text-left transition-colors hover:bg-surface-alt ${
                      isUnread ? 'bg-primary-soft/50' : ''
                    }`}
                  >
                    <Avatar name={otherName} size="sm" tone={isUnread ? 'brand' : 'muted'} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start justify-between gap-3">
                        <span className="flex min-w-0 items-center gap-2">
                          <span className={`truncate text-sm text-ink ${isUnread ? 'font-bold' : 'font-medium'}`}>
                            {tab === 'sent' && <span className="text-ink-subtle">To </span>}
                            {otherName}
                          </span>
                          {isUnread && (
                            <span className="size-2 shrink-0 rounded-full bg-primary">
                              <span className="sr-only">Unread</span>
                            </span>
                          )}
                        </span>
                        <span className="tabular shrink-0 text-caption text-ink-subtle">{formatDate(msg.created_at)}</span>
                      </span>
                      <span className={`mt-0.5 block truncate text-sm ${isUnread ? 'font-semibold text-ink' : 'text-ink-muted'}`}>
                        {msg.subject}
                      </span>
                      <span className="mt-0.5 line-clamp-1 block text-caption font-normal text-ink-subtle">{msg.preview}</span>
                      <span className="mt-2 block">
                        <MessageChips message={msg} />
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {!loading && (
          <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} compact />
        )}
      </Card>

      {composeFor !== null && (
        <SendMessageModal
          replyTo={composeFor || null}
          onClose={() => setComposeFor(null)}
          onSent={() => loadMessages()}
        />
      )}
      {selectedMessage && (
        <MessageDetailModal
          messageId={selectedMessage}
          currentUserId={currentUser?.id}
          onClose={() => setSelectedMessage(null)}
          onReply={(sender) => setComposeFor(sender ?? '')}
        />
      )}
    </div>
  );
}
