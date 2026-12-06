import { apiFetch } from './client.js';

export async function listSavedTenders() {
  return apiFetch('/api/saved');
}

export async function saveTender(tenderId) {
  return apiFetch('/api/saved', {
    method: 'POST',
    body: JSON.stringify({ tenderId }),
  });
}

export async function unsaveTender(tenderId) {
  return apiFetch(`/api/saved/${encodeURIComponent(tenderId)}`, {
    method: 'DELETE',
  });
}
