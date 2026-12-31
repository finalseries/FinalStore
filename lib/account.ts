"use client";

import { useSyncExternalStore } from "react";

import type { Lang } from "@/lib/catalog/types";
import { detectSystemDevice } from "@/lib/device";
import { labels } from "@/lib/labels";
import { isLang, savedLanguage, saveLanguage } from "@/lib/language";
import { site } from "@/lib/site";

// Optional sign-in with an account of the site in NEXT_PUBLIC_ACCOUNT_URL. Without that address nothing
// here sends a request. It is OAuth's way for apps without a server: a code that works once, plus PKCE
// (RFC 7636). The token can only read the name and picture and keep the language.

const KEY = "finalstore:account";
const WAITING = "finalstore:sign-in";

export interface Account {
  token: string;
  name: string;
  /** What the account is known to hold. A different language in this browser was picked here since. */
  language: Lang | null;
}

let cache: { raw: string | null; account: Account | null } = { raw: null, account: null };
const listeners = new Set<() => void>();

export function parseAccount(raw: string | null): Account | null {
  try {
    const value = JSON.parse(raw ?? "null") as Partial<Account> | null;
    if (typeof value?.token !== "string" || typeof value.name !== "string") return null;
    return { token: value.token, name: value.name, language: isLang(value.language) ? value.language : null };
  } catch {
    return null;
  }
}

function read(): Account | null {
  if (!site.accountUrl) return null;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    // Storage is blocked: nobody is signed in.
  }
  if (raw !== cache.raw) cache = { raw, account: parseAccount(raw) };
  return cache.account;
}

function write(account: Account | null) {
  if (account) window.localStorage.setItem(KEY, JSON.stringify(account));
  else window.localStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export const useAccount = () => useSyncExternalStore(subscribe, read, () => null);

function call(path: string, method: "GET" | "POST" | "PUT", token?: string, body?: unknown) {
  return fetch(`${site.accountUrl}/api/app-login/${path}`, {
    method,
    credentials: "omit",
    cache: "no-store",
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(body !== undefined && { "Content-Type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
}

const base64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const secret = () => base64url(crypto.getRandomValues(new Uint8Array(32)));

export async function challengeOf(verifier: string) {
  return base64url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
}

/** Leaves for the account site, which sends the visitor back to /account/. */
export async function signIn() {
  const device = detectSystemDevice();
  const state = secret();
  const verifier = secret();
  const query = new URLSearchParams({
    app: "finalstore",
    device: device ? labels.en.platform[device] : "Browser",
    state,
    challenge: await challengeOf(verifier),
  });
  window.sessionStorage.setItem(WAITING, JSON.stringify({ state, verifier }));
  window.location.assign(new URL(`${site.accountUrl}/app-login?${query}`));
}

export type SignInResult = "ok" | "denied" | "failed";

async function finish(query: URLSearchParams): Promise<SignInResult> {
  try {
    const waiting = JSON.parse(window.sessionStorage.getItem(WAITING) ?? "null") as {
      state: string;
      verifier: string;
    } | null;
    window.sessionStorage.removeItem(WAITING);
    // An answer this tab did not ask for could sign the visitor in to someone else's account.
    if (!waiting || waiting.state !== query.get("state")) return "failed";
    if (query.get("error") === "denied") return "denied";
    const response = await call("token", "POST", undefined, { code: query.get("code"), verifier: waiting.verifier });
    if (!response.ok) return "failed";
    const { token, account } = (await response.json()) as { token: string; account: { name: string } };
    write({ token, name: account.name, language: null });
    return "ok";
  } catch {
    return "failed";
  }
}

let finishing: Promise<SignInResult> | null = null;
/** Trades the code in the address for a token. The code works once, so asking twice gives the same answer. */
export const finishSignIn = (query: URLSearchParams) => (finishing ??= finish(query));

export async function signOut() {
  const account = read();
  write(null);
  // If this fails, the sign-in can still be ended in the account's own settings.
  if (account) await call("sign-out", "POST", account.token).catch(() => null);
}

/**
 * Brings this browser and the account to the same language. One picked here since last time goes to the
 * account. Otherwise the account's is saved here, and returned if it is new to this browser.
 */
export async function syncLanguage(): Promise<Lang | null> {
  const account = read();
  if (!account) return null;
  const here = savedLanguage();
  try {
    const picked = here !== null && here !== account.language;
    const response = picked
      ? await call("language", "PUT", account.token, { language: here })
      : await call("me", "GET", account.token);
    // Signed out, or in again, while waiting.
    if (read()?.token !== account.token) return null;
    if (response.status === 401) write(null);
    if (!response.ok) return null;
    if (picked) {
      write({ ...account, language: here });
      return null;
    }
    const { name, language } = (await response.json()) as { name: string; language?: unknown };
    const theirs = isLang(language) ? language : null;
    write({ ...account, name, language: theirs });
    // Picked while waiting: the next page load sends it.
    if (!theirs || theirs === here || savedLanguage() !== here) return null;
    saveLanguage(theirs);
    return theirs;
  } catch {
    // Offline or the account site is down: this browser's own choice keeps working.
    return null;
  }
}
