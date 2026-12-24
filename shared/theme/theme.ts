import { z } from "zod";

export type Theme = "light" | "dark";
// What the member chose: a theme, or "system" to follow the operating system.
export type ThemePreference = Theme | "system";

export const THEME_STORAGE_KEY = "campus-theme";
export const THEME_CHANGE_EVENT = "campus-theme-change";
export const SERVER_THEME: Theme = "light";
export const SERVER_THEME_PREFERENCE: ThemePreference = "system";

const storedThemeSchema = z.enum(["light", "dark"]).optional().catch(undefined);

// Storage, another tab's storage event and the document's data-theme are all
// editable by anything on the page, so each is parsed, never trusted.
export function parseStoredTheme(value: unknown): Theme | undefined {
  return storedThemeSchema.parse(value);
}

export function resolveTheme(
  storedTheme: unknown,
  prefersDark: boolean,
): Theme {
  return parseStoredTheme(storedTheme) ?? (prefersDark ? "dark" : "light");
}

export const themeInitializerScript = String.raw`
(() => {
  let storedTheme = null;

  try {
    storedTheme = window.localStorage.getItem("${THEME_STORAGE_KEY}");
  } catch {
    // Continue with the system preference when storage is unavailable.
  }

  const prefersDark =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme =
    storedTheme === "light" || storedTheme === "dark"
      ? storedTheme
      : prefersDark
        ? "dark"
        : "light";

  document.documentElement.dataset.theme = theme;
})();
`.trim();
