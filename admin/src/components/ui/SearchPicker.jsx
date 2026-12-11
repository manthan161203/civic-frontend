'use client';

import { useId } from 'react';

import Field, { CONTROL_CLASSES, borderClass } from './Field';

/**
 * Pick one record by typing part of its name: a search box above a select of the matches.
 *
 * For choices that used to be raw ids typed by hand (an issue, a worker, an admin). The page
 * owns the search (a server `search` parameter, or a filter over a list it already has) and
 * passes the matches in `options`; the option already picked is kept in the select even when
 * the latest search does not return it, so typing never blanks the choice.
 *
 * @param {object} props
 * @param {string} props.label
 * @param {string} props.query the search text
 * @param {(query: string) => void} props.onQueryChange
 * @param {{ value: string, label: string }[]} props.options the matches for `query`
 * @param {string} props.value the id picked, or ''
 * @param {{ value: string, label: string } | null} [props.selectedOption] how to show `value`
 *   when it is not among `options`
 * @param {(value: string) => void} props.onChange
 * @param {boolean} [props.isLoading]
 * @param {string} [props.searchPlaceholder]
 * @param {string} [props.placeholder] the empty choice
 * @param {string} [props.hint]
 * @param {string} [props.error] a message for the field
 * @param {boolean} [props.required]
 * @param {boolean} [props.disabled]
 */
export default function SearchPicker({
  label,
  query,
  onQueryChange,
  options,
  value,
  selectedOption = null,
  onChange,
  isLoading = false,
  searchPlaceholder = 'Type to search',
  placeholder = 'Select…',
  hint,
  error,
  required = false,
  disabled = false,
}) {
  const id = useId();
  const visibleOptions =
    value && selectedOption && !options.some((option) => option.value === value)
      ? [selectedOption, ...options]
      : options;
  const emptyLabel = isLoading
    ? 'Searching…'
    : visibleOptions.length === 0
      ? query.trim()
        ? 'No matches'
        : placeholder
      : placeholder;

  return (
    <Field label={label} htmlFor={`${id}-select`} hint={hint} error={error} required={required}>
      {({ describedBy, invalid }) => (
        <div className="space-y-2">
          <input
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder={searchPlaceholder}
            aria-label={`Search ${label.toLowerCase()}`}
            disabled={disabled}
            className={`${CONTROL_CLASSES} ${borderClass(false)}`}
          />
          <select
            id={`${id}-select`}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            disabled={disabled}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            className={`${CONTROL_CLASSES} ${borderClass(invalid)}`}
          >
            <option value="">{emptyLabel}</option>
            {visibleOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      )}
    </Field>
  );
}
