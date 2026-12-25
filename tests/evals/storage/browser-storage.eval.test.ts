import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { sharedSessionExpiry } from "@/features/auth/services/browser-session";
import { parseStoredSidebarPreferences } from "@/features/campus/schemas/sidebar-preferences.schema";
import { loadMediaDevicePreferences } from "@/features/campus/services/media-session/media-device-preferences";
import { loadZoomLevel } from "@/features/campus-world/services/zoom-preference";
import {
  MOTION_STORAGE_KEY,
  motionInitializerScript,
  parseMotionPreference,
} from "@/shared/motion/motion";
import { subscribeToMotionPreference } from "@/shared/motion/motion-store";
import { parseStoredTheme, THEME_STORAGE_KEY } from "@/shared/theme/theme";
import { subscribeToTheme } from "@/shared/theme/theme-store";

// Anyone with the page open (an extension, a script, a stale build) can edit
// localStorage, so every value read back is treated as untrusted input.

const SHARED_EXPIRY_KEY = "campus.session-expires-at";
const PREFERENCES_KEY = "campus-media-device-preferences";
const ZOOM_KEY = "campus-world-zoom";
const MINUTE = 60_000;
const INVENTED_PLACEHOLDER_ID = /^(?:audioinput|videoinput|audiooutput)-\d+$/;

beforeEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.motion;
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Browser storage eval (threshold: every case holds)", () => {
  describe("a stored session expiry never postpones renewal", () => {
    it.each([
      String(Date.parse("2099-01-01T00:00:00.000Z")),
      String(Date.now() + 16 * MINUTE),
      "Infinity",
      "1e308",
      "-1",
      "0",
      "abc",
      "",
    ])("ignores %j", (value) => {
      localStorage.setItem(SHARED_EXPIRY_KEY, value);

      expect(sharedSessionExpiry.read()).toBeUndefined();
    });

    it("follows an expiry another tab's renewal could have written", () => {
      const expiresAt = Date.now() + 10 * MINUTE;
      localStorage.setItem(SHARED_EXPIRY_KEY, String(expiresAt));

      expect(sharedSessionExpiry.read()).toBe(expiresAt);
    });
  });

  describe("stored media preferences only ever select real device ids", () => {
    it.each([
      "not json",
      "null",
      "[]",
      '"camera-1"',
      '{"cameraDeviceId":{}}',
      '{"__proto__":{"cameraDeviceId":"injected"}}',
      '{"cameraDeviceId":"videoinput-1","speakerDeviceId":["default"]}',
    ])("reads %s as three plain device ids", (value) => {
      localStorage.setItem(PREFERENCES_KEY, value);

      const preferences = loadMediaDevicePreferences();

      expect(Object.keys(preferences).sort()).toEqual([
        "cameraDeviceId",
        "microphoneDeviceId",
        "speakerDeviceId",
      ]);
      for (const id of Object.values(preferences)) {
        expect(typeof id).toBe("string");
        expect(id).not.toMatch(INVENTED_PLACEHOLDER_ID);
        expect(id).not.toBe("injected");
      }
    });
  });

  describe("stored sidebar preferences only ever restore a known panel and mode", () => {
    const DEFAULTS = {
      activePanel: "map",
      sidebarMode: undefined,
      sidebarOpen: true,
    };

    it.each([
      "not json",
      "null",
      "[]",
      '"chat"',
      '{"activePanel":"admin-secrets","sidebarMode":"root"}',
      '{"sidebarOpen":"false"}',
      '{"__proto__":{"sidebarOpen":false}}',
    ])("reads %s as the defaults", (value) => {
      expect(parseStoredSidebarPreferences(value)).toEqual(DEFAULTS);
    });

    it("keeps each valid field when another one is corrupted", () => {
      expect(
        parseStoredSidebarPreferences(
          '{"activePanel":"tasks","sidebarMode":"admin","sidebarOpen":"yes"}',
        ),
      ).toEqual({
        activePanel: "tasks",
        sidebarMode: "admin",
        sidebarOpen: true,
      });
    });

    // The rail's Chat item was removed, so an old saved choice of it lands on
    // the default panel and keeps the other saved fields.
    it("reads a panel that no longer exists as the default panel", () => {
      expect(
        parseStoredSidebarPreferences(
          '{"activePanel":"chat","sidebarMode":"admin","sidebarOpen":false}',
        ),
      ).toEqual({
        activePanel: "map",
        sidebarMode: "admin",
        sidebarOpen: false,
      });
    });
  });

  // A fractional or huge scale would blur the pixel art or blank the map.
  describe("a stored zoom only ever restores a known level", () => {
    it.each([
      "not json",
      "null",
      "0",
      "4",
      "2.5",
      '"2"',
      '"Whole"',
      '"fit"',
      "[2]",
      '{"__proto__":2}',
      "1e308",
      "-1",
    ])("reads %s as 2x", (value) => {
      localStorage.setItem(ZOOM_KEY, value);

      expect(loadZoomLevel()).toBe(2);
    });

    it.each([
      ["3", 3],
      ['"whole"', "whole"],
    ])("restores %s, a level the viewer chose", (value, level) => {
      localStorage.setItem(ZOOM_KEY, value);

      expect(loadZoomLevel()).toBe(level);
    });
  });

  // Only the exact "reduce" turns animation down; anything else leaves the
  // operating-system setting in charge, as if nothing were stored.
  describe("a stored motion choice only ever restores Reduce motion or the device default", () => {
    const HOSTILE = [
      "not json",
      "",
      '"reduce"',
      "reduce ",
      " reduce",
      "REDUCE",
      "Reduce",
      "{}",
      '{"reduce":true}',
      '["reduce"]',
      "null",
      "true",
      "1",
      "__proto__",
      "reduce\u0000",
    ];

    it.each(HOSTILE)("parses %j as the device default", (value) => {
      expect(parseMotionPreference(value)).toBe("device");
    });

    it.each(HOSTILE)(
      "leaves data-motion unset before hydration for %j",
      (value) => {
        localStorage.setItem(MOTION_STORAGE_KEY, value);

        new Function(motionInitializerScript)();

        expect(document.documentElement).not.toHaveAttribute("data-motion");
      },
    );

    it.each(HOSTILE)(
      "clears Reduce motion when another tab writes %j",
      (value) => {
        document.documentElement.dataset.motion = "reduce";
        const unsubscribe = subscribeToMotionPreference(() => {});

        window.dispatchEvent(
          new StorageEvent("storage", {
            key: MOTION_STORAGE_KEY,
            newValue: value,
          }),
        );
        unsubscribe();

        expect(document.documentElement).not.toHaveAttribute("data-motion");
      },
    );

    it("restores reduce, the one value the member can choose", () => {
      localStorage.setItem(MOTION_STORAGE_KEY, "reduce");

      expect(parseMotionPreference("reduce")).toBe("reduce");
      new Function(motionInitializerScript)();
      expect(document.documentElement).toHaveAttribute("data-motion", "reduce");
    });

    it("follows the device when nothing is stored", () => {
      expect(parseMotionPreference(null)).toBe("device");
      new Function(motionInitializerScript)();
      expect(document.documentElement).not.toHaveAttribute("data-motion");
    });
  });

  // Only the exact "light" or "dark" is a choice; anything else follows the
  // device's colour scheme, as if nothing were stored.
  describe("a stored theme only ever restores light, dark or the device scheme", () => {
    const HOSTILE = [
      "not json",
      "",
      '"dark"',
      "dark ",
      " dark",
      "DARK",
      "Dark",
      "system",
      "{}",
      '{"theme":"dark"}',
      '["dark"]',
      "null",
      "true",
      "__proto__",
      "dark\u0000",
    ];

    it.each(HOSTILE)("parses %j as no choice", (value) => {
      expect(parseStoredTheme(value)).toBeUndefined();
    });

    it.each(HOSTILE)(
      "follows the device when another tab writes %j",
      (value) => {
        vi.stubGlobal(
          "matchMedia",
          vi.fn(() => ({
            matches: true,
            addEventListener: () => undefined,
            removeEventListener: () => undefined,
          })),
        );
        document.documentElement.dataset.theme = "light";
        const unsubscribe = subscribeToTheme(() => {});

        window.dispatchEvent(
          new StorageEvent("storage", {
            key: THEME_STORAGE_KEY,
            newValue: value,
          }),
        );
        unsubscribe();

        expect(document.documentElement).toHaveAttribute("data-theme", "dark");
      },
    );

    it.each(["light", "dark"])(
      "restores %s, a theme the member chose",
      (value) => {
        expect(parseStoredTheme(value)).toBe(value);
      },
    );
  });
});
