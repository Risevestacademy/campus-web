import { beforeEach, describe, expect, it, vi } from "vitest";

import { chatPanelStore, closeChat, openChat } from "./chat-panel-store";
import { SIDEBAR_STORAGE_KEY } from "./sidebar-preferences";
import {
  getActivePanelSnapshot,
  getSidebarModeSnapshot,
  getSidebarOpenSnapshot,
  setActivePanel,
  setSidebarMode,
  setSidebarOpen,
  subscribeToSidebar,
} from "./sidebar-store";

beforeEach(() => {
  closeChat();
  window.localStorage.clear();
  Reflect.deleteProperty(document.documentElement.dataset, "sidebarOpen");
});

describe("sidebar store", () => {
  it("defaults to the map panel open", () => {
    expect(getActivePanelSnapshot()).toBe("map");
    expect(getSidebarModeSnapshot()).toBeUndefined();
    expect(getSidebarOpenSnapshot()).toBe(true);
  });

  it("persists administration mode and returns to Campus for a panel", () => {
    setSidebarMode("admin");

    expect(getSidebarModeSnapshot()).toBe("admin");
    expect(getSidebarOpenSnapshot()).toBe(true);

    setActivePanel("tasks");

    expect(getSidebarModeSnapshot()).toBe("campus");
    expect(getActivePanelSnapshot()).toBe("tasks");
  });

  it("persists the active panel and reopens the sidebar", () => {
    setSidebarOpen(false);

    setActivePanel("tasks");

    expect(getActivePanelSnapshot()).toBe("tasks");
    expect(getSidebarOpenSnapshot()).toBe(true);
    expect(
      JSON.parse(window.localStorage.getItem(SIDEBAR_STORAGE_KEY) ?? "{}"),
    ).toMatchObject({ activePanel: "tasks", sidebarOpen: true });
  });

  it("ignores a corrupted value stored for another key", () => {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, "not json");

    expect(getActivePanelSnapshot()).toBe("map");
    expect(getSidebarOpenSnapshot()).toBe(true);
  });

  it("synchronizes preference changes received from another browser tab", () => {
    const onStoreChange = vi.fn();
    const unsubscribe = subscribeToSidebar(onStoreChange);

    window.dispatchEvent(
      new StorageEvent("storage", {
        key: SIDEBAR_STORAGE_KEY,
        newValue: JSON.stringify({ activePanel: "tasks", sidebarOpen: true }),
      }),
    );

    expect(onStoreChange).toHaveBeenCalledOnce();

    unsubscribe();

    window.dispatchEvent(
      new StorageEvent("storage", {
        key: SIDEBAR_STORAGE_KEY,
        newValue: JSON.stringify({
          activePanel: "calendar",
          sidebarOpen: true,
        }),
      }),
    );

    expect(onStoreChange).toHaveBeenCalledOnce();
  });
});

describe("the first-paint attribute", () => {
  it.each([true, false])(
    "follows another tab setting the sidebar open to %s",
    (sidebarOpen) => {
      const unsubscribe = subscribeToSidebar(vi.fn());
      document.documentElement.dataset.sidebarOpen = String(!sidebarOpen);
      window.localStorage.setItem(
        SIDEBAR_STORAGE_KEY,
        JSON.stringify({ activePanel: "map", sidebarOpen }),
      );

      window.dispatchEvent(
        new StorageEvent("storage", { key: SIDEBAR_STORAGE_KEY }),
      );

      expect(document.documentElement.dataset.sidebarOpen).toBe(
        String(sidebarOpen),
      );
      unsubscribe();
    },
  );
});

describe("sidebar and chat panel", () => {
  it("leaves the saved sidebar choice alone while chat opens and closes", () => {
    setSidebarOpen(true);
    const saved = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);

    openChat();
    closeChat();

    expect(window.localStorage.getItem(SIDEBAR_STORAGE_KEY)).toBe(saved);
    expect(getSidebarOpenSnapshot()).toBe(true);
  });

  it("keeps chat open when the sidebar is collapsed", () => {
    openChat();

    setSidebarOpen(false);

    expect(chatPanelStore.getState().open).toBe(true);
  });
});
