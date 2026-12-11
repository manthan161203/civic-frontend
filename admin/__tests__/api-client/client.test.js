/**
 * @civic/api-client: the HTTP core both apps build from. Run from the admin
 * suite because mobile has no test runner yet.
 *
 * Requests never leave the process: each client gets an axios adapter that
 * answers from a script, and the refresh call (a bare `axios.post`) is spied on.
 *
 * @jest-environment jsdom
 */

import axios from 'axios';
import { ApiError, createApiClient, createRandomIdempotencyKey } from '@civic/api-client';

const BASE_URL = 'http://api.test';

function memoryTokens(access = 'old-access', refresh = 'old-refresh') {
  const stored = { access, refresh };
  return {
    stored,
    getAccess: () => stored.access,
    getRefresh: () => stored.refresh,
    set: (nextAccess, nextRefresh) => {
      stored.access = nextAccess;
      stored.refresh = nextRefresh;
    },
    clear: () => {
      stored.access = null;
      stored.refresh = null;
    },
  };
}

function respond(config, status, body, headers = {}) {
  const response = { status, data: body, headers, config, statusText: String(status) };
  if (status >= 200 && status < 300) return Promise.resolve(response);
  const error = new axios.AxiosError(`HTTP ${status}`, null, config, null, response);
  return Promise.reject(error);
}

/** A client whose requests are answered by `handler(config)`; every request is recorded. */
function buildClient(handler, overrides = {}) {
  const tokenStorage = memoryTokens();
  const client = createApiClient({
    baseUrl: BASE_URL,
    timeoutMs: 1000,
    tokenStorage,
    requestIdPrefix: 'test',
    baseDelayMs: 1,
    ...overrides,
  });
  const requests = [];
  client.http.defaults.adapter = (config) => {
    requests.push(config);
    return handler(config, requests.length);
  };
  return { client, requests, tokenStorage };
}

afterEach(() => jest.restoreAllMocks());

describe('envelope', () => {
  it('unwraps data from an /api/v1 response', async () => {
    const { client } = buildClient((config) =>
      respond(config, 200, { success: true, data: { version: '1' }, message: '', errors: null, request_id: 'r' }),
    );

    await expect(client.get('/api/v1/meta')).resolves.toEqual({ version: '1' });
  });

  it('returns a legacy body unchanged, even one with success and data keys', async () => {
    const body = { success: true, data: [1, 2], count: 2 };
    const { client } = buildClient((config) => respond(config, 200, body));

    await expect(client.get('/admin/report')).resolves.toEqual(body);
  });

  it('turns an envelope error into an ApiError with field messages and the request id', async () => {
    const { client } = buildClient((config) =>
      respond(config, 422, {
        success: false,
        data: null,
        message: 'Validation error',
        errors: [
          { field: 'page', message: 'Input should be greater than 0', code: 'greater_than' },
          { field: null, message: 'Validation error', code: null },
        ],
        request_id: 'req-42',
      }),
    );

    const failure = await client.get('/api/v1/issues', { params: { page: 0 } }).catch((error) => error);

    expect(failure).toBeInstanceOf(ApiError);
    expect(failure.kind).toBe('validation');
    expect(failure.fieldErrors).toEqual({ page: 'Input should be greater than 0' });
    expect(failure.message).toBe('Please correct the highlighted fields.');
    expect(failure.requestId).toBe('req-42');
  });

  it('shows the message of an envelope error that names no field', async () => {
    const { client } = buildClient((config) =>
      respond(config, 404, {
        success: false,
        data: null,
        message: 'Issue 7 not found',
        errors: [{ field: null, message: 'Issue 7 not found', code: null }],
        request_id: 'r',
      }),
    );

    await expect(client.get('/api/v1/issues/7')).rejects.toMatchObject({
      kind: 'notFound',
      message: 'Issue 7 not found',
      fieldErrors: null,
    });
  });
});

