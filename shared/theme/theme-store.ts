import { createStoredPreference } from "@/shared/lib/stored-preference";

import {
  parseStoredTheme,
  resolveTheme,
  SERVER_THEME,
  SERVER_THEME_PREFERENCE,
  type Theme,
  THEME_CHANGE_EVENT,
  THEME_STORAGE_KEY,
  type ThemePreference,
} from "./theme";

const storedTheme = createStoredPreference({
  key: THEME_STORAGE_KEY,
  changeEvent: THEME_CHANGE_EVENT,
  parse: parseStoredTheme,
});

function darkSchemeQuery(): MediaQueryList | undefined {
  return typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : undefined;
}

function prefersDarkMode(): boolean {
  return darkSchemeQuery()?.matches ?? false;
}

function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
}

function supportsViewTransitions(): boolean {
  return typeof document.startViewTransition === "function";
}

export function getThemeSnapshot(): Theme {
  return (
    parseStoredTheme(document.documentElement.dataset.theme) ??
    resolveTheme(storedTheme.read(), prefersDarkMode())
  );
}

export function getServerThemeSnapshot(): Theme {
  return SERVER_THEME;
}

export function setTheme(theme: Theme): void {
  applyTheme(theme);
  storedTheme.write(theme);
}

export function getThemePreferenceSnapshot(): ThemePreference {
  return storedTheme.read() ?? "system";
}

export function getServerThemePreferenceSnapshot(): ThemePreference {
  return SERVER_THEME_PREFERENCE;
}

function applyThemePreference(preference: ThemePreference): void {
  if (preference !== "system") {
    setTheme(preference);
    return;
  }

  applyTheme(resolveTheme(undefined, prefersDarkMode()));
  storedTheme.write(undefined);
}

export function setThemePreference(preference: ThemePreference): void {
  if (!supportsViewTransitions()) {
    applyThemePreference(preference);
    return;
  }

  document.startViewTransition(() => applyThemePreference(preference));
}

export function toggleTheme(): void {
  const nextTheme = getThemeSnapshot() === "dark" ? "light" : "dark";

  if (!supportsViewTransitions()) {
    setTheme(nextTheme);
    return;
  }

  document.startViewTransition(() => setTheme(nextTheme));
}

export function subscribeToTheme(onStoreChange: () => void): () => void {
  // A member who follows the operating system sees its theme change live.
  function handleSystemThemeChange(): void {
    if (storedTheme.read()) return;

    applyTheme(resolveTheme(undefined, prefersDarkMode()));
    onStoreChange();
  }

  const systemTheme = darkSchemeQuery();
  const unsubscribe = storedTheme.subscribe(onStoreChange, (theme) =>
    applyTheme(resolveTheme(theme, prefersDarkMode())),
  );
  systemTheme?.addEventListener("change", handleSystemThemeChange);

  return () => {
    unsubscribe();
    systemTheme?.removeEventListener("change", handleSystemThemeChange);
  };
}
