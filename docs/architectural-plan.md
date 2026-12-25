# Frontend Architectural Plan

# Overview

The Campus frontend will use a feature-based architecture that organizes code around product domains rather than technical folders.

The goal is to create a frontend that is:

- Scalable across multiple teams.
- Easy to test and maintain.
- Strictly typed.
- Modular and reusable.
- Suitable for realtime multiplayer interactions.
- Enforced by automated code-quality tooling.

# Technology Stack

| Stack                                     | Responsibility                               |
| :---------------------------------------- | :------------------------------------------- |
| Next.js                                   | Application framework, routine and rendering |
| React                                     | UI library                                   |
| TypeScript                                | Type Safety                                  |
| TailwindCSS                               | Styling and Design system                    |
| Kaplay.js                                 | 2D campus/game runtime                       |
| Motion                                    | UI animations and transitions                |
| Zustand                                   | Shared client-side state                     |
| TanStack Query                            | Server-state fetching, mutations and caching |
| ESLint                                    | Code-quality enforcement                     |
| Prettier                                  | Code formatting                              |
| Husky                                     | Git hooks                                    |
| lint-staged                               | Validate stage files                         |
| Commitlint                                | Commit message Standards                     |
| Vitest, React Testing Library, Playwright | Testing code                                 |

# Architectural Model

root/  
├── app/  
├── config/  
├── core/  
├── design-system/  
├── features/  
├── shared/  
└── assets/

Each folder except `app/` has a README with its placement and dependency
rules; `app/`'s role is the next section.

## app/

Responsible for:

- Next.js routes.
- Layouts.
- Providers.
- Error boundaries.
- Application composition.

## config/

Architecture rules read by lint and tests (`architecture-boundaries.json`,
import restriction lists, `zod-restrictions.json`) and build-time environment
validation (`environment/`).

## core/

Contains infrastructure that supports multiple features.  
core/  
├── analytics/  
├── api/  
├── cohort-profiles/  
├── navigation/  
├── observability/  
├── presence/  
├── realtime/  
├── seo/  
├── session/  
└── uploads/

## design-system/

Storybook foundation documentation. It may import `shared` only.

## features/

Each feature owns its components, hooks, services, types and state.  
features/<feature>/  
├── components/  
├── hooks/  
├── schemas/  
├── services/  
├── store/  
├── testing/  
├── types/  
├── index.ts  
└── README.md

A feature that adds to the root proxy or document also has `proxy.ts` or
`document.ts`, which only those root files import.

## shared/

shared/  
├── lib/  
├── motion/  
├── styles/  
├── theme/  
└── ui/

## assets/

assets/  
├── landing-page/  
├── svgs/  
└── logo and icon SVGs

#

# Layer Responsibilities

## Components

Responsible for:

- Rendering UI.
- Handling user interaction.
- Calling feature hooks.
- Small local UI state.

Components should not directly:

- Fetch APIs.
- Open WebSocket connections.
- Handle complex business logic.

## Hooks

Hooks connect UI to application behaviour.

Examples:

useClassroom()  
useJoinClassroom()  
useNearbyStudents()  
useCampusPresence()  
useMediaPermissions()

Typical flow:

Component  
↓  
Hook  
↓  
Query / Store  
↓  
Service

## Services

Services communicate with external systems.

Example:

features/classroom/services/classroom.service.ts

Responsibilities:

- API calls.
- Request/response transformation.
- Domain-specific external communication.

Services should remain independent from React.

| export const AuthService \= { signUp: async (values: SignUpValues) \=\> { const response \= await api.post("/auth/signup", values); return response.data; }, signIn: async (values: SignInValues) \=\> {}};AuthService.signUp({ name: "John Doe", email: "john.doe@example.com", password: "password", confirmPassword: "password",}); |
| :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |

## Store

Feature stores contain a shared client state.

Example:

features/communication/store/

Use Zustand primarily for:

- Ephemeral realtime state.
- Shared UI state.
- Current interactions.
- Nearby users.
- Communication controls.

#

# State Ownership

Different systems should own different types of state.

| State                   | Owner               |
| :---------------------- | :------------------ |
| API/server data         | TanStack Query      |
| Local component state   | useState/useReducer |
| Shared client side      | Zustand             |
| Game-frame state        | Kaplay              |
| Navigation/filter state | URL/Next.js Router  |