describe('retries', () => {
  const failTwiceThenSucceed = (config, count) =>
    count < 3 ? respond(config, 502, { detail: 'busy' }) : respond(config, 200, { ok: true });

  it('retries a GET through transient failures', async () => {
    const { client, requests } = buildClient(failTwiceThenSucceed);

    await expect(client.get('/issues')).resolves.toEqual({ ok: true });
    expect(requests).toHaveLength(3);
  });

  it.each(['post', 'patch', 'del'])('sends a %s exactly once', async (verb) => {
    const { client, requests } = buildClient(failTwiceThenSucceed);
    const call = verb === 'del' ? client.del('/x') : client[verb]('/x', { a: 1 });

    await expect(call).rejects.toMatchObject({ status: 502 });
    expect(requests).toHaveLength(1);
  });

  it('retries a write that carries an Idempotency-Key', async () => {
    const { client, requests } = buildClient(failTwiceThenSucceed);

    await expect(
      client.post('/sync/batch', {}, { headers: { 'Idempotency-Key': 'batch-1' } }),
    ).resolves.toEqual({ ok: true });
    expect(requests).toHaveLength(3);
  });

  const idempotencyKeyOf = (config) =>
    Object.entries(config.headers || {}).find(([name]) => name.toLowerCase() === 'idempotency-key')?.[1];

  it.each(['post', 'patch', 'del'])(
    'gives an /api/v1 %s one Idempotency-Key and retries it with that key',
    async (verb) => {
      const { client, requests } = buildClient(failTwiceThenSucceed);
      const url = '/api/v1/issues/1';
      const call = verb === 'del' ? client.del(url) : client[verb](url, { a: 1 });

      await expect(call).resolves.toEqual({ ok: true });
      expect(requests).toHaveLength(3);
      const keys = requests.map(idempotencyKeyOf);
      expect(keys[0]).toMatch(/^[0-9a-f-]{36}$/);
      expect(new Set(keys).size).toBe(1);
    },
  );

  it('gives two separate /api/v1 writes different keys', async () => {
    const { client, requests } = buildClient((config) => respond(config, 200, { ok: true }));

    await client.post('/api/v1/issues', { a: 1 });
    await client.post('/api/v1/issues', { a: 1 });

    expect(idempotencyKeyOf(requests[0])).not.toBe(idempotencyKeyOf(requests[1]));
  });

  it('adds no key to a legacy write, which the server cannot deduplicate', async () => {
    const { client, requests } = buildClient(failTwiceThenSucceed);

    await expect(client.post('/issues', { a: 1 })).rejects.toMatchObject({ status: 502 });
    expect(requests).toHaveLength(1);
    expect(idempotencyKeyOf(requests[0])).toBeUndefined();
  });

  it('keeps an Idempotency-Key the caller chose', async () => {
    const { client, requests } = buildClient((config) => respond(config, 200, { ok: true }));

    await client.post('/api/v1/issues', {}, { headers: { 'Idempotency-Key': 'caller-key-1' } });

    expect(idempotencyKeyOf(requests[0])).toBe('caller-key-1');
  });

  it('does not retry a 4xx', async () => {
    const { client, requests } = buildClient((config) => respond(config, 400, { detail: 'bad' }));

    await expect(client.get('/x')).rejects.toMatchObject({ status: 400, message: 'bad' });
    expect(requests).toHaveLength(1);
  });

  it('stops when waitBeforeRetry gives up, and reports the retry to the hooks once', async () => {
    const hooks = {
      onRetryStart: jest.fn(),
      onRetryFinish: jest.fn(),
      waitBeforeRetry: jest.fn().mockResolvedValue(false),
    };
    const { client, requests } = buildClient(failTwiceThenSucceed, { hooks });

    await expect(client.get('/x')).rejects.toMatchObject({ status: 502 });
    expect(requests).toHaveLength(1);
    expect(hooks.onRetryStart).toHaveBeenCalledTimes(1);
    expect(hooks.onRetryFinish).toHaveBeenCalledTimes(1);
  });
});

