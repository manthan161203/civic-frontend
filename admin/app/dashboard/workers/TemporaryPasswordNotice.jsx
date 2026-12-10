'use client';
import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/Button';

/**
 * The temporary password of a worker whose invitation email failed.
 *
 * The server keeps only its hash, so this response is the one place it exists: the admin must
 * see it and pass it on, or the worker cannot sign in. The console used to read a field the
 * API does not send (`email_sent`), so it said "invitation sent" and the password was lost.
 */
export default function TemporaryPasswordNotice({ invitation, onClose }) {
  const user = invitation?.user;
  return (
    <Modal
      open={Boolean(invitation)}
      onClose={onClose}
      title="The invitation email was not sent"
      description={`Give ${user?.name || 'the worker'} this temporary password yourself. It is not shown again; they are asked to change it at first sign-in.`}
      size="sm"
      icon="alertCircle"
      footer={<Button onClick={onClose}>Done</Button>}
    >
      <p className="select-all rounded-control border border-dashed border-border-strong/50 bg-surface-alt px-4 py-3 text-center font-mono text-lg font-semibold tracking-wide text-ink">
        {invitation?.temp_password}
      </p>
    </Modal>
  );
}
