'use client';

import { useEffect, useRef } from 'react';
import { FormProvider } from 'react-hook-form';

import { adminPeopleApi } from '@/features/adminPeople/adminPeople.api';
import { creatableRoles, scopeFieldsFor } from '@/api/scopeFilter';
import { useLocationCascade } from '@/features/locations/locations.queries';
import { useApiForm } from '@/hooks/useApiForm';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';

import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import {
  TextField,
  SelectField,
  ChoiceField,
  FormError,
} from '@/components/ui/form';
import { resolveTone } from '@/components/ui/statusTones';
import { isValidEmail, toE164IndianPhone } from '@civic/domain';

/**
 * Create or edit a sub-admin.
 *
 * One component for both, because the two were near-duplicates of each other in
 * the same file — including three copies of the cascading-select logic with
 * subtly different branches.
 *
 * This is the screen that proves `useApiForm`. Before, a 422 on `body.ward_id`
 * printed one flat red string above a form with nothing highlighted; now it
 * lands on the Ward select. The rule that makes that work: **every field name
 * here is the API payload key**, because FastAPI's `loc` carries the server's
 * names.
 *
 * @param {{ admin?: object, onDone: () => void, onCancel?: () => void }} props
 *   Pass `admin` to edit; omit it to create.
 */
export default function AdminForm({ admin, onDone, onCancel }) {
  const { user: me } = useAuthStore();
  const addToast = useUiStore((s) => s.addToast);
  const isEdit = Boolean(admin);
  const roles = creatableRoles(me);

  const form = useApiForm({
    defaultValues: {
      name: admin?.name ?? '',
      // Stored with the +91 prefix; edited without it. The prefix is re-added
      // at submit rather than kept in the field, so a 422 on `phone` still
      // highlights the box the user actually typed into.
      phone: admin?.phone ? admin.phone.replace(/^\+91/, '') : '',
      email: admin?.email ?? '',
      role: admin?.role ?? roles[roles.length - 1] ?? 'ward_admin',
      district_id: admin?.district_id ?? (me?.role !== 'admin' ? me?.district_id ?? '' : ''),
      taluka_id: admin?.taluka_id ?? '',
      ward_id: admin?.ward_id ?? '',
    },
    onSubmit: (values) => {
      const payload = {
        name: values.name.trim(),
        // Sign-in codes go to this address while SMS is off, so an admin without one could
        // never sign in (the server refuses a new admin without it).
        email: values.email.trim(),
        role: values.role,
        district_id: values.district_id || undefined,
        taluka_id: values.taluka_id || undefined,
        ward_id: values.ward_id || undefined,
      };
      return isEdit
        ? adminPeopleApi.updateAdmin(admin.id, payload)
        : adminPeopleApi.createAdmin({ ...payload, phone: toE164IndianPhone(values.phone), language: 'en' });
    },
    // A taken address or phone comes back as a 409 with no field; put it on the box it is about.
    conflictField: (message) => (/email/i.test(message) ? 'email' : /phone/i.test(message) ? 'phone' : undefined),
    onSuccess: (saved) => {
      const label = resolveTone('adminRole', saved?.role ?? 'ward_admin').label;
      addToast(isEdit ? `${saved.name} updated` : `${saved.name} created as ${label}`, 'success');
      if (!isEdit) form.reset();
      onDone();
    },
  });

  const role = form.watch('role');
  const districtId = form.watch('district_id');
  const talukaId = form.watch('taluka_id');
  const needs = scopeFieldsFor(role);

  // Every level comes from the one cached location tree, narrowed to what this
  // admin may pick.
  const { districts, talukas, wards, isPending: isTreePending, error: treeError } =
    useLocationCascade({ districtId, talukaId, scope: me });

  // Clear the lower levels when a parent changes. Only on a change: on the first
  // render these would wipe the taluka and ward of the admin being edited.
  const { setValue } = form;
  const previousDistrictId = useRef(districtId);
  const previousTalukaId = useRef(talukaId);
  useEffect(() => {
    if (previousDistrictId.current === districtId) return;
    previousDistrictId.current = districtId;
    setValue('taluka_id', '');
    setValue('ward_id', '');
  }, [districtId, setValue]);
  useEffect(() => {
    if (previousTalukaId.current === talukaId) return;
    previousTalukaId.current = talukaId;
    setValue('ward_id', '');
  }, [talukaId, setValue]);

  // A scoped admin whose only option is pre-selected should not have to pick it.
  useEffect(() => {
    const only = districts.length === 1 ? districts[0].id : null;
    if (only && !districtId) setValue('district_id', only);
  }, [districts, districtId, setValue]);

  if (roles.length === 0) {
    return (
      <EmptyState
        icon="users"
        title="Not available to your role"
        description="Only a district admin or above can create sub-admins."
      />
    );
  }

  return (
    <FormProvider {...form}>
      <form onSubmit={form.submit} className="space-y-4" noValidate>
        <FormError message={form.serverError} />

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            name="name"
            label="Full name"
            placeholder="e.g. Rajesh Kumar"
            rules={{ required: 'Name is required' }}
          />
          <TextField
            name="phone"
            label="Phone"
            type="tel"
            inputMode="numeric"
            prefix="+91"
            maxLength={10}
            disabled={isEdit}
            hint={isEdit ? 'Phone cannot be changed after creation' : undefined}
            transform={(v) => v.replace(/\D/g, '').slice(0, 10)}
            rules={
              isEdit
                ? undefined
                : {
                    required: 'Phone is required',
                    // Was checked after submit and reported twice — once as an
                    // inline string and once as a toast.
                    pattern: {
                      value: /^\d{10}$/,
                      message: 'Enter a valid 10-digit phone number',
                    },
                  }
            }
          />
        </div>

        <TextField
          name="email"
          label="Email"
          type="email"
          autoComplete="off"
          hint="Their sign-in codes are sent here."
          rules={{
            required: 'An email is required: sign-in codes are sent there',
            validate: (value) => isValidEmail(value.trim()) || 'Enter a valid email address',
          }}
        />

        <ChoiceField
          name="role"
          label="Role"
          options={roles.map((r) => ({ value: r, label: resolveTone('adminRole', r).label }))}
          rules={{ required: 'Pick a role' }}
        />

        <fieldset className="space-y-3 rounded-card border border-border p-4">
          <legend className="px-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-ink-subtle">
            Area they look after
          </legend>

          {needs.district && (
            <SelectField
              name="district_id"
              label="District"
              placeholder="Select a district"
              loading={isTreePending}
              error={treeError}
              options={districts.map((d) => ({ value: d.id, label: d.name }))}
              rules={{ required: 'A district is required' }}
            />
          )}

          {needs.taluka && (
            <SelectField
              name="taluka_id"
              label="Taluka"
              placeholder={districtId ? 'Select a taluka' : 'Pick a district first'}
              disabled={!districtId}
              loading={isTreePending}
              error={treeError}
              options={talukas.map((t) => ({ value: t.id, label: t.name }))}
              rules={{ required: 'A taluka is required for this role' }}
            />
          )}

          {needs.ward && (
            <SelectField
              name="ward_id"
              label="Ward"
              placeholder={talukaId ? 'Select a ward' : 'Pick a taluka first'}
              disabled={!talukaId}
              loading={isTreePending}
              error={treeError}
              options={wards.map((w) => ({ value: w.id, label: w.name }))}
              rules={{ required: 'A ward is required for this role' }}
            />
          )}
        </fieldset>

        <div className="flex items-center justify-end gap-2.5 border-t border-divider pt-4">
          {onCancel && (
            <Button variant="secondary" onClick={onCancel}>
              Cancel
            </Button>
          )}
          <Button
            type="submit"
            isLoading={form.formState.isSubmitting}
            loadingText={isEdit ? 'Saving…' : 'Creating…'}
          >
            {isEdit ? 'Save changes' : 'Create sub-admin'}
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}
