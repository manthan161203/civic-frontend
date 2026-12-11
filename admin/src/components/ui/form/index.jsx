'use client';

import { useEffect } from 'react';
import { useController, useFormContext } from 'react-hook-form';
import Field, { CONTROL_CLASSES, borderClass } from '../Field';
import Spinner from '../Spinner';
import Icon from '../Icon';

/**
 * RHF-bound controls.
 *
 * Four concrete components rather than one generic render-prop `<Field>`,
 * because the whole console contains exactly four kinds of control — text,
 * select, textarea and a row of choice chips — and a render-prop abstraction
 * costs more than it saves at that count.
 *
 * Each reads its error from `useFormContext`, so the 422 routed by
 * `useApiForm` lands on the control without the screen wiring anything.
 */

/** Pull the error message for a possibly-nested field name. */
function errorFor(errors, name) {
  const node = name.split('.').reduce((acc, part) => acc?.[part], errors);
  return node?.message;
}

/**
 * @typedef {object} TextFieldProps
 * @property {string} name must equal the API payload key — see useApiForm
 * @property {string} label
 * @property {string} [hint]
 * @property {string} [prefix] static text inside the control, e.g. "+91"
 * @property {(value: string) => string} [transform] applied on change, e.g. digits-only
 * @property {object} [rules] react-hook-form validation rules
 */

/** @param {TextFieldProps & Record<string, any>} props */
export function TextField({ transform, ...props }) {
  // Two components rather than one with a branch, because the masked field needs its own
  // subscription (useController) and hooks cannot be called conditionally.
  return transform ? <MaskedTextField transform={transform} {...props} /> : <PlainTextField {...props} />;
}

/** The input inside a field, with the optional static prefix. */
function TextInput({ name, prefix, describedBy, invalid, inputProps }) {
  return (
    <div className="relative">
      {prefix && (
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-ink-muted">
          {prefix}
        </span>
      )}
      <input
        id={name}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        className={`${CONTROL_CLASSES} ${borderClass(invalid)} ${prefix ? 'pl-12' : ''}`}
        {...inputProps}
      />
    </div>
  );
}

/** An uncontrolled input registered with the form: no re-render per keystroke. */
function PlainTextField({ name, label, hint, prefix, rules, ...inputProps }) {
  const { register, formState } = useFormContext();
  const error = errorFor(formState.errors, name);

  return (
    <Field label={label} htmlFor={name} hint={hint} error={error} required={Boolean(rules?.required)}>
      {({ describedBy, invalid }) => (
        <TextInput
          name={name}
          prefix={prefix}
          describedBy={describedBy}
          invalid={invalid}
          inputProps={{ ...register(name, rules), ...inputProps }}
        />
      )}
    </Field>
  );
}

/**
 * A controlled input whose typed text is masked as it changes, e.g. digits only.
 *
 * It renders from `useController`, which subscribes to the field. It used to render
 * `getValues(name)` after `setValue`, which subscribes to nothing, so the box only redrew
 * when something else re-rendered the form: after a reset, typed digits did not show.
 */
function MaskedTextField({ name, label, hint, prefix, transform, rules, ...inputProps }) {
  const { field, fieldState } = useController({ name, rules });

  return (
    <Field
      label={label}
      htmlFor={name}
      hint={hint}
      error={fieldState.error?.message}
      required={Boolean(rules?.required)}
    >
      {({ describedBy, invalid }) => (
        <TextInput
          name={name}
          prefix={prefix}
          describedBy={describedBy}
          invalid={invalid}
          inputProps={{
            ...inputProps,
            name: field.name,
            ref: field.ref,
            onBlur: field.onBlur,
            // Masking happens here rather than at submit so the user sees what will
            // actually be sent, but the *payload* transform (adding "+91", dropping empty
            // strings) stays at submit, so a 422 on `phone` still highlights this box.
            onChange: (event) => field.onChange(transform(event.target.value)),
            value: field.value ?? '',
            disabled: inputProps.disabled ?? field.disabled,
          }}
        />
      )}
    </Field>
  );
}