Examples:

### TanStack Query

- Student profile.
- Classroom data.
- Notice Board posts.
- Resources.
- Campus configuration.

### Zustand

- Selected participant.
- Nearby user IDs.
- Open panels.
- Media controls.
- Campus session status.

### Kaplay

- Player position.
- Collision.
- Camera.
- Map objects.
- Sprite movement.

A major rule is:

> Do not duplicate the Kaplay frame state inside React or Zustand.

# React and Kaplay Boundary

React and Kaplay should have separate responsibilities.

### React

Controls:

- Panels.
- Dialogs.
- Chat UI.
- Video UI.
- Classroom interface.
- Resources.
- Settings.
- Notifications.

### Kaplay

Controls:

- Character movement.
- Collision.
- Camera.
- Map rendering.
- Sprites.
- Game objects.
- Frame-by-frame updates.

React should never control the game loop.

Bad:

game.onUpdate(() \=\> {  
setPlayerPosition(player.pos);  
});

This can trigger React renders every frame.

Instead:

Keyboard  
↓  
Kaplay movement  
↓  
Predicted step  
↓  
`move {direction, seq}`, paced to `welcome.stepMs`

# Campus Runtime Lifecycle

The lifecycle currently belongs to `features/campus-world`, its only consumer.
Do not create a `campus-session` feature merely to wrap one feature that it
cannot import under the feature dependency rules.

The current lifecycle is:

Idle  
↓  
Loading Map  
↓  
Ready or Failed

Media permission is completed on the Join Gate before Active Campus mounts.
Realtime connection, player spawn, replacement, refusal, and reconnection join
this lifecycle when those capabilities ship.

When proximity, communication, or another second consumer needs the same
status, lift the coordination into `core/` or a route-composed
`campus-session`. Keep one lifecycle status instead of unrelated booleans, and
keep frame-by-frame game state out of it.

#

# Realtime Architecture

Realtime communication belongs in `core/realtime/`. The browser opens one
WebSocket to the `world` service per cohort, directly rather than through the
Next proxy, authenticated by the `campus_session` cookie.

```text
core/realtime/
├── README.md                   regenerating, inbound-frame rules, tests
├── index.ts                    public entry: protocol types, parseServerMessage,
│                               parseSocketClose, classifyClose, reconnectDelay,
│                               createRealtimeClient
├── browser-lifecycle.ts        browserIsOnline, subscribeToBrowserWake (ports)
├── close-codes.ts              world's close codes and 1008 reasons, copied;
│                               the client's own closes
├── close-policy.ts             classifyClose, reconnectDelay
├── configuration.ts            world origin and socket URL from NEXT_PUBLIC_WORLD_URL
├── contract.typecheck.ts       outbound frames the protocol forbids fail tsc
├── generate-types.mjs          pnpm world:types: world /schema.json → types
├── generated/world-protocol.ts the protocol, generated, never edited
├── realtime-client.ts          createRealtimeClient: connect, retry, report
├── server-message.schema.ts    parseServerMessage, Zod bound to the types
├── socket-close.schema.ts      parseSocketClose: bounded close code + reason
└── world-connection.ts         one socket: frames, handshake, heartbeat, timers (internal)
```

The client's transport lifecycle depends on three outside facts, injected as
ports so tests and runtimes can differ: `createSocket`, `isOnline` (browser
connectivity), and `subscribeToWake` (`online`, focus, visibility, page
restore). The loop:

- **Reconnect** retries with equal-jitter backoff, capped at 10 consecutive
  attempts (`gave-up`), the count reset only after 60 s of stability.
- **Refresh-integrated reconnect** asks `core/session`'s refresh port first;
  `refreshed` retries, `expired` stops at sign-in, `failed` backs off by
  `retryAfterMs`. Recovery records whether the pending operation is a refresh
  or a socket connect, so a wake never bypasses refresh.
- **Offline** drops scheduled retries instead of burning the budget; a wake
  resumes the recorded operation for a waiting or gave-up session, never a
  terminal one. A connected wake probes liveness without opening a second
  socket or resetting the retry budget.
- **Liveness** pings each `heartbeatSeconds` and abandons a socket whose
  previous `pong` never came (client close 4003 `liveness_timeout`).
