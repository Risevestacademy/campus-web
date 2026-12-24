# Theme

The theme module owns the light/dark preference contract.

- `theme.ts` contains the stored-value parser (`parseStoredTheme`), the pure
  resolver and the pre-hydration initializer.
- `theme-store.ts` synchronizes the document, local storage, and browser tabs
  through `shared/lib/stored-preference.ts`.
- The active theme is represented by `data-theme` on `<html>`.
- When no preference is stored, the operating-system preference is used, and
  follows it live. `setThemePreference("system")` forgets a stored theme.
- Supported browsers crossfade theme changes through the View Transition API.
- Browsers without View Transition support switch themes immediately.

UI components consume this contract through the public theme store. The module
does not contain application or Campus domain behavior.
