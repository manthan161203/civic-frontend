/**
 * Requests that change something are sent once.
 *
 * `post`, `patch` and `del` used to go through the same retry loop as `get`, so
 * a timeout on a geofence broadcast re-sent it up to three times: the server had
 * usually done the work, only the response was slow. A write is never retried
 * unless it carries an idempotency key (CLAUDE.md, invariants).
 *
 * @jest-environment jsdom
 */

import { http, post, patch, del, put } from '@/api/http';

// 502, not 503: a 503 is retried only when it says when to come back (Retry-After).
const serverError = () =>
  Object.assign(new Error('Bad Gateway'), {
    isAxiosError: true,
    config: {},
    response: { status: 502, data: {}, headers: {} },
  });

afterEach(() => jest.restoreAllMocks());

it.each([
  ['post', () => post('/admin/bulk-notify', { message: 'x' }), 'post'],
  ['patch', () => patch('/issues/1', { status: 'resolved' }), 'patch'],
  ['del', () => del('/admin/geofences/1'), 'delete'],
])('%s sends a failing request exactly once', async (_name, call, method) => {
  const spy = jest.spyOn(http, method).mockRejectedValue(serverError());

  await expect(call()).rejects.toMatchObject({ status: 502 });

  expect(spy).toHaveBeenCalledTimes(1);
});

it('put, which is idempotent, still retries a transient failure', async () => {
  const spy = jest
    .spyOn(http, 'put')
    .mockRejectedValueOnce(serverError())
    .mockResolvedValueOnce({ data: { ok: true } });

  await expect(put('/auth/profile', { name: 'x' })).resolves.toEqual({ ok: true });

  expect(spy).toHaveBeenCalledTimes(2);
});