- **Replacement precedence**: a `replaced` frame stops the client
  immediately (`entered-elsewhere`); the later close frame is swallowed, so
  two tabs never replace each other forever.

```text
Feature
↓
Realtime Client
↓
WebSocket Provider
```

Every frame is one JSON object with a `type`. Use the protocol's own names,
never invented event names:

- server sends: `welcome`, `snapshot`, `joined`, `left`, `appearance`,
  `moved`, `moveResult`, `pong`, `error`, `replaced`, `statusChanged`,
  `spaceChanged`, `spaces`, `call`, `broadcast`, `nearby`, `lockChanged`,
  `lockableSpaces`, `entryRequested`, `entryRequestEnded`, `said`,
  `staffAction`, `walking`, `walkEnded`;
- client sends: `ping`, `move`, `goTo`, `goToSpace`, `goToTile`,
  `stopWalking` (world also accepts `setStatus`, `active`, `setLock`,
  `requestEntry`, `withdrawEntryRequest`, `answerEntryRequest`, `say`,
  `mute` and `removeFromSpace`, which no feature sends yet).

A new message arrives by regenerating the types. `ServerMessage` lists what the
client reads, by hand, and `contract.typecheck.ts` fails until it names every
message world publishes; a message no feature reads yet parses to its `type`
alone. Inbound frames are a trust boundary: each is parsed once with
`parseServerMessage` where it arrives (see Validation and Data Privacy).

What a client must do with each message (order, step correction, close codes,
reconnecting) is documented by the server repo's `docs/world-protocol.md`.

#

# Session Refresh Contract

The Campus Access Session refresh result is one discriminated union —
`refreshed` / `expired` / `failed {retryAfterMs?}` — owned by `core/session`.
Auth fills the shared port (`useRefreshSession`, composed by
`SessionRefreshProvider`); the realtime client consumes it for
`reconnect-after-refresh`. Features never import auth for this: the contract
is a `core/` boundary, and the boolean form is gone. URL-borne cohort IDs are
validated with `parseCohortId` (`core/navigation`) in every route segment that
reads them. Next renders layouts and pages in parallel, so no segment relies
on its parent layout to validate first; `requireCohortId` turns failure into
`notFound()`.

# Multiplayer Movement

Local movement predicts one tile per key step, paced to `welcome.stepMs`, and
sends `move {direction, seq}`. On `moveResult`, discard acknowledged pending
moves, apply the authoritative player state, and replay the remaining pending
moves.

Remote players are drawn from `moved`. When an update spans several tiles,
walk the gap one orthogonal tile at a time over `stepMs`; never interpolate a
diagonal shortcut.

No coordinates are sent. The world protocol owns step pacing and
reconciliation, so a throttled coordinate publisher would be a conflicting
protocol rather than an optimization.

#

# Presence and Proximity

## Presence

`core/presence/` holds who is in a cohort's campus, where world last placed
them, and which world map they are on, applied from realtime messages. It is
in `core/` because the campus map, the Presence Session that feeds it, and
the roster all read it, and features may not import each other.

- `map`: the authoritative world map — id, version, width, height — from
  `snapshot`. The map renderer loads art for exactly that map, so a
  published-map change on the server rectifies every client without a
  redeploy.
- `participants`: `Map<UserId, { userId, displayName, spriteKey, status,
spaceKey }>`.
- `positions`: `Map<UserId, { x, y, facing }>`, in tiles, clamped into the
  map's bounds.
- `spaceNames`: `Map<spaceKey, name>` from `snapshot`, replaced whole by
  `spaces`. `spaceNameOf` shows the key for a space World has not named.
- `nearby`: the user ids world says are close enough to hear you, from
  `nearby`, in the order they came near.
- `hearing`: `room` or `proximity` from World's `call` (never its token),
  `null` without a call you can hear, and `awaiting` between your own space
  crossing or a `snapshot` and World's next call, when nobody is met.
- `meetingRoster`: who you meet, in arrival order: room mates under room
  hearing, known `nearby` otherwise. Audio subscriptions, the meeting view
  and `encounter` all read it, so they cannot drift.
- `encounter`: how many times somebody joined `meetingRoster` after nobody
  was, so a view opened for one encounter does not reopen by itself for the
  next.

