/**
 * Bulk notifications: typed coordinates did not move the map, and no circle showed who the push
 * would reach (B55). The map now follows the typed point and draws the radius.
 *
 * @jest-environment jsdom
 */

import { render } from '@testing-library/react';

import { buildCircleRing, getCircleStyle, isDrawableCircle } from '@/components/map/civicMap.geometry';
import PanToPosition, { isPannablePosition } from '@/components/map/PanToPosition';

const mockPanTo = jest.fn();
jest.mock('@/components/map/CivicMap', () => ({
  useCivicMap: () => ({ isReady: true, panTo: mockPanTo, fitToPoints: jest.fn() }),
}));

const EARTH_RADIUS_KM = 6371;

function distanceKm([lng1, lat1], [lng2, lat2]) {
  const toRadians = (degrees) => (degrees * Math.PI) / 180;
  const deltaLat = toRadians(lat2 - lat1);
  const deltaLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(deltaLat / 2) ** 2 + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(deltaLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

describe('buildCircleRing', () => {
  it('puts every point the radius away from the centre and closes the ring', () => {
    const center = { lat: 22.3039, lng: 70.8022 };
    const ring = buildCircleRing(center, 2);

    expect(ring).toHaveLength(65);
    expect(ring[0]).toEqual(ring[ring.length - 1]);
    for (const point of ring) {
      expect(distanceKm([center.lng, center.lat], point)).toBeCloseTo(2, 3);
    }
  });
});

it('draws only a real circle', () => {
  expect(isDrawableCircle({ lat: 22, lng: 71 }, 0.5)).toBe(true);
  expect(isDrawableCircle({ lat: 22, lng: 71 }, 0)).toBe(false);
  expect(isDrawableCircle({ lat: Number.NaN, lng: 71 }, 1)).toBe(false);
  expect(isDrawableCircle(null, 1)).toBe(false);
});

it('colours the circle with the theme’s primary colour', () => {
  expect(getCircleStyle('light').color).toMatch(/^#/);
  expect(getCircleStyle('dark').color).not.toBe(getCircleStyle('light').color);
});

describe('PanToPosition', () => {
  beforeEach(() => mockPanTo.mockClear());

  it('moves the map to typed coordinates', () => {
    const { rerender } = render(<PanToPosition lat={22.2587} lng={71.1924} />);
    rerender(<PanToPosition lat={21.1702} lng={72.8311} />);

    expect(mockPanTo).toHaveBeenLastCalledWith({ lat: 21.1702, lng: 72.8311 }, undefined);
  });

  it('ignores coordinates that are off the globe', () => {
    render(<PanToPosition lat={220} lng={71} />);
    expect(mockPanTo).not.toHaveBeenCalled();
    expect(isPannablePosition(22, 181)).toBe(false);
    expect(isPannablePosition(null, 71)).toBe(false);
  });
});
