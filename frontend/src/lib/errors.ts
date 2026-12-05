import { ApiError } from '@/lib/api-client';

export interface ErrorInfo {
  status: number;
  messages: string[];
  errorId?: string;
}

export function toErrorInfo(err: unknown): ErrorInfo {
  if (err instanceof ApiError) {
    const messages =
      err.status === 403 ? ['No tiene permisos para esta operación'] : err.messages;
    return { status: err.status, messages, errorId: err.errorId };
  }
  return { status: -1, messages: ['Error inesperado'] };
}
