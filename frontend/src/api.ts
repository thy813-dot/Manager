const TOKEN_KEY = 'clinical_engineering_token';
const tokenStorage = window.sessionStorage;

window.localStorage.removeItem(TOKEN_KEY);

interface ApiOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
}

export function getToken() {
  return tokenStorage.getItem(TOKEN_KEY);
}

export function saveToken(token: string) {
  tokenStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  tokenStorage.removeItem(TOKEN_KEY);
}

export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const headers = new Headers(options.headers);
  const token = getToken();

  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (options.body !== undefined) headers.set('Content-Type', 'application/json');

  const response = await fetch(`/api${path}`, {
    ...options,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  if (response.status === 401 && !path.startsWith('/auth/login') && !path.startsWith('/auth/register')) {
    clearToken();
  }

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    let message = 'Não foi possível concluir a solicitação';

    if (typeof data?.detail === 'string') {
      message = data.detail;
    } else if (Array.isArray(data?.detail)) {
      message = data.detail.map((item: { msg?: string }) => item.msg ?? 'Valor inválido').join(', ');
    }

    throw new Error(message);
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
