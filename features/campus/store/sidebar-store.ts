"use client";

import { parseStoredSidebarPreferences } from "../schemas/sidebar-preferences.schema";
import {
  DEFAULT_ACTIVE_PANEL,
  DEFAULT_SIDEBAR_OPEN,
  SIDEBAR_CHANGE_EVENT,
  SIDEBAR_STORAGE_KEY,
  type SidebarMode,
  type SidebarPanelId,
} from "./sidebar-preferences";

let sidebarModeRevision = 0;

function readStoredPreferences() {
  try {
    return parseStoredSidebarPreferences(
      window.localStorage.getItem(SIDEBAR_STORAGE_KEY),
    );
  } catch {
    return parseStoredSidebarPreferences(null);
  }
}

// globals.css reads this attribute to keep a closed sidebar shut at first paint
// and after, so it must follow every change, this tab's or another's.
function syncSidebarAttribute(sidebarOpen: boolean): void {
  document.documentElement.dataset.sidebarOpen = String(sidebarOpen);
}

function writeStoredPreferences(
  preferences: ReturnType<typeof readStoredPreferences>,
): void {
  syncSidebarAttribute(preferences.sidebarOpen);

  try {
    window.localStorage.setItem(
      SIDEBAR_STORAGE_KEY,
      JSON.stringify(preferences),
    );
  } catch {}

  window.dispatchEvent(new Event(SIDEBAR_CHANGE_EVENT));
}

export function getActivePanelSnapshot(): SidebarPanelId {
  return readStoredPreferences().activePanel;
}

export function getServerActivePanelSnapshot(): SidebarPanelId {
  return DEFAULT_ACTIVE_PANEL;
}

export function getSidebarModeSnapshot(): SidebarMode | undefined {
  return readStoredPreferences().sidebarMode;
}

export function getServerSidebarModeSnapshot(): undefined {
  return undefined;
}

export function getSidebarModeRevisionSnapshot(): number {
  return sidebarModeRevision;
}

export function getServerSidebarModeRevisionSnapshot(): number {
  return 0;
}

export function getSidebarOpenSnapshot(): boolean {
  return readStoredPreferences().sidebarOpen;
}

export function getServerSidebarOpenSnapshot(): boolean {
  return DEFAULT_SIDEBAR_OPEN;
}

export function setActivePanel(activePanel: SidebarPanelId): void {
  sidebarModeRevision += 1;
  writeStoredPreferences({
    ...readStoredPreferences(),
    activePanel,
    sidebarMode: "campus",
    sidebarOpen: true,
  });
}

export function setSidebarMode(sidebarMode: SidebarMode): void {
  sidebarModeRevision += 1;
  writeStoredPreferences({
    ...readStoredPreferences(),
    sidebarMode,
    sidebarOpen: true,
  });
}

export function setSidebarOpen(sidebarOpen: boolean): void {
  writeStoredPreferences({ ...readStoredPreferences(), sidebarOpen });
}

export function subscribeToSidebar(onStoreChange: () => void): () => void {
  function handleStorage(event: StorageEvent): void {
    if (event.key !== null && event.key !== SIDEBAR_STORAGE_KEY) return;

    syncSidebarAttribute(readStoredPreferences().sidebarOpen);
    onStoreChange();
  }

  window.addEventListener(SIDEBAR_CHANGE_EVENT, onStoreChange);
  window.addEventListener("storage", handleStorage);

  return () => {
    window.removeEventListener(SIDEBAR_CHANGE_EVENT, onStoreChange);
    window.removeEventListener("storage", handleStorage);
  };
}