/**
 * @param {{ name: string, label: string, options: {value: string, label: string}[],
 *          placeholder?: string, hint?: string, disabled?: boolean,
 *          loading?: boolean, error?: unknown, rules?: object }} props
 *   `loading` and `error` describe the *options* request, not the field value —
 *   a cascading select whose parent list failed to load previously rendered as
 *   an empty dropdown with no explanation.
 */
export function SelectField({
  name,
  label,
  options,
  placeholder = 'Select…',
  hint,
  disabled = false,
  loading = false,
  error: optionsError,
  rules,
}) {
  const { register, formState, getValues, setValue } = useFormContext();
  const fieldError = errorFor(formState.errors, name);

  const message = fieldError ?? (optionsError ? 'Could not load these options.' : undefined);

  // A native select cannot show a value before its option exists. When the
  // options arrive after the form opened (a cached list that was not cached
  // yet), the saved value is in the form but the control looks empty, so it is
  // put back once the options render.
  const optionValues = options.map((option) => option.value).join('|');
  useEffect(() => {
    const currentValue = getValues(name);
    if (currentValue) setValue(name, currentValue);
  }, [optionValues, name, getValues, setValue]);

  return (
    <Field
      label={label}
      htmlFor={name}
      hint={hint}
      error={message}
      required={Boolean(rules?.required)}
    >
      {({ describedBy, invalid }) => (
        <div className="relative">
          <select
            id={name}
            disabled={disabled || loading}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            {...register(name, rules)}
            className={`${CONTROL_CLASSES} ${borderClass(invalid)} appearance-none pr-10`}
          >
            <option value="">{loading ? 'Loading…' : placeholder}</option>
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-subtle">
            {loading ? <Spinner size="sm" label={null} /> : <Icon name="chevronDown" size={16} />}
          </span>
        </div>
      )}
    </Field>
  );
}

/** @param {{ name: string, label: string, rows?: number, hint?: string, rules?: object }} props */
export function TextAreaField({ name, label, rows = 4, hint, rules, ...rest }) {
  const { register, formState } = useFormContext();
  const error = errorFor(formState.errors, name);

  return (
    <Field label={label} htmlFor={name} hint={hint} error={error} required={Boolean(rules?.required)}>
      {({ describedBy, invalid }) => (
        <textarea
          id={name}
          rows={rows}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          {...register(name, rules)}
          className={`${CONTROL_CLASSES} h-auto py-2.5 leading-relaxed ${borderClass(invalid)}`}
          {...rest}
        />
      )}
    </Field>
  );
}

/**
 * A row of chips, for a short mutually-exclusive choice.
 *
 * Rendered as real radios so arrow-key navigation and screen-reader grouping
 * come for free; the chip look is the label.
 *
 * @param {{ name: string, label: string, options: {value: string, label: string}[],
 *          hint?: string, rules?: object }} props
 */
export function ChoiceField({ name, label, options, hint, rules }) {
  const { register, watch, formState } = useFormContext();
  const error = errorFor(formState.errors, name);
  const current = watch(name);

  return (
    <Field label={label} htmlFor={`${name}-${options[0]?.value}`} hint={hint} error={error}>
      {() => (
        <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
          {options.map((option) => {
            const selected = current === option.value;
            return (
              <label
                key={option.value}
                className={`cursor-pointer rounded-full border px-3.5 py-2 text-label
                  transition-colors duration-[var(--duration-short-2)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary ${
                    selected
                      ? 'border-primary bg-primary-soft text-primary'
                      : 'border-border bg-surface text-ink-muted hover:border-border-strong/60 hover:text-ink'
                  }`}
              >
                <input
                  id={`${name}-${option.value}`}
                  type="radio"
                  value={option.value}
                  {...register(name, rules)}
                  className="sr-only"
                />
                {option.label}
              </label>
            );
          })}
        </div>
      )}
    </Field>
  );
}

export { FormError } from '../Field';