describe('retry rules for answers that name a reason', () => {
  const envelopeError = (code) => ({
    success: false,
    data: null,
    message: 'Changing the phone number is not available right now.',
    errors: [{ field: null, message: 'Changing the phone number is not available right now.', code }],
    request_id: 'r-1',
  });

  it('sends an /api/v1 write once when a 503 carries no Retry-After', async () => {
    const hooks = { onRetryStart: jest.fn(), onRetryFinish: jest.fn() };
    const { client, requests } = buildClient((config) => respond(config, 503, { detail: 'down' }), { hooks });

    await expect(client.post('/api/v1/me/phone/send-code', { phone: '1' })).rejects.toMatchObject({ status: 503 });
    expect(requests).toHaveLength(1);
    // The banner's "retrying" state comes from this hook; nothing is retried, so it never fires.
    expect(hooks.onRetryStart).not.toHaveBeenCalled();
  });

  it('retries a 503 that carries Retry-After', async () => {
    const { client, requests } = buildClient((config, count) =>
      count < 2 ? respond(config, 503, { detail: 'busy' }, { 'retry-after': '0' }) : respond(config, 200, { ok: true }),
    );

    await expect(client.get('/x')).resolves.toEqual({ ok: true });
    expect(requests).toHaveLength(2);
  });

  it('does not wait out a Retry-After longer than ten seconds', async () => {
    const { client, requests } = buildClient((config) =>
      respond(config, 503, { detail: 'busy' }, { 'retry-after': '120' }),
    );

    await expect(client.get('/x')).rejects.toMatchObject({ status: 503, retryAfterMs: 120000 });
    expect(requests).toHaveLength(1);
  });

  it.each([503, 500, 429])('never retries a %i whose envelope carries an error code, and exposes the code', async (status) => {
    const { client, requests } = buildClient((config) =>
      respond(config, status, envelopeError('phone_change_unavailable'), { 'retry-after': '0' }),
    );

    const failure = await client.post('/api/v1/me/phone/send-code', {}).catch((error) => error);

    expect(failure).toBeInstanceOf(ApiError);
    expect(failure.code).toBe('phone_change_unavailable');
    expect(failure.retryable).toBe(false);
    expect(failure.message).toBe('Changing the phone number is not available right now.');
    expect(requests).toHaveLength(1);
  });

  it('leaves code null when the envelope names none', async () => {
    const { client } = buildClient((config) => respond(config, 400, envelopeError(null)));

    await expect(client.get('/api/v1/x')).rejects.toMatchObject({ code: null, status: 400 });
  });
});

describe('offline or unreachable', () => {
  const networkFailure = (config) => Promise.reject(new axios.AxiosError('Network Error', 'ERR_NETWORK', config, {}));

  it('says offline when the injected isOnline reports no connection', async () => {
    const { client } = buildClient(networkFailure, { isOnline: () => false, maxAttempts: 1 });

    const failure = await client.get('/x').catch((error) => error);

    expect(failure.kind).toBe('network');
    expect(failure.isDeviceOffline).toBe(true);
    expect(failure.isOffline).toBe(true);
    expect(failure.message).toMatch(/offline/i);
  });

  it('says the server cannot be reached when the device is online', async () => {
    const { client } = buildClient(networkFailure, { isOnline: () => true, maxAttempts: 1 });

    const failure = await client.get('/x').catch((error) => error);

    expect(failure.kind).toBe('network');
    expect(failure.isOffline).toBe(false);
    expect(failure.message).toMatch(/could not reach the server/i);
  });

  it('asks isOnline at the moment the request fails', async () => {
    let isConnected = true;
    const { client } = buildClient(networkFailure, { isOnline: () => isConnected, maxAttempts: 1 });

    isConnected = false;
    const failure = await client.get('/x').catch((error) => error);

    expect(failure.isOffline).toBe(true);
  });
});