Two participant maps, so React subscribes to who is here without rendering
on every `moved`. Tile positions are world's answer, not frame state: KAPLAY
reads them each frame and keeps pixels and walking itself. A `snapshot`
replaces the map, both maps, `spaceNames` and `nearby`, so a reconnect never
shows anyone twice. Every recoverable close clears the remote participants,
`nearby` and `meetingRoster` (you, the map, the space names and `hearing`
stay), so a drop never leaves
frozen stand-ins. `presenceFor(cohortId)`
outlives the map's mount, so the map is populated again on the way back from
another page.

## Proximity

Responsible for determining which users or objects are within interaction range.

Player positions  
↓  
Proximity engine  
↓  
Nearby participants  
↓  
Communication

Proximity should not directly manage calls.

World decides who is near, not the client: in a proximity space it sends
`nearby` with the user ids within the space's subscribe radius, with
hysteresis, and an empty list on leaving the space. The client keeps that
list in `core/presence` (`nearby`, in arrival order) and computes no
distances. The only client-side distance is the voice fade across
`audibleRadius`, which belongs to the audio subscription.

Other features read `meetingRoster` from presence and respond to it. In a
room-hearing space World sends `nearby: []`, and the roster is everyone in
your space instead, heard at full volume.

# Audio and Video

Calls, meetings and proximity audio belong to the campus feature:

features/campus/services/  
├── media-session/  
├── call-media/  
├── livekit/  
└── microphone-level/

The media-session contract is the seam: components read it, and the
`call-media` and `livekit` adapters behind it do the LiveKit work. Runtime code
loads `livekit-client` with `import()` so it stays out of the first load; lint
allows type imports only (`config/livekit-imports.json`).

Architecture:

Communication Feature  
↓  
Media Adapter  
↓  
WebRTC / Media Provider

The application should initialize the camera and microphone when the student enters campus after permission is granted.

Enter Campus  
↓  
Request Camera/Microphone  
↓  
Initialize Media  
↓  
Connect Realtime  
↓  
Spawn Player

Media streams should not constantly restart when users enter or leave proximity.

Proximity should primarily determine:

- Who is audible?
- Who is visible?
- Which streams should be subscribed to.

# Feature Domains

Initial frontend domains should include:

| Domain          | Purpose                                                 |
| :-------------- | :------------------------------------------------------ |
| Authentication  | Login, logout and session handling                      |
| Campus Session  | Coordinates initialization and lifecycle                |
| Campus World    | Kaplay maps, scenes, collisions and interactive objects |
| Avatar          | Player appearance and customization                     |
| Presence        | Connected users and realtime presence                   |
| Proximity       | Spatial interaction logic                               |
| Commuication    | Audio, video and chat                                   |
| Classroom       | Classroom data and sessions                             |
| Desk            | Seat assignment, occupancy and student interactions     |
| Notice Wall     | Campus Announcements                                    |
| Resource Centre | Learning resources and files                            |
| Stage           | Events and campus-wide sessions                         |
| Games           | Social/game activities                                  |
| Profile         | Student profile and portfolio                           |

#

#

# API Architecture

Shared HTTP transport belongs in `core/api/client/`. It contains the generated
Campus API contract, one client factory, direct server composition, and the
policy-enforcing browser proxy.

Feature endpoints remain within their features.

Example:

features/classroom/services/classroom.service.ts

Application flows:

Server Component → Feature gateway → Direct server client → Campus API

Client island → Feature gateway → Browser client → Next proxy → Campus API

Realtime client → Authorized WebSocket/WebRTC provider

Do not add a Next-owned endpoint when the operation belongs to Campus API.
Dedicated Next Route Handlers require a concrete frontend-owned HTTP contract.

# Validation and Data Privacy

Every value that enters from outside the app is parsed with Zod where it
enters, before any code reads it. Trust boundaries: Campus API responses, world
socket frames, URL and search params, form data, browser storage, environment
variables, and content published to Sanity.

1. **Parse at the boundary.** Use `safeParse` where the value enters and decide
   the failure there: a fallback, an `unavailable` outcome, or a typed error.
   A schema that ends in `.catch(fallback)` cannot fail, so its helper may
   call `.parse` (`parsePageNumber`). The build environment uses `safeParse`
   and throws one error that lists every issue.
