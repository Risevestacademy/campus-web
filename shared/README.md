# Shared

Domain-independent code reused by at least two features belongs here.

Shared code must not understand Campus business concepts and must not import
from `core`, `features`, or `app`. Keep single-feature code colocated until reuse
is established.

Generated visual primitives belong in flat `shared/ui/*.tsx` files so shadcn
can add and update them without manual relocation. Colocate stories and tests
by basename. Application-owned composite components may use directories when
they contain multiple implementation files. Stories document only real
component states and variants.

Shared UI may consume approved semantic design tokens. It must not import from
`design-system`; that directory documents shared UI rather than owning it.

## Validation helpers

The rules behind these live in "Validation and Data Privacy" in
`docs/architectural-plan.md`. Use a helper before writing a new one.

| Helper                     | Use it for                                                                                                         |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `lib/parse-json.ts`        | `parseJson(schema, text)`: stored or received JSON, `undefined` when invalid                                       |
| `lib/search-params.ts`     | `SearchParams` (what Next hands a page), `firstSearchParameters`, `parsePageNumber`, parsed once at a page's entry |
| `lib/forms/`               | `parseForm(schema, form)`: typed data or field errors ([README](lib/forms/README.md))                              |
| `lib/without-undefined.ts` | create bodies: drop keys read as absent                                                                            |
| `lib/changed-fields.ts`    | update bodies: send only the fields that changed                                                                   |
| `lib/parse-origin.ts`      | `readRequiredOrigin` and `readOptionalOrigin`: an origin from an environment variable                              |
| `lib/stored-preference.ts` | `createStoredPreference`: one `localStorage` choice, kept in step across tabs                                      |

## Formatting helpers

How a value reads on screen, the same on every page.

| Helper               | Use it for                                                                                                 |
| -------------------- | ---------------------------------------------------------------------------------------------------------- |
| `lib/avatar.ts`      | `initialOf(name)` and `avatarToneOf(id)` for an avatar                                                     |
| `lib/date-format.ts` | `formatClockTime(at)`: hour and minute in the device's locale and zone                                     |
| `lib/plural.ts`      | `plural(count, one, other?)`: "1 invite", "3 invites", English rules                                       |
| `lib/person-name.ts` | `nameOf(displayName)` ("Campus member" when blank) and `firstNameOf(displayName)` (`undefined` when blank) |
