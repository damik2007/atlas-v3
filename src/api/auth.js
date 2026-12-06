import { apiFetch, setStoredToken, clearStoredToken } from './client.js';

export async function login({ email, password, remember = true }) {
  const res = await apiFetch('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
    skipAuth: true,
  });
  if (res.ok && res.data?.token) {
    setStoredToken(res.data.token, remember);
  }
  return res;
}

export async function register({ email, name, password, remember = true }) {
  const res = await apiFetch('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, name, password }),
    skipAuth: true,
  });
  if (res.ok && res.data?.token) {
    setStoredToken(res.data.token, remember);
  }
  return res;
}

export async function getProfile() {
  return apiFetch('/api/auth/me');
}

export async function fetchBootstrap() {
  return apiFetch('/api/bootstrap');
}

export async function changePassword({ currentPassword, newPassword }) {
  return apiFetch('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export async function logout() {
  try {
    await apiFetch('/api/auth/logout', { method: 'POST' });
  } finally {
    clearStoredToken();
  }
}