2. **Strip, then use `parsed.data`.** Schemas use `z.object`, which drops
   unknown keys. Never read the raw value after parsing, and never cast with
   `as T` instead of parsing. Lint bans the loosening APIs listed in
   `core/api/schemas/README.md`. The one cast is `readMapLayout`'s input in
   `features/campus-world/services/map/load-campus-map.ts`: the same object is
   parsed first, the package validates object layers itself, and the cast goes
   once `campus-world-map` exports a type its loader accepts.
3. **Keep only what is read.** A schema declares the fields the feature
   renders or computes with. Widening one is a privacy decision: update
   `tests/evals/privacy/data-privacy.eval.test.ts` in the same change.
4. **Bind schemas to the API contract.** Wrap each response schema in
   `z.toZod<Simplify<Pick<Dto, …>>>()` so an upstream change fails
   `pnpm typecheck`. Shared enums and pagination meta come from
   `core/api/schemas`.
5. **Send an allow-list.** Request bodies and analytics events name what they
   send (a `Pick` type, `changedFields`, a per-event schema). Never spread a
   received object into a request, and never build one with `.omit` (lint
   bans it), which sends any field added later.
6. **Refine last.** Keep an unrefined base schema and add `.refine` at the
   end; `.pick` and `parseForm` need the base shape.
7. **No input in errors.** Error messages and Zod issues name the field, never
   the value that failed. `reportInput` is banned.
8. **One parse per page for params.** A page parses its search params once,
   at the page or the one feature component it renders (`parsePageNumber`, a
   page query schema), and passes typed values down. Nothing below that
   parses URL text. The calendar's place is the one exception, read in
   `useCalendarNavigation` (see "Decisions" in `features/calendar/README.md`).
9. **Forms go through `parseForm`.** One schema returns typed data or field
   errors.
10. **Storage is untrusted.** Read JSON from `localStorage` with
    `parseJson(schema, text)` and fall back to defaults. Bound any stored value
    that schedules work: a stored session expiry is ignored when it is more
    than one access-token lifetime ahead. The pre-hydration inline scripts
    (theme, motion, sidebar) guard by hand, because they cannot import Zod.
11. **Pin hosts.** A URL taken from data (a published manifest, an asset link)
    must match the configured origin before anything fetches it.
    Configuration that is interpolated into a hostname is validated at build
    time.
12. **Every boundary has an eval.** Hostile input for each boundary lives in
    `pnpm eval privacy`, `pnpm eval storage`, `pnpm eval admin` and `pnpm eval campus-world`. A new
    boundary adds its cases there.

# Import Rules

Allowed:

app → features  
app → core  
app → shared

features → core  
features → shared

core → shared

design-system → shared

Not allowed:

features → features (route composition resolves cross-feature workflows)  
shared → features  
core → features  
features → app  
shared → app

`config/architecture-boundaries.json` (eslint-plugin-boundaries) and
`tests/architecture/*` enforce these rules.

Feature internals should also remain private.

Preferred:

import { ClassroomPanel } from "@/features/classroom";

Avoid:

import { ClassroomPanel }  
from "@/features/classroom/components/classroom-panel";

Each feature exposes its public API through index.ts

# Shared Components

Only generic components belong in:

shared/ui/

Examples:

button.tsx  
dialog.tsx  
input.tsx  
select.tsx  
tabs.tsx  
tooltip.tsx  
toast.tsx  
spinner.tsx  
avatar.tsx

Feature-specific components remain in their domains.

Examples:

classroom-card.tsx → classroom  
student-desk.tsx → desk  
notice-card.tsx → notice-board  
resource-viewer.tsx → resource-centre

**Rule**: If a component understands a Campus business concept, it belongs to a feature.

# Code Quality

ESLint should enforce:

- TypeScript best practices.
- React Hooks rules.
- Accessibility.
- Unused imports.
- Import ordering.
- Feature boundaries.
- Restricted deep imports.
- Limited console usage.
- No floating promises.
- Discouraged any.

Prettier handles formatting.

# Git Quality Workflow

Use Husky for Git hooks.

### Pre-commit

git commit  
↓  
Husky  
↓  
lint-staged  
↓  
ESLint \+ Prettier

### Commit message

Husky  
↓  
Commitlint

