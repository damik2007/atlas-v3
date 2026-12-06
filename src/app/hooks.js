// Hooks from the contract (C8). Each hook selects primitives separately so components re-render only when needed.
import { useEffect, useMemo, useState } from 'react';
import { tenders, clauses, policyEvents, getToday } from '@data';
import { analyzePolicyImpact } from '@engine';
import { useAtlasStore } from './store.js';

const EMPTY_IMPACT = { byTender: {}, byCountry: {}, staleClauses: [], summary: { affectedTenders: 0, worse: 0, better: 0, newlyBlocked: [] } };

/** Local midnight, stable for the life of the page. */
export function useToday() {
  return useMemo(() => getToday(), []);
}

/** @returns {{theme:'system'|'light'|'dark', resolved:'light'|'dark', setTheme:(t:string)=>void}} */
export function useTheme() {
  const theme = useAtlasStore((s) => s.theme);
  const setTheme = useAtlasStore((s) => s.setTheme);
  const [systemDark, setSystemDark] = useState(() => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)').matches : false));
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const on = (e) => setSystemDark(e.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  const resolved = theme === 'system' ? (systemDark ? 'dark' : 'light') : theme;
  return { theme, resolved, setTheme };
}

export function useAuth() {
  const user = useAtlasStore((s) => s.user);
  const signIn = useAtlasStore((s) => s.signIn);
  const signInDemo = useAtlasStore((s) => s.signInDemo);
  const signOut = useAtlasStore((s) => s.signOut);
  return { user, signIn, signInDemo, signOut };
}

export function useCompany() {
  const company = useAtlasStore((s) => s.company);
  const setCompany = useAtlasStore((s) => s.setCompany);
  const resetCompany = useAtlasStore((s) => s.resetCompany);
  return { company, setCompany, resetCompany };
}

export function useSaved() {
  const saved = useAtlasStore((s) => s.saved);
  const toggleSaved = useAtlasStore((s) => s.toggleSaved);
  return { saved, toggleSaved, isSaved: (id) => saved.includes(id) };
}

export function useCompare() {
  const compare = useAtlasStore((s) => s.compare);
  const toggleCompare = useAtlasStore((s) => s.toggleCompare);
  return { compare, toggleCompare, isComparing: (id) => compare.includes(id), isFull: compare.length >= 3 };
}

export function useEasyWords() {
  const easyWords = useAtlasStore((s) => s.easyWords);
  const setEasyWords = useAtlasStore((s) => s.setEasyWords);
  return { easyWords, setEasyWords };
}

export function usePolicyPreview() {
  const policyPreviewProposed = useAtlasStore((s) => s.policyPreviewProposed);
  const setPolicyPreviewProposed = useAtlasStore((s) => s.setPolicyPreviewProposed);
  return { policyPreviewProposed, setPolicyPreviewProposed };
}

/** The ONE place policy impact is computed. Memoised on company + preview flag. */
export function useImpact() {
  const company = useAtlasStore((s) => s.company);
  const preview = useAtlasStore((s) => s.policyPreviewProposed);
  const today = useToday();
  return useMemo(() => {
    try {
      const events = preview ? policyEvents : policyEvents.filter((e) => e.status !== 'proposed');
      return analyzePolicyImpact({ tenders, company, policyEvents: events, clauses, today });
    } catch (err) {
      console.error('Impact could not be calculated', err);
      return EMPTY_IMPACT;
    }
  }, [company, preview, today]);
}
