import { migrateV1 } from "../domain/migrate";
import type { AppState } from "../domain/schema";
import { normalizeAppState, seedState } from "../domain/state";
import { loadLocale } from "../i18n/storage";

export interface StateRepository { load(): AppState | null; save(s: AppState): void }

const V2 = "pw-v2", V1 = "pw-v1";

/** localStorage repository. A Supabase/Postgres repository can implement the same interface later. */
export const localRepository: StateRepository = {
  load() {
    try {
      const v2 = localStorage.getItem(V2);
      if (v2) { const normalized = normalizeAppState(JSON.parse(v2)); if (normalized) return normalized; localStorage.setItem(V2 + "-corrupt", v2); }
      const v1 = localStorage.getItem(V1);
      if (v1) { const m = migrateV1(JSON.parse(v1)); if (m.ok) return m.state; }
    } catch { /* fall through to seed */ }
    return null;
  },
  save(s) { localStorage.setItem(V2, JSON.stringify(s)); },
};

let state: AppState | null = null;
let storageOk = true;
const subs = new Set<() => void>();
let repo: StateRepository = localRepository;

export const getState = () => state;
export const isStorageOk = () => storageOk;
export const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
const notify = () => subs.forEach((f) => f());
function persist() { try { repo.save(state!); storageOk = true; } catch { storageOk = false; } }

export function hydrate(r: StateRepository = localRepository) {
  if (state) return;
  repo = r;
  state = r.load() ?? seedState(Date.now(), loadLocale());
  persist();
  notify();
}
export function dispatch(fn: (s: AppState) => AppState) {
  if (!state) return;
  const next = fn(state);
  if (next !== state) { state = next; persist(); notify(); }
}
export function resetAll() { state = seedState(Date.now(), loadLocale()); persist(); notify(); }
export const newId = (p: string) => p + Math.random().toString(36).slice(2, 9);
