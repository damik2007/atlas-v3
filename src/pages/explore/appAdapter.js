// appAdapter: one place where Part 4 reads the `@app` hooks. The contract names the hooks but not their return shapes,
// so each adapter accepts the likely shapes (array, Set, { ids | saved | list, toggle, has }, a bare value) and falls back
// to the store's actions when the store is exported from the barrel. Imports: @app, @data.
import { useMemo } from 'react';
import * as App from '@app';
import { getToday } from '@data';

const storeHook = () => App.useStore || App.useAtlasStore || App.useAppStore || null;
const useNoStore = () => null;

const EMPTY_IMPACT = { byTender: {}, byCountry: {}, staleClauses: [], summary: { affectedTenders: 0, worse: 0, better: 0, newlyBlocked: [] } };

function listShape(r, actionName) {
  const ids = Array.isArray(r) ? r : r instanceof Set ? [...r] : (r && (r.ids || r.saved || r.compare || r.list)) || [];
  const toggle = (r && (r.toggle || r[actionName])) || ((id) => { const s = storeHook(); if (s) s.getState()[actionName](id); });
  return { ids, toggle, has: (id) => ids.includes(id) };
}

/** @returns {{ids:string[], toggle:(id:string)=>void, has:(id:string)=>boolean}} saved tender ids */
export function useSavedIds() { return listShape(App.useSaved(), 'toggleSaved'); }

/** @returns {{ids:string[], toggle:(id:string)=>void, has:(id:string)=>boolean, full:boolean}} compare tray (max 3) */
export function useCompareIds() {
  const l = listShape(App.useCompare(), 'toggleCompare');
  return { ...l, full: l.ids.length >= 3 };
}

/** @returns {{on:boolean, set:(v:boolean)=>void}} "include proposed changes" preview switch */
export function usePolicyPreviewState() {
  const r = App.usePolicyPreview();
  const on = typeof r === 'boolean' ? r : !!(r && (r.on ?? r.value ?? r.enabled ?? r.policyPreviewProposed));
  const set = (r && (r.set || r.setValue)) || ((v) => { const s = storeHook(); if (s) s.getState().setPolicyPreviewProposed(v); });
  return { on, set };
}

/** @returns {object} the company profile */
export function useCompanyProfile() {
  const r = App.useCompany();
  return r && r.company && !r.turnoverUSD ? r.company : r;
}

/** @returns {Date} today at local midnight */
export function useTodayDate() {
  const t = App.useToday();
  return useMemo(() => (t instanceof Date ? t : t && t.today instanceof Date ? t.today : getToday()), [t]);
}

/** @returns {boolean} easy-words switch */
export function useEasy() {
  const r = App.useEasyWords();
  return typeof r === 'boolean' ? r : !!(r && (r.on ?? r.easyWords ?? r.value));
}

/** @returns {typeof EMPTY_IMPACT} the shared policy impact result (computed once by Part 3) */
export function useImpactData() {
  return App.useImpact() || EMPTY_IMPACT;
}

/**
 * Document checklist for one tender, persisted through the store's `checklists` and `toggleChecklist`.
 * @param {string} tenderId @returns {{done:Record<string,boolean>, toggle:(docId:string)=>void}}
 */
export function useChecklist(tenderId) {
  const useS = storeHook() || useNoStore;
  const done = useS((s) => (s && s.checklists ? s.checklists[tenderId] : null)) || {};
  const toggle = (docId) => { const s = storeHook(); if (s) s.getState().toggleChecklist(tenderId, docId); };
  return { done, toggle };
}
