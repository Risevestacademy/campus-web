"use client";

import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";

export type CalendarFilters = Readonly<{ campus: boolean; busy: boolean }>;

// Which kinds of event the panel and the main area show. They are a viewing
// choice, not a place, so they are kept here and not in the address; nothing of
// it is saved. The day and the view are in the address (see
// `use-calendar-navigation`).
const calendarFiltersStore = createStore<CalendarFilters>(() => ({
  campus: true,
  busy: true,
}));

export function useCalendarFilters(): CalendarFilters {
  return useStore(calendarFiltersStore);
}

export function toggleCalendarFilter(name: keyof CalendarFilters): void {
  calendarFiltersStore.setState((state) => ({
    ...state,
    [name]: !state[name],
  }));
}

export function resetCalendarFilters(): void {
  calendarFiltersStore.setState(calendarFiltersStore.getInitialState(), true);
}
