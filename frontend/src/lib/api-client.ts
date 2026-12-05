import { env } from '@/lib/env';
import { session } from '@/lib/session';

export const UNAUTHORIZED_EVENT = 'auth:unauthorized';

interface NestErrorBody {
  statusCode?: number;
  message?: string | string[];
  error?: string;
  errorId?: string;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly messages: string[] = [message],
    public readonly errorId?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  static async from(res: Response): Promise<ApiError> {
    let body: NestErrorBody | null = null;
    try {
      body = (await res.json()) as NestErrorBody;
    } catch {
      body = null;
    }
    const raw = body?.message;
    const messages = Array.isArray(raw)
      ? raw
      : [raw ?? body?.error ?? res.statusText ?? 'Error inesperado'];
    return new ApiError(res.status, messages.join('. '), messages, body?.errorId);
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = session.getToken();
  let res: Response;
  try {
    res = await fetch(`${env.apiUrl}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiError(0, 'No se pudo conectar con el servidor');
  }
  if (res.status === 401) {
    session.clear();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
  }
  if (!res.ok) throw await ApiError.from(res);
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}
