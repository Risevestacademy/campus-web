# Motion

The motion module owns the member's reduced-motion preference.

- `motion.ts` contains the stored-value parser and the pre-hydration
  initializer.
- `motion-store.ts` synchronizes the document, local storage, and browser tabs
  through `shared/lib/stored-preference.ts`.
- A member who chose to reduce motion has `data-motion="reduce"` on `<html>`.
  Without that choice, the operating-system setting applies.
- `globals.css` redefines Tailwind's `motion-reduce:` and `motion-safe:`
  variants so they honour the attribute as well as the media query.
- `MotionPreferenceConfig` sets Motion's `MotionConfig`, so Motion components
  and `useReducedMotionConfig` follow the same choice. Read reduced motion with
  `useReducedMotionConfig`, not `useReducedMotion`, which sees only the
  operating system.
- The campus map's camera and avatar movement read the choice through
  `features/campus-world/services/reduced-motion.ts`, which checks the
  attribute before the media query.
- `curves.ts` holds the house easing curves for Motion. `globals.css`
  defines the same curves as `--ease-out` and `--ease-in-out` (which replace
  Tailwind's own), next to the `--duration-*` tokens; `curves.test.ts` fails if
  they drift apart.
- CSS that cannot use the Tailwind variants pairs
  `@media (prefers-reduced-motion: reduce)` with a
  `:root[data-motion="reduce"]` rule.

The hook and `MotionPreferenceConfig` load only in client modules, so
`index.ts` does not export them.
