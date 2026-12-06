import { apiFetch } from './client.js';

export async function listNotes(tenderId) {
  const query = tenderId ? `?tenderId=${encodeURIComponent(tenderId)}` : '';
  return apiFetch(`/api/notes${query}`);
}

export async function createNote({ tenderId, text }) {
  return apiFetch('/api/notes', {
    method: 'POST',
    body: JSON.stringify({ tenderId, text }),
  });
}

export async function updateNote(id, text) {
  return apiFetch(`/api/notes/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ text }),
  });
}

export async function deleteNote(id) {
  return apiFetch(`/api/notes/${id}`, {
    method: 'DELETE',
  });
}
