import { apiFetch } from './client.js';

const CLIENT_ID_KEY = 'atlas_feedback_client_id';

export function getOrCreateClientId() {
  try {
    let id = localStorage.getItem(CLIENT_ID_KEY);
    if (!id || id.length < 10) {
      id = 'client_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem(CLIENT_ID_KEY, id);
    }
    return id;
  } catch {
    return 'anon_' + Math.random().toString(36).slice(2);
  }
}

export async function submitFeedback({ q1, q2, q3, q4, q5, comment = '', role = 'student', website = '' }) {
  const clientId = getOrCreateClientId();
  return apiFetch('/api/feedback', {
    method: 'POST',
    body: JSON.stringify({
      clientId,
      q1: Number(q1),
      q2: Number(q2),
      q3: Number(q3),
      q4: Number(q4),
      q5: Number(q5),
      comment: String(comment || '').trim(),
      role: ['student', 'faculty', 'other'].includes(role) ? role : 'other',
      website: String(website || ''),
    }),
    skipAuth: true,
  });
}

export async function getFeedbackSummary() {
  return apiFetch('/api/feedback/summary', { skipAuth: true });
}