Use Conventional Commits.

Examples:

feat(classroom): add session joining

fix(media): restore microphone after reconnect

refactor(presence): normalize participant state

test(desk): add occupancy tests

chore(tooling): configure husky

Recommended types:

feat  
fix  
refactor  
perf  
test  
docs  
style  
build  
ci  
chore  
revert

# Pull Request Quality Gates

Every PR should pass:

ESLint  
↓  
Formatting  
↓  
TypeScript  
↓  
Unit Tests  
↓  
Production Build  
↓  
E2E (where applicable)

Recommended scripts:

{  
"scripts": {  
"lint": "...",  
"lint:fix": "...",  
"format": "...",  
"format:check": "...",  
"typecheck": "tsc \--noEmit",  
"test": "...",  
"test:e2e": "...",  
"build": "next build"  
}  
}

The main branch should be protected from direct pushes.

#

# Testing Strategy

### Unit, integration and eval lanes (Vitest)

A test file's suffix names its Vitest project, and it runs in that one only.

- **Unit** (`*.test.ts(x)`, `pnpm test`): tests sit next to their code and cover
  behaviour through public interfaces: stores, services, reducers, hooks and
  components (React Testing Library). No network stand-in.
- **Integration** (`*.integration.test.ts(x)`, `pnpm test:integration`): tests
  that answer backend calls with MSW, and every test of a page, layout or route
  under `app/`.
- **Eval** (`*.eval.test.ts(x)`, `pnpm eval`): `tests/evals/<domain>/` holds one
  folder per boundary (privacy, route protection, presence, realtime and so
  on), each runnable alone as `pnpm eval <domain>`.
- `tests/architecture/` lints fixture files to prove the import boundaries, and
  `test-lanes.test.ts` keeps MSW and `app/` tests out of the unit lane and every
  eval in a domain folder that `pnpm eval` can select alone.

### Storybook (Vitest, `storybook` project in Chromium)

Stories double as interaction and accessibility tests through `play`
functions. `pnpm eval component-stories` requires a story for every
`shared/ui` primitive.

### End-to-end (Playwright)

Playwright drives the built app in Chromium, Firefox and WebKit against a local
fake auth API, with Sanity and the world socket stubbed by route handlers.

### Gates

`pnpm check` (lint, typecheck, format, the three test lanes, Storybook tests and
build, app build) runs before merge; `pnpm check:all` adds the end-to-end suite.

# Performance Principles

Performance must be treated as an architectural requirement.

### Game

- Avoid React updates every frame.
- Keep game state inside Kaplay.
- Send moves, never positions, paced to `welcome.stepMs`.
- Walk remote movement one orthogonal tile at a time.
- Dynamically load Kaplay only on Campus routes.

### Media

Do not subscribe to every student's video.

For example:

100 students online

should not mean:

100 active video streams

Only participants within the relevant proximity or room should have active media subscriptions.

### Cleanup

When leaving Campus:

- Destroy game listeners.
- Disconnect realtime subscriptions.
- Remove timers.
- Dispose unused game resources.
- Release media resources where required.

# Core Architectural Rules

The frontend team should follow these rules consistently:

1. Organize business logic by **feature domain**.
2. Components should not make direct API calls.
3. TanStack Query owns the server state.
4. Zustand owns shared client state.
5. Kaplay owns high-frequency game state.
6. React must not control the game loop.
7. Realtime communication must go through a centralized realtime client.
8. Media providers must be accessed through an adapter.
9. Features expose public APIs through `index.ts`.
10. Cross-feature deep imports are prohibited.
11. Shared code must remain domain-independent.
12. All PRs must pass lint, format, typecheck, tests and build checks.
13. Husky and Commitlint enforce repository standards locally.
14. Realtime and API payloads must have typed contracts.
15. Performance, cleanup and reconnection must be designed from the beginning.
16. Untrusted input is parsed before use (see Validation and Data Privacy).

The final architecture can be summarized as:

Next.js App  
↓  
Feature Domains  
↓  
Hooks / Query / Stores / Services  
↓  
Core Infrastructure  
↓  
Backend / Realtime / Media / Kaplay

This architecture allows Campus by Rise to remain modular as the product grows while giving frontend engineers clear ownership boundaries for features, state, realtime behaviour and infrastructure.
