"use client";

import { useSyncExternalStore } from "react";

export type CalendarFilters = Readonly<{ campus: boolean; busy: boolean }>;

// Which kinds of event the panel and the main area show. They are a viewing
// choice, not a place, so they are kept here and not in the address; nothing of
// it is saved. The day and the view are in the address (see
// `use-calendar-navigation`).
const INITIAL: CalendarFilters = { campus: true, busy: true };

let state: CalendarFilters = INITIAL;
const listeners = new Set<() => void>();

function update(next: CalendarFilters): void {
  state = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useCalendarFilters(): CalendarFilters {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => INITIAL,
  );
}

export function toggleCalendarFilter(name: keyof CalendarFilters): void {
  update({ ...state, [name]: !state[name] });
}

export function resetCalendarFilters(): void {
  update(INITIAL);
}
