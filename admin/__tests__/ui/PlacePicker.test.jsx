/**
 * PlacePicker: district → taluka → ward, narrowed to the admin's area, clearing lower levels
 * when a parent changes, and with a filter on a long ward list (B15: the worker form offered all
 * 16,037 wards in one select).
 *
 * @jest-environment jsdom
 */

import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import PlacePicker from '@/components/ui/PlacePicker';
import {
  describePlace,
  filterWards,
  findPlaceId,
  resolvePlaceValue,
} from '@/components/ui/placePicker.utils';
import { qk } from '@/api/queryKeys';

const MANY_WARDS = Array.from({ length: 15 }, (_, index) => ({
  id: `ward-r${index + 1}`,
  name: index === 6 ? 'Raiya' : `Rajkot ${index + 1}`,
  ward_number: index + 1,
}));

const TREE = [
  {
    id: 'district-rajkot',
    name: 'Rajkot',
    talukas: [
      { id: 'taluka-rajkot', name: 'Rajkot City', wards: MANY_WARDS },
      { id: 'taluka-gondal', name: 'Gondal', wards: [{ id: 'ward-g1', name: 'Gondal East', ward_number: 1 }] },
    ],
  },
  {
    id: 'district-surat',
    name: 'Surat',
    talukas: [{ id: 'taluka-surat', name: 'Surat City', wards: [{ id: 'ward-s1', name: 'Adajan', ward_number: 1 }] }],
  },
];

function Harness({ initial = {}, onChangeSpy = () => {}, ...props }) {
  const [value, setValue] = useState(initial);
  return (
    <PlacePicker
      value={value}
      onChange={(next) => {
        onChangeSpy(next);
        setValue(next);
      }}
      {...props}
    />
  );
}

function renderPicker(props) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  queryClient.setQueryData(qk.locations.all, TREE);
  return render(
    <QueryClientProvider client={queryClient}>
      <Harness {...props} />
    </QueryClientProvider>,
  );
}

const optionLabels = (select) => [...select.querySelectorAll('option')].map((option) => option.textContent);

describe('PlacePicker', () => {
  it('offers every district to the super admin and clears lower levels when a parent changes', () => {
    const onChangeSpy = jest.fn();
    renderPicker({ scope: { role: 'admin' }, onChangeSpy });

    const district = screen.getByRole('combobox', { name: 'District' });
    expect(optionLabels(district)).toEqual(['Select a district', 'Rajkot', 'Surat']);

    fireEvent.change(district, { target: { value: 'district-rajkot' } });
    fireEvent.change(screen.getByRole('combobox', { name: 'Taluka' }), { target: { value: 'taluka-gondal' } });
    // Gondal has a single ward, but the choice is optional, so it is not picked for the admin.
    expect(screen.getByRole('combobox', { name: 'Ward' })).toHaveValue('');
    fireEvent.change(screen.getByRole('combobox', { name: 'Ward' }), { target: { value: 'ward-g1' } });

    fireEvent.change(screen.getByRole('combobox', { name: 'District' }), { target: { value: 'district-surat' } });
    expect(onChangeSpy).toHaveBeenLastCalledWith({ districtId: 'district-surat', talukaId: 'taluka-surat', wardId: '' });
    expect(screen.getByRole('combobox', { name: 'Ward' })).toHaveValue('');
  });

  it('narrows to the ward admin’s own ward and picks it when a ward is required', () => {
    renderPicker({
      scope: { role: 'ward_admin', district_id: 'district-rajkot', taluka_id: 'taluka-gondal', ward_id: 'ward-g1' },
      required: true,
    });

    expect(optionLabels(screen.getByRole('combobox', { name: 'District' }))).toEqual(['Select a district', 'Rajkot']);
    expect(screen.getByRole('combobox', { name: 'District' })).toHaveValue('district-rajkot');
    expect(screen.getByRole('combobox', { name: 'Taluka' })).toHaveValue('taluka-gondal');
    expect(screen.getByRole('combobox', { name: 'Ward' })).toHaveValue('ward-g1');
  });

  it('stops at the requested level', () => {
    renderPicker({ scope: { role: 'admin' }, level: 'taluka' });
    expect(screen.getByRole('combobox', { name: 'Taluka' })).toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Ward' })).not.toBeInTheDocument();
  });

  it('shows the district and taluka of a saved ward', () => {
    renderPicker({ scope: { role: 'admin' }, initial: { wardId: 'ward-r7' } });
    expect(screen.getByRole('combobox', { name: 'District' })).toHaveValue('district-rajkot');
    expect(screen.getByRole('combobox', { name: 'Taluka' })).toHaveValue('taluka-rajkot');
    expect(screen.getByRole('combobox', { name: 'Ward' })).toHaveValue('ward-r7');
  });

  it('filters a long ward list as the admin types', () => {
    renderPicker({ scope: { role: 'admin' }, initial: { districtId: 'district-rajkot', talukaId: 'taluka-rajkot' } });

    const ward = screen.getByRole('combobox', { name: 'Ward' });
    expect(ward.querySelectorAll('option')).toHaveLength(16);

    fireEvent.change(screen.getByLabelText('Filter wards'), { target: { value: 'raiya' } });
    expect(optionLabels(ward)).toEqual(['Select a ward', 'Raiya (Ward-7)']);
  });

  it('has no filter box on a short ward list', () => {
    renderPicker({ scope: { role: 'admin' }, initial: { wardId: 'ward-g1' } });
    expect(screen.queryByLabelText('Filter wards')).not.toBeInTheDocument();
  });
});

describe('placePicker.utils', () => {
  it('fills the parents of a saved taluka or ward', () => {
    expect(resolvePlaceValue(TREE, { talukaId: 'taluka-surat' })).toEqual({
      districtId: 'district-surat',
      talukaId: 'taluka-surat',
      wardId: '',
    });
    expect(resolvePlaceValue(TREE, { wardId: 'unknown' })).toEqual({ districtId: '', talukaId: '', wardId: 'unknown' });
  });

  it('names the place at a level', () => {
    const value = { wardId: 'ward-g1' };
    expect(describePlace(TREE, value, 'ward')).toBe('Gondal East (Ward-1), Gondal');
    expect(describePlace(TREE, value, 'taluka')).toBe('Gondal');
    expect(describePlace(TREE, value, 'district')).toBe('Rajkot');
    expect(describePlace(TREE, {}, 'district')).toBeNull();
    expect(findPlaceId({ districtId: 'd', talukaId: 't', wardId: '' }, 'taluka')).toBe('t');
  });

  it('keeps the picked ward while filtering, and matches a ward number', () => {
    expect(filterWards(MANY_WARDS, 'raiya', 'ward-r1').map((ward) => ward.id)).toEqual(['ward-r1', 'ward-r7']);
    expect(filterWards(MANY_WARDS, '12').map((ward) => ward.id)).toEqual(['ward-r12']);
    expect(filterWards(MANY_WARDS, '  ')).toHaveLength(15);
  });
});