describe('id generators', () => {
  it('uses the injected generators for the Idempotency-Key and the X-Request-ID', async () => {
    const { client, requests } = buildClient((config) => respond(config, 200, { ok: true }), {
      createIdempotencyKey: () => 'key-from-app',
      createRequestId: () => 'id-from-app',
    });

    await client.post('/api/v1/issues', {});

    expect(requests[0].headers['Idempotency-Key']).toBe('key-from-app');
    expect(requests[0].headers['X-Request-ID']).toBe('test-id-from-app');
  });

  it('gives every request a different random request id by default', async () => {
    const { client, requests } = buildClient((config) => respond(config, 200, {}));

    await client.get('/x');
    await client.get('/x');

    const [first, second] = requests.map((config) => config.headers['X-Request-ID']);
    expect(first).toMatch(/^test-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(first).not.toBe(second);
  });

  it('builds a v4 UUID from getRandomValues when randomUUID is missing', () => {
    const randomUuid = globalThis.crypto.randomUUID;
    try {
      Object.defineProperty(globalThis.crypto, 'randomUUID', { value: undefined, configurable: true });
      expect(createRandomIdempotencyKey()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    } finally {
      Object.defineProperty(globalThis.crypto, 'randomUUID', { value: randomUuid, configurable: true });
    }
  });

  it('refuses to make a key without Web Crypto instead of falling back to Math.random', () => {
    const cryptoApi = globalThis.crypto;
    const random = jest.spyOn(Math, 'random');
    try {
      Object.defineProperty(globalThis, 'crypto', { value: undefined, configurable: true });
      expect(() => createRandomIdempotencyKey()).toThrow(/Web Crypto/);
      expect(random).not.toHaveBeenCalled();
    } finally {
      Object.defineProperty(globalThis, 'crypto', { value: cryptoApi, configurable: true });
    }
  });
});

describe('token refresh', () => {
  /** 401 for the old token, 200 for the new one. */
  const acceptsOnlyNewToken = (config) =>
    config.headers.Authorization === 'Bearer new-access'
      ? respond(config, 200, { url: config.url })
      : respond(config, 401, { detail: 'expired' });

  it('makes one refresh call for concurrent 401s and replays every request', async () => {
    const refresh = jest
      .spyOn(axios, 'post')
      .mockResolvedValue({ data: { access_token: 'new-access', refresh_token: 'new-refresh' } });
    const { client, tokenStorage } = buildClient(acceptsOnlyNewToken);

    const results = await Promise.all([client.get('/a'), client.get('/b'), client.get('/c')]);

    expect(results.map((body) => body.url)).toEqual(['/a', '/b', '/c']);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(refresh).toHaveBeenCalledWith(
      `${BASE_URL}/api/v1/auth/refresh`,
      { refresh_token: 'old-refresh' },
      expect.any(Object),
    );
    expect(tokenStorage.stored).toEqual({ access: 'new-access', refresh: 'new-refresh' });
  });

  it('reads the token pair out of the envelope the versioned refresh path answers with', async () => {
    jest.spyOn(axios, 'post').mockResolvedValue({
      data: { success: true, data: { access_token: 'new-access', refresh_token: 'new-refresh' } },
    });
    const { client } = buildClient(acceptsOnlyNewToken);

    await expect(client.get('/a')).resolves.toEqual({ url: '/a' });
  });

  it('ends the session when the refresh fails', async () => {
    jest.spyOn(axios, 'post').mockRejectedValue(new Error('refresh rejected'));
    const { client, tokenStorage } = buildClient(acceptsOnlyNewToken);
    const onEnded = jest.fn();
    client.onSessionEnded(onEnded);

    await expect(client.get('/a')).rejects.toMatchObject({ kind: 'unauthenticated', status: 401 });
    expect(onEnded).toHaveBeenCalledTimes(1);
    expect(tokenStorage.stored).toEqual({ access: null, refresh: null });
  });

  it('keeps the session on a 403', async () => {
    const refresh = jest.spyOn(axios, 'post');
    const { client, tokenStorage } = buildClient((config) => respond(config, 403, { detail: 'Out of scope' }));
    const onEnded = jest.fn();
    client.onSessionEnded(onEnded);

    await expect(client.get('/issues/9')).rejects.toMatchObject({ kind: 'forbidden', message: 'Out of scope' });
    expect(refresh).not.toHaveBeenCalled();
    expect(onEnded).not.toHaveBeenCalled();
    expect(tokenStorage.stored.access).toBe('old-access');
  });

  it('treats a 401 from login as wrong credentials, not an expired session', async () => {
    const refresh = jest.spyOn(axios, 'post');
    const { client } = buildClient((config) => respond(config, 401, { detail: 'Invalid credentials' }));
    const onEnded = jest.fn();
    client.onSessionEnded(onEnded);

    await expect(client.post('/auth/login', {})).rejects.toMatchObject({ message: 'Invalid credentials' });
    expect(refresh).not.toHaveBeenCalled();
    expect(onEnded).not.toHaveBeenCalled();
  });
});

describe('request decoration', () => {
  it('sends the bearer token and a prefixed request id', async () => {
    const { client, requests } = buildClient((config) => respond(config, 200, {}));

    await client.get('/x');

    expect(requests[0].headers.Authorization).toBe('Bearer old-access');
    expect(requests[0].headers['X-Request-ID']).toMatch(/^test-[0-9a-f-]{36}$/);
  });
});

describe('cookie mode (the admin console)', () => {
  const setCsrfCookie = (value) => {
    document.cookie = `civic_csrf=${value}; path=/`;
  };

  afterEach(() => {
    document.cookie = 'civic_csrf=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
  });

  it('sends credentials and the cookie header, never a bearer token', async () => {
    const { client, requests } = buildClient((config) => respond(config, 200, {}), { authMode: 'cookie' });

    await client.get('/api/v1/me');

    expect(requests[0].withCredentials).toBe(true);
    expect(requests[0].headers['X-Auth-Mode']).toBe('cookie');
    expect(requests[0].headers.Authorization).toBeUndefined();
    expect(requests[0].headers['X-CSRF-Token']).toBeUndefined();
  });

  it('echoes the CSRF cookie on a write', async () => {
    setCsrfCookie('csrf-1');
    const { client, requests } = buildClient((config) => respond(config, 200, {}), { authMode: 'cookie' });

    await client.patch('/api/v1/me', { name: 'A' });

    expect(requests[0].headers['X-CSRF-Token']).toBe('csrf-1');
  });

  it('refreshes from the cookie and replays the write with the new CSRF token', async () => {
    setCsrfCookie('csrf-old');
    const refresh = jest.spyOn(axios, 'post').mockImplementation(async () => {
      setCsrfCookie('csrf-new');
      return { data: { success: true, data: { access_token: '', refresh_token: '' } } };
    });
    const { client, requests } = buildClient(
      (config, count) => (count === 1 ? respond(config, 401, { detail: 'expired' }) : respond(config, 200, { ok: true })),
      { authMode: 'cookie' },
    );

    await expect(client.patch('/api/v1/me', { name: 'A' })).resolves.toEqual({ ok: true });

    expect(refresh).toHaveBeenCalledWith(
      `${BASE_URL}/api/v1/auth/refresh`,
      {},
      expect.objectContaining({
        withCredentials: true,
        headers: expect.objectContaining({ 'X-Auth-Mode': 'cookie', 'X-CSRF-Token': 'csrf-old' }),
      }),
    );
    expect(requests[1].headers['X-CSRF-Token']).toBe('csrf-new');
    expect(requests[1].headers.Authorization).toBeUndefined();
  });

  it('ends the session when the cookie refresh fails', async () => {
    jest.spyOn(axios, 'post').mockRejectedValue(new Error('refresh rejected'));
    const { client } = buildClient((config) => respond(config, 401, { detail: 'expired' }), { authMode: 'cookie' });
    const onEnded = jest.fn();
    client.onSessionEnded(onEnded);

    await expect(client.get('/api/v1/me')).rejects.toMatchObject({ kind: 'unauthenticated' });
    expect(onEnded).toHaveBeenCalledTimes(1);
  });
});
