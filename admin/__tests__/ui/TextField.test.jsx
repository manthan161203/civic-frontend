/**
 * A TextField with a `transform` (the digits-only phone box) must show what is
 * typed. It rendered `getValues()`, which subscribes to nothing, so after a
 * reset the box stayed empty while the user typed (B17).
 *
 * @jest-environment jsdom
 */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormProvider, useForm } from 'react-hook-form';

import { TextField } from '@/components/ui/form';

const digitsOnly = (value) => value.replace(/\D/g, '').slice(0, 10);

function PhoneForm({ onValues }) {
  const form = useForm({ defaultValues: { phone: '' } });
  return (
    <FormProvider {...form}>
      <TextField name="phone" label="Phone" transform={digitsOnly} />
      <button type="button" onClick={() => form.reset()}>
        Reset
      </button>
      <button type="button" onClick={() => onValues(form.getValues())}>
        Read
      </button>
    </FormProvider>
  );
}

it('shows each masked digit as it is typed, before and after a reset', async () => {
  const user = userEvent.setup();
  const onValues = jest.fn();
  render(<PhoneForm onValues={onValues} />);
  const phone = screen.getByLabelText(/Phone/);

  for (const character of '98-7') await user.type(phone, character);
  expect(phone).toHaveValue('987');

  await user.click(screen.getByRole('button', { name: 'Reset' }));
  expect(phone).toHaveValue('');

  for (const digit of '12345') await user.type(phone, digit);
  expect(phone).toHaveValue('12345');

  await user.click(screen.getByRole('button', { name: 'Read' }));
  expect(onValues).toHaveBeenCalledWith({ phone: '12345' });
});

it('leaves a field without a transform uncontrolled and registered', async () => {
  const user = userEvent.setup();
  function NameForm() {
    const form = useForm({ defaultValues: { name: '' } });
    return (
      <FormProvider {...form}>
        <TextField name="name" label="Name" />
        <output data-testid="name">{form.watch('name')}</output>
      </FormProvider>
    );
  }
  render(<NameForm />);

  await user.type(screen.getByLabelText(/Name/), 'Asha');

  expect(screen.getByLabelText(/Name/)).toHaveValue('Asha');
  expect(screen.getByTestId('name')).toHaveTextContent('Asha');
});
