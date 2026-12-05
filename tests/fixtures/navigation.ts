import { useSyncExternalStore } from "react";
import { vi } from "vitest";

// A stand-in for `next/navigation` with an address that can be read and
// changed, so a test can see what a page wrote to the address and start from
// one. Use it as:
//
//   vi.mock("next/navigation", async () =>
//     (await import("@/tests/fixtures/navigation")).navigationModule);
const ORIGIN = "http://localhost";

let url = new URL("/", ORIGIN);
let params = new URLSearchParams();
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setAddress(href: string): void {
  url = new URL(href, ORIGIN);
  params = new URLSearchParams(url.search);
  for (const listener of listeners) listener();
}

export function address(): string {
  return `${url.pathname}${url.search}`;
}

export const router = {
  push: vi.fn((href: string) => setAddress(href)),
  replace: vi.fn((href: string) => setAddress(href)),
};

export const navigationModule = {
  usePathname: () =>
    useSyncExternalStore(
      subscribe,
      () => url.pathname,
      () => url.pathname,
    ),
  useSearchParams: () =>
    useSyncExternalStore(
      subscribe,
      () => params,
      () => params,
    ),
  useRouter: () => router,
};

// Start a test on an address, and let `history.replaceState` change it as it
// does in the app, where Next keeps the address it reads in step with it.
export function startAt(href: string): () => void {
  setAddress(href);
  router.push.mockClear();
  router.replace.mockClear();
  const replaceState = vi
    .spyOn(window.history, "replaceState")
    .mockImplementation((_state, _unused, next) => {
      if (next !== null && next !== undefined) setAddress(String(next));
    });
  return () => replaceState.mockRestore();
}
