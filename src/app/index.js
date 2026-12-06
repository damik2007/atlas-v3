// @app barrel: the store and the hooks other parts may use. Nothing else is public.
// ASSEMBLER FIX: alias useStore and useAppStore to useAtlasStore for C8 / Part 4 & 5 contract compatibility
export { useAtlasStore, useAtlasStore as useStore, useAtlasStore as useAppStore } from './store.js';
export {
  useTheme, useAuth, useCompany, useSaved, useCompare, useEasyWords, usePolicyPreview, useImpact, useToday,
} from './hooks.js';
