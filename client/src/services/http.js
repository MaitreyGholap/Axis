// One place that talks to the Express API. Every service goes through here.
const BASE = `${import.meta.env.VITE_API_URL ?? ''}/api`;

export const TOKEN_KEY = 'axis_token';
export const USER_KEY = 'axis_user';

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export async function http(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem(TOKEN_KEY);
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = res.status === 204 ? null : await res.json().catch(() => null);

  if (res.status === 401 && path !== '/auth/login') {
    // Token missing or expired: drop the session and let AuthContext send the user to /login.
    clearSession();
    window.dispatchEvent(new Event('axis:logout'));
  }
  if (!res.ok) {
    const error = new Error(data?.message || `Request failed (${res.status})`);
    error.code = data?.error;
    error.status = res.status;
    throw error;
  }
  return data;
}

export const query = (params) => {
  const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null));
  const s = qs.toString();
  return s ? `?${s}` : '';
};
