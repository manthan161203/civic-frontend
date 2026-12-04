/**
 * A select whose options load after the form opened must still show the saved
 * value. A native select cannot show a value before its option exists, so the
 * worker and sub-admin edit forms opened with their ward looking unset.
 *
 * @jest-environment jsdom
 */

import { render } from '@testing-library/react';
import { FormProvider, useForm } from 'react-hook-form';

import { SelectField } from '@/components/ui/form';

function WardForm({ options }) {
  const form = useForm({ defaultValues: { ward_id: 'ward-1' } });
  return (
    <FormProvider {...form}>
      <SelectField name="ward_id" label="Ward" options={options} />
    </FormProvider>
  );
}

it('shows the saved value once options that loaded late arrive', () => {
  const { rerender } = render(<WardForm options={[]} />);

  rerender(<WardForm options={[{ value: 'ward-1', label: 'Raiya' }]} />);

  expect(document.getElementById('ward_id')).toHaveValue('ward-1');
});
