/**
 * API client for Backend. Uses VITE_API_URL (default http://localhost:8000).
 * Token is read from localStorage (v4_auth.token) for each request.
 * On 401, onUnauthorized callback is invoked (e.g. clear auth / redirect to login).
 */

const AUTH_KEY = 'v4_auth';
const BASE = 'api/v1';

let onUnauthorized = () => {};

export function setUnauthorizedHandler(fn) {
  onUnauthorized = typeof fn === 'function' ? fn : () => {};
}

const getBaseUrl = () => import.meta.env.VITE_API_URL || 'http://localhost:8000';

export function getToken() {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    return data?.token ?? null;
  } catch {
    return null;
  }
}

/**
 * @param {string} method
 * @param {string} path - e.g. 'auth/super-admin/login' or '/api/v1/auth/...'
 * @param {object} [body] - JSON body for POST/PUT/PATCH
 * @param {{ token?: string | null, skipAuth?: boolean }} [options] - skipAuth: true for login (no Bearer)
 * @returns {Promise<{ data: any }>} - resolves with response data; throws on error
 */
export async function request(method, path, body = null, options = {}) {
  const base = getBaseUrl().replace(/\/$/, '');
  const pathStr = path.startsWith('/') ? path : `${BASE}/${path}`;
  const url = pathStr.startsWith('http') ? pathStr : `${base}/${pathStr.startsWith('/') ? pathStr.slice(1) : pathStr}`;
  const token = options.skipAuth ? undefined : (options.token !== undefined ? options.token : getToken());

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const config = { method, headers };
  if (body != null && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
    config.body = JSON.stringify(body);
  }

  const res = await fetch(url, config);
  const json = await res.json().catch(() => ({}));

  if (!res.ok) {
    if (res.status === 401) onUnauthorized();
    const message = json?.message || json?.error || `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    err.response = json;
    throw err;
  }

  return { data: json?.data ?? json };
}

export const api = {
  get: (path, options) => request('GET', path, null, options),
  post: (path, body, options) => request('POST', path, body, options),
  put: (path, body, options) => request('PUT', path, body, options),
  delete: (path, options) => request('DELETE', path, null, options),
};

export { getBaseUrl };
