import { useSyncExternalStore } from "react";

/**
 * The signed-in user of this browser (contract v0.6.0): the session token from registerAccount / login
 * and the account e-mail, kept in localStorage so a reload stays signed in. Every API call sends the
 * token; a 401 UNAUTHORIZED (expired or revoked token) signs the user out.
 */
export interface Session { token: string; email: string | null }
export type SignOutReason = "expired" | null;

const KEY = "sts.session";
let reason: SignOutReason = null;
const listeners = new Set<() => void>();
let cached: { raw: string | null; value: Session | null } = { raw: null, value: null };

function read(): Session | null {
  let raw: string | null;
  try { raw = localStorage.getItem(KEY); } catch { return cached.value; } // storage blocked: this tab only
  if (raw === cached.raw) return cached.value;
  let value: Session | null = null;
  try {
    const v = raw ? (JSON.parse(raw) as Partial<Session>) : null;
    if (v && typeof v.token === "string" && v.token) value = { token: v.token, email: typeof v.email === "string" ? v.email : null };
  } catch { /* corrupt entry: signed out */ }
  cached = { raw, value };
  return value;
}

const emit = () => listeners.forEach((l) => l());

export const getSession = read;
export const getToken = () => read()?.token;
export const signOutReason = () => reason;

export function signIn(s: Session) {
  reason = null;
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage blocked: only this tab */ }
  cached = { raw: JSON.stringify(s), value: s };
  emit();
}

export function signOut(why: SignOutReason = null) {
  reason = why;
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  cached = { raw: null, value: null };
  emit();
}

function subscribe(l: () => void) {
  listeners.add(l);
  // signing in or out in another tab of the same browser
  const onStorage = (e: StorageEvent) => { if (e.key === KEY || e.key === null) l(); };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(l); window.removeEventListener("storage", onStorage); };
}

export const useSession = () => useSyncExternalStore(subscribe, read, read);
