// Global ATLAS store (contract C8). zustand + persist to localStorage key "atlas:v1".
// Every storage access is wrapped in try/catch because storage can be empty or blocked.
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { demoCompanies } from '@data';
import { getStoredToken, clearStoredToken, apiFetch } from '../api/client.js';
import { saveTender, unsaveTender } from '../api/saved.js';
import { updateCompany } from '../api/companies.js';

const safeStorage = {
  getItem: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  setItem: (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage blocked: keep going in memory */ } },
  removeItem: (k) => { try { localStorage.removeItem(k); } catch { /* ignore */ } },
};

/** Fresh copy of a demo company preset. @param {string} [id] */
export function presetCompany(id = 'co-demo') {
  const c = demoCompanies.find((x) => x.id === id) || demoCompanies[0];
  return JSON.parse(JSON.stringify(c));
}

/** @type {import('zustand').UseBoundStore<import('zustand').StoreApi<any>>} */
export const useAtlasStore = create(
  persist(
    (set, get) => ({
      theme: 'system',
      user: null,
      company: presetCompany('co-demo'),
      saved: [],
      compare: [],
      checklists: {},
      easyWords: false,
      policyPreviewProposed: false,

      setTheme: (theme) => set({ theme }),
      signIn: (name, email, extra = {}) => {
        set({ user: { name, email, ...extra } });
        // Attempt background sync with server bootstrap if token present
        get().syncWithServer().catch(() => {});
      },
      signInDemo: () => set({ user: { name: 'Visitor', email: 'visitor@atlas.example', demo: true }, company: presetCompany('co-demo') }),
      signOut: () => {
        clearStoredToken();
        set({ user: null });
      },
      setCompany: (patch) => {
        const next = { ...get().company, ...patch };
        set({ company: next });
        // If logged in with API token, sync company changes to server
        const token = getStoredToken();
        if (token && next.id) {
          updateCompany(next.id, next).catch(() => {});
        }
      },
      resetCompany: (presetId = 'co-demo') => set({ company: presetCompany(presetId) }),
      toggleSaved: (id) => {
        const s = get().saved;
        const exists = s.includes(id);
        const next = exists ? s.filter((x) => x !== id) : [...s, id];
        set({ saved: next });
        // Sync with API if user is authenticated
        const token = getStoredToken();
        if (token) {
          if (exists) {
            unsaveTender(id).catch(() => {});
          } else {
            saveTender(id).catch(() => {});
          }
        }
      },
      toggleCompare: (id) => {
        const c = get().compare;
        if (c.includes(id)) set({ compare: c.filter((x) => x !== id) });
        else if (c.length < 3) set({ compare: [...c, id] });
      },
      toggleChecklist: (tenderId, docId) => {
        const all = get().checklists;
        const cur = all[tenderId] || {};
        set({ checklists: { ...all, [tenderId]: { ...cur, [docId]: !cur[docId] } } });
      },
      setEasyWords: (easyWords) => set({ easyWords }),
      setPolicyPreviewProposed: (policyPreviewProposed) => set({ policyPreviewProposed }),

      syncWithServer: async () => {
        const token = getStoredToken();
        if (!token) return;
        try {
          const res = await apiFetch('/api/bootstrap');
          if (res && res.user) {
            set((state) => ({
              user: { ...state.user, id: res.user.id, name: res.user.name, email: res.user.email, role: res.user.role },
              company: res.company || state.company,
              saved: Array.isArray(res.savedTenders) ? res.savedTenders.map((x) => (typeof x === 'string' ? x : x.tenderId || x.id)) : state.saved,
            }));
          }
        } catch {
          // Offline / network failure: keep existing local state
        }
      },
    }),
    { name: 'atlas:v1', storage: createJSONStorage(() => safeStorage) },
  ),
);
