# Roster

Owns the participant directory in the Campus Shell's Overview (map) panel:
search, status filters, online and offline groups, and quick-transport
destinations. A participant is a Cohort member as the roster lists them. Online
rows come from `@/core/presence`, offline rows from the cohort directory
(`@/core/cohort-profiles`, shared with feedback), and
the sidebar's label from the member's place in the session.

## Interface

```tsx
import { CampusOverviewPanel } from "@/features/roster";

<CampusShell OverviewPanel={CampusOverviewPanel} cohort={…} cohortId={id} … />;
```

`CampusOverviewPanel` receives the sidebar's `collapseButton`, the `cohortId`
and the member's `cohort` (`{ name, role? }`, from the session). The route
passes the panel in because Campus may not import Roster.

It also takes an optional `ProfileCard` (`ProfileCardComponent` in `types.ts`).
With one, each row's avatar and name open that card in a popover beside the
row, handing it the person's `userId`, the `cohortId`, the row's name, initial
and tone, their `presence` (badge color and status line, `Offline` for an
offline row) and, for someone else who is online, Wave, Message and Go to.
Go to walks there as the row's own button does and closes the card. The route
passes `MemberProfileCard` from Profile through
`app/campus/[id]/campus-overview-panel.tsx`.

### What the rows show

- **Online** is connected to the world right now. The member's own row comes
  first with the detail `You`; the others keep the order the store has.
- **Status** is what world reports: Available (green dot), Busy (red) or Away
  (solid orange, as on the dock). A timed one adds what is left, as in
  `Busy · 4 min`; your own row reads `You · Busy · 4 min`. Someone available
  in any space but `_default` still counts as Available, and their detail
  line says In a room. Room names are not shown yet.
- **Offline** is the cohort directory minus everyone online. The group is
  hidden until a current snapshot has arrived (not after the socket closes,
  until the next one) and whenever the directory is loading, being fetched
  again or unreadable, so it never shows a count it could not check. Offline
  rows have a grey dot, no detail line and no actions.
- **Avatars** show one letter and a color from `shared/lib/avatar.ts`, which
  every avatar in the app uses: `initialOf(name)` and `avatarToneOf(id)`, one
  of four tones picked from the person's ID, since the backend sends none. A
  caller may set a tone instead. They leave out the success, error and
  warning colors the status dots use.
- **Names** are the display name, or `Campus member` when it is null or blank.
  A user ID is never shown as a name.
- The roster shows no role for anyone else, no Do Not Disturb state and no
  coordinates: the profiles list carries no role, world has no Do Not Disturb,
  and a tile means nothing to a member.
- Busy appears only for people whose client sends `setStatus`; the web client
  does not yet. Wave and Message do nothing yet.
- Go to asks world to walk the member to somebody (`useGoToParticipant`) and
  brings them to the map from any other page. While the socket is down it says
  so and goes nowhere. The member's own row offers no actions.
- Quick transport offers Townhall, Library, Notice room and Admin room, each
  once world names its space, and walks the member in with `goToSpace`
  (`useGoToSpace`). It also offers Courtyard and Private room area. Those are
  not spaces, only the corridors and grounds around drawn ones, so they walk to
  a fixed open tile with `goToTile` (`useGoToTile`), and only on the "campus"
  map those tiles were read from. All of it goes through Go to's `useWalkTo`:
  the map first from any other page, and a notice while the socket is down.

## Modules

| Module                                           | Owns                                               | Seam                                       |
| ------------------------------------------------ | -------------------------------------------------- | ------------------------------------------ |
| `campus-overview.tsx`, `participant-row.tsx`     | prop-driven view, search, grouped lists, rows      | participant and transport intent callbacks |
| `campus-overview-panel.tsx`                      | binds the view to the presence store and directory | `presenceFor(cohortId)`, directory hook    |
| `presence-participants.ts`                       | pure adapter from presence and directory to rows   | none                                       |
| `context-label.ts`                               | `{cohort name} · {role}` from the session          | none                                       |
| `hooks/use-cohort-directory.ts`                  | the directory, never stale while refetched         | `@/core/cohort-profiles`                   |
| `participant-filters.ts`, `types.ts`             | status filter ids and matching                     | none                                       |
| `quick-transport.ts`, `quick-transport-list.tsx` | destination data and list                          | none                                       |
| `testing/world-messages.ts`                      | world messages for tests                           | none                                       |

## Contributing

### The search shortcut

Ctrl F focuses the search. The listener is on the window in the capture phase,
so the browser's find never sees it, and it steps aside when the search is
behind a modal or faded out with the sidebar.

### Adding a status filter

1. Add the status to `ParticipantStatus` in `types.ts`.
2. Add its entry to `participantFilters` in `participant-filters.ts`.
3. Give it a badge color in `participant-row.tsx`.

### Adding a destination

Add a space (by its key on the map) to `SPACES`, or an open tile to `AREAS`,
in `quick-transport.ts`. Read a tile from the published map with
`readMapLayout` and `blocked`; a tile walled in, like the fountain's centre,
ends the walk with `no_way`.

### Rules

- Import only `@/core/presence`, `@/core/api`, `@/core/realtime`,
  `@/core/navigation`, `@/core/cohort-profiles` and `shared`; no other
  feature.
- Read the directory through `useCohortDirectory`. `core/cohort-profiles`
  parses it where it arrives and keeps only `id` and `displayName`.
- Subscribe with `useStore`; select `participants`, `selfId` and the `synced`
  flag separately and build the rows inside `useMemo`.
- Comment only a non-obvious why.

## Tests

```bash
pnpm vitest run --project=unit --project=integration features/roster
pnpm eval:presence
```
