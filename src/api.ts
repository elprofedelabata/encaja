import type { Data } from './types';

const BASE = 'api/index.php';

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

async function request<T>(route: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE}?r=${route}`, { credentials: 'same-origin', ...init });
  } catch {
    throw new ApiError('No hay conexión. Comprueba internet e inténtalo otra vez.', 0);
  }
  const body = await response.json().catch(() => null);
  if (!response.ok || body === null) {
    throw new ApiError(body?.error ?? 'El servidor no responde bien. Inténtalo otra vez.', response.status);
  }
  return body as T;
}

export const loadData = () => request<Data | { needsSetup: true; codeFile: string }>('data');

export type Fields = Record<string, string | number | Blob>;

export function send<T = Data>(route: string, fields: Fields = {}): Promise<T> {
  const body = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value instanceof Blob) body.append(key, value, `${key}.jpg`);
    else body.append(key, String(value));
  }
  return request<T>(route, { method: 'POST', headers: { 'X-Encaja': '1' }, body });
}

export const photoUrl = (photo: string, thumb = false) => `${BASE}?r=photo&f=${photo}${thumb ? '-t' : ''}`;
