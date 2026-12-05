import { ApiError, UNAUTHORIZED_EVENT, apiFetch } from '@/lib/api-client';
import { session } from '@/lib/session';

interface FakeResponseInit {
  status: number;
  body?: unknown;
  jsonFails?: boolean;
}

// Minimal Response stand-in: jsdom does not ship a fetch Response implementation.
function fakeResponse({ status, body, jsonFails = false }: FakeResponseInit): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: 'Status text',
    json: jsonFails ? () => Promise.reject(new Error('invalid json')) : () => Promise.resolve(body),
  } as unknown as Response;
}

describe('apiFetch', () => {
  const fetchMock = jest.fn<Promise<Response>, [string, RequestInit?]>();

  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  it('should send the Authorization Bearer header when a token is stored', async () => {
    // GIVEN
    session.setToken('abc.def.ghi');
    fetchMock.mockResolvedValue(fakeResponse({ status: 200, body: { ok: true } }));

    // WHEN
    const result = await apiFetch<{ ok: boolean }>('/auth/me');

    // THEN
    expect(result).toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/auth\/me$/);
    expect(init?.headers).toMatchObject({ Authorization: 'Bearer abc.def.ghi' });
  });

  it('should not send the Authorization header when there is no token', async () => {
    // GIVEN
    fetchMock.mockResolvedValue(fakeResponse({ status: 200, body: {} }));

    // WHEN
    await apiFetch('/auth/login');

    // THEN
    const [, init] = fetchMock.mock.calls[0];
    expect(init?.headers).not.toHaveProperty('Authorization');
  });

  it('should clear the session and dispatch the unauthorized event on 401', async () => {
    // GIVEN
    session.setToken('expired-token');
    const listener = jest.fn();
    window.addEventListener(UNAUTHORIZED_EVENT, listener);
    fetchMock.mockResolvedValue(
      fakeResponse({ status: 401, body: { statusCode: 401, message: 'Unauthorized' } }),
    );

    // WHEN
    const call = apiFetch('/auth/me');

    // THEN
    await expect(call).rejects.toMatchObject({ name: 'ApiError', status: 401 });
    expect(localStorage.getItem('accessToken')).toBeNull();
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener(UNAUTHORIZED_EVENT, listener);
  });

  it('should build an ApiError from a Nest error with a string message', async () => {
    // GIVEN
    fetchMock.mockResolvedValue(
      fakeResponse({ status: 409, body: { statusCode: 409, message: 'UPC already exists' } }),
    );

    // WHEN
    const call = apiFetch('/products');

    // THEN
    await expect(call).rejects.toMatchObject({
      status: 409,
      message: 'UPC already exists',
      messages: ['UPC already exists'],
    });
  });

  it('should build an ApiError from a Nest error with a string[] message', async () => {
    // GIVEN
    fetchMock.mockResolvedValue(
      fakeResponse({
        status: 400,
        body: { statusCode: 400, message: ['username must not be empty', 'password must not be empty'] },
      }),
    );

    // WHEN
    const call = apiFetch('/auth/login', { method: 'POST' });

    // THEN
    const error = await call.catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(400);
    expect((error as ApiError).messages).toEqual([
      'username must not be empty',
      'password must not be empty',
    ]);
    expect((error as ApiError).message).toBe('username must not be empty. password must not be empty');
  });

  it('should fall back to statusText when the error body is not JSON', async () => {
    // GIVEN
    fetchMock.mockResolvedValue(fakeResponse({ status: 500, jsonFails: true }));

    // WHEN
    const call = apiFetch('/products');

    // THEN
    await expect(call).rejects.toMatchObject({ status: 500, message: 'Status text' });
  });

  it('should throw an ApiError with status 0 when the network fails', async () => {
    // GIVEN
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    // WHEN
    const call = apiFetch('/auth/me');

    // THEN
    await expect(call).rejects.toMatchObject({
      status: 0,
      message: 'No se pudo conectar con el servidor',
    });
  });
});
