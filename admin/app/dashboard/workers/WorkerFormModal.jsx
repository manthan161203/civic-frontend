'use client';

import { FormProvider } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';
import { Info } from 'lucide-react';

import { adminWorkersApi } from '@/features/adminWorkers/adminWorkers.api';
import { qk } from '@/api/queryKeys';
import { useUiStore } from '@/store/uiStore';
import { useApiForm } from '@/hooks/useApiForm';
import { useAuthStore } from '@/store/authStore';

import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import PlacePicker from '@/components/ui/PlacePicker';
import { TextField, SelectField, FormError } from '@/components/ui/form';
import { isValidEmail, toE164IndianPhone, toLocalPhoneDigits } from '@civic/domain';

/**
 * Create or edit a worker.
 *
 * These were two near-identical forms — a create form inlined in the page and an
 * `EditWorkerModal` beside it — each with its own copy of the ward loader, its
 * own phone handling and its own error state. They disagreed: create required an
 * email and edit had no email field at all, so an admin could not fix a typo in
 * the address the invitation was about to be sent to.
 *
 * ── Phone ────────────────────────────────────────────────────────────────────
 *
 * Stored and sent as E.164 (`+919876543210`), typed as ten digits. Both old
 * forms stripped non-digits on every keystroke, which meant pasting a number
 * formatted as `+91 98765 43210` silently produced `919876543210` — eleven
 * digits, rejected on submit with no explanation of what happened. Normalising
 * once at submit, and validating the result, keeps the paste working.
 */


const DEPARTMENTS = ['water', 'roads', 'electricity', 'sanitation', 'parks', 'other'].map((d) => ({
  value: d,
  label: d[0].toUpperCase() + d.slice(1),
}));

export default function WorkerFormModal({ open, worker, onClose, onInvitationNotSent }) {
  const addToast = useUiStore((s) => s.addToast);
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);

  const editing = Boolean(worker);

  const form = useApiForm({
    defaultValues: {
      name: worker?.name ?? '',
      phone: toLocalPhoneDigits(worker?.phone) ?? '',
      email: worker?.email ?? '',
      // Only the ward is sent; the district and taluka steer the picker. A saved ward fills
      // them in from the location tree.
      district_id: '',
      taluka_id: '',
      ward_id: worker?.ward_id ?? '',
      department: worker?.department ?? '',
    },
    onSubmit: (values) => {
      const payload = {
        name: values.name.trim(),
        phone: toE164IndianPhone(values.phone),
        // Empty string is not "unassigned" to the API — null is.
        ward_id: values.ward_id || null,
        department: values.department || null,
      };

      if (editing) return adminWorkersApi.update(worker.id, payload);

      return adminWorkersApi.create({ ...payload, email: values.email.trim() });
    },
    onSuccess: (data) => {
      if (editing) {
        addToast('Worker updated', 'success');
      } else if (data?.invitation_email_sent === false) {
        // The temporary password only exists in this response; the page shows it.
        onInvitationNotSent?.(data);
      } else {
        addToast('Worker created and invitation sent', 'success');
      }
      queryClient.invalidateQueries({ queryKey: qk.workers.all });
      form.reset();
      onClose();
    },
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={editing ? 'edit' : 'workers'}
      title={editing ? `Edit ${worker.name}` : 'Invite a worker'}
      description={
        editing
          ? undefined
          : 'They get an email with a temporary password and choose their own at first sign-in.'
      }
      size="md"
      dismissible={!form.formState.isSubmitting}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={form.formState.isSubmitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="worker-form"
            isLoading={form.formState.isSubmitting}
            loadingText={editing ? 'Saving…' : 'Sending…'}
          >
            {editing ? 'Save changes' : 'Send invite'}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <form id="worker-form" onSubmit={form.submit} className="grid gap-4 sm:grid-cols-2" noValidate>
          <div className="sm:col-span-2">
            <FormError message={form.serverError} />
          </div>

          <TextField
            name="name"
            label="Full name"
            autoComplete="off"
            rules={{ required: 'Enter the worker’s name' }}
          />
          <TextField
            name="phone"
            label="Phone"
            type="tel"
            inputMode="numeric"
            prefix="+91"
            autoComplete="off"
            rules={{
              required: 'Enter a phone number',
              validate: (value) =>
                Boolean(toLocalPhoneDigits(value)) || 'That is not a 10-digit Indian mobile number',
            }}
          />

          {!editing && (
            <div className="sm:col-span-2">
              <TextField
                name="email"
                label="Email"
                type="email"
                autoComplete="off"
                hint="The invitation goes here. It cannot be changed later from this screen."
                rules={{
                  required: 'An email is required to send the invitation',
                  validate: (value) => !value || isValidEmail(value) || 'Check this address',
                }}
              />
            </div>
          )}

          <div className="sm:col-span-2">
            <PlacePicker
              level="ward"
              scope={user}
              value={{
                districtId: form.watch('district_id'),
                talukaId: form.watch('taluka_id'),
                wardId: form.watch('ward_id'),
              }}
              onChange={(place) => {
                form.setValue('district_id', place.districtId);
                form.setValue('taluka_id', place.talukaId);
                form.setValue('ward_id', place.wardId, { shouldDirty: true });
              }}
              emptyLabel="No ward assigned"
              disabled={form.formState.isSubmitting}
              errors={{ ward: form.formState.errors.ward_id?.message }}
            />
          </div>

          <SelectField
            name="department"
            label="Department"
            options={DEPARTMENTS}
            placeholder="No department"
          />

          <p className="flex items-start gap-2.5 rounded-control bg-saffron-soft px-3.5 py-2.5 text-sm text-saffron-strong sm:col-span-2">
            <Info size={16} strokeWidth={2} aria-hidden="true" className="mt-0.5 shrink-0" />
            Auto-assignment matches an issue’s ward and department to the worker’s. A worker with no
            ward still gets tasks you assign by hand, but never automatically.
          </p>
        </form>
      </FormProvider>
    </Modal>
  );
}
