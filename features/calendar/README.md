# Calendar

Owns a member's Google Calendar inside Campus: connecting and disconnecting
it, the Calendar panel in the sidebar, and the calendar page. Campus only
reads. It never creates, edits or cancels a Google event, and it sends no
reminders. Making a room link for an event belongs to campus-api's room-link
routes; the page that opens one (`/join/{code}`) belongs to `room-link`.

## Interface

`index.ts` is the only entry point.

| Export                       | Composed by                                                                                                         |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `CalendarPanel`              | the three `app/campus/[id]` layouts, through `CampusShell`, which passes it `administrator` and the member's `role` |
| `CalendarPage`               | `app/campus/[id]/(calendar)/calendar/page.tsx`                                                                      |
| `CalendarOutcomeNotice`      | `app/campus/page.tsx` and the calendar page                                                                         |
| `parseConnectOutcome`        | the same two pages, to read `?calendar=`                                                                            |
| `CALENDAR_OUTCOME_PARAMETER` | the same two pages                                                                                                  |
| `ConnectOutcome`             | the same two pages (type)                                                                                           |

### The page

The calendar sits in the campus shell like the administration pages do: its
panel in the sidebar and the calendar in the main area, with no map or meeting
behind it. The rail's Calendar item is a link to
`/campus/{cohortId}/calendar` (`calendarHref` in `core/navigation`), and the
page tells the shell it is the Calendar panel (`initialPanel`), so landing on
it shows the panel whatever the member had open.

### Connecting

Connecting leaves the app. The connect button is a plain link to
`/api/v1/calendar/connect`, which campus-api answers with a redirect to
Google. Google sends the member back to campus-api's callback, which needs the
session that started it, and campus-api finishes with a redirect to
`{APP_PUBLIC_URL}/campus?calendar=<outcome>`. The proxy only passes the
redirects and the session cookie through.

- **The session is renewed first.** The link renews it, then goes. If it
  could not renew, it goes anyway: the callback answers `unauthorized`, which
  the member is told. A new-tab click is left to the browser.
- **The cohort is remembered.** campus-api returns everybody to `/campus`, so
  pressing connect notes the cohort in a ten-minute cookie
  (`campus_calendar_cohort`, the id and nothing else).
- **`/campus?calendar=`** is read by `app/campus/page.tsx`. The member is sent
  on to the calendar page, with the outcome, of the cohort they connected from
  if they may still enter it, or else of their only cohort, through pre-join.
  With neither, a member of several or an administrator stays on the chooser
  and is told there. A value that is not one of campus-api's
  outcomes is ignored, so the address bar cannot put words on screen.
- **`CalendarOutcomeNotice`** shows the outcome once, then takes the
  parameter off the address.

### The calendar

The main area shows the days the member picked: Day, Week (Monday first) or
Month (six weeks), in their own time zone. Times are read as the zone Google
gave and drawn on the wall clock, so a day the clocks change keeps its hours.
An event across midnight is drawn on each day, cut at midnight, and an
all-day event is a pair of dates read as days, never as timestamps. Events
that overlap share the column.

- **One read per range.** `readCalendarEvents` asks campus-api for the range on
  screen (never more than the 62 days it reads), and TanStack Query keeps each
  range for a minute. The days before stay on screen while the next load.
- **The place is in the address.** The view and the day it is built around are
  `?view=month&date=2026-10-01` (`schemas/calendar-location.schema`), so a
  reload or a shared link opens the same place. The usual place, this week, has
  a bare address. Anything the address gets wrong, a view that is not one of the
  three or a day that is not a real one, reads as the usual place and never as
  an error. On the calendar page a change replaces the address in place
  (`window.history.replaceState`, which Next keeps `useSearchParams` in step
  with), so it costs no request and the back button leaves the page. From the
  panel on another page, pressing a day goes to the calendar on that day, and
  the arrows only turn the small calendar's own page. A reload still passes
  through pre-join, which carries the place in `returnTo`.
- **The two filters are in memory.** `store/calendar-filters-store`, a Zustand
  store, holds Campus events and Busy from Google. They are a way of looking,
  not a place, and the panel shows them on pages that have no calendar address
  to put them in. Nothing of them is saved. `hooks/use-calendar-model` joins
  both to the read, for the panel and the page.
- **LIVE and Join.** An event with a room is live from ten minutes before it
  starts until it ends, and shows LIVE in words (not colour alone) with a Join
  link. The clock is the shared `useNow`, every 30 seconds, and
  every rule takes `now`, so tests do not depend on the time.
- **Details** open in a popover: the room, the member's own answer, Copy room
  link, Go to room, and Open in Google Calendar. The time sits on its own line
  with the viewer's zone, "10:00 – 11:00 (GMT+1)", since an event made in
  another zone reads differently here.
- **Join and Go to room stay inside the session** (`RoomEntryLink`). A plain
  press tells campus-api the member is entering
  (`POST /v1/room-links/{code}/enter`), asks world to walk them to the space
  and shows the map, so nothing reloads and a call stays up. The link's address
  is still `/join/{code}`, which is what a new tab or a copied link opens. It
  is never prefetched, because opening that page enters the room.
- **States.** Not answering (dims what was shown, with Retry), connection ended
  (told once, then the connect card), more than 1,000 events, and nothing in
  the range.

### What is kept of an event

Only an event whose room belongs to the cohort being viewed keeps its words:
title, place, a Google link and the room's code and name. Every other event,
whether it has no room or a room in another cohort, is reduced to its times
and answer when the answer is parsed, and shows as Busy. The meeting link is
never kept. The Google link is kept only if it is `https` on `www.google.com` or
`calendar.google.com`, under `/calendar/`, with no user name in it, and is
opened with `rel="noopener noreferrer"`. A title or place of any length is
accepted, then cut to 300 characters once the event is known to carry a room,
so a long one never makes an event vanish. A single event campus cannot read
is skipped, not the whole answer.

### New room link

Staff make a link for an event here and paste it into an event in their own
Google Calendar. Campus never creates the event, and the dialog says so. The
"New room link" button is in the panel once the calendar is connected, and not
shown to students or guests.

- **Admins choose any space** from a select. `GET /v1/spaces` is admin-only;
  only spaces that are set up and are not the map's corridors are offered,
  because campus-api refuses the rest.
- **Professors and mentors make a link for the space they stand in.** campus-api
  gives them no list of spaces, and the web app learns a space's id only from
  World's `call` for it (`core/presence` keeps it as `spaceId`). So the button
  is disabled, with a line saying so, until that call has arrived, and in the
  corridors, which take no link.
  The space follows them as they walk.
- **A World with no media never sends a `call`**, so a professor or mentor
  there never learns their space's id and the button stays off, even inside a
  set-up space. This is a limit of where the id comes from, not a fault. A
  space id on the snapshot or on `spaceChanged` would remove it.
- **Admins may be offered a space campus-api then refuses.** It makes a link
  only for a space on the entry map, and `GET /v1/spaces` lists every live
  map's. With one published map this cannot happen. Once there are two, a space
  on the second is offered and refused with "That space can't take a link".
  campus-server#197 adds `GET /v1/spaces?linkable=true` for this; when it
  ships, `readLinkableSpaces` passes it and drops its own `kind` and
  `isMapDefault` checks.
- The link is for the whole cohort. Who is expected (a track or a pod) is not
  asked yet.
- After making one, the dialog shows the link with Copy and what to do next.
  The address is checked to be the join page of that very code before it is
  shown.

### Decisions

- **No sync time.** campus-api reads Google on each request and keeps no sync
  time, so the panel says "Connected to Google · loaded 14:20", the time this
  device last loaded.
- **A calendar that is switched off is told, not retried.** campus-api answers
  the events route with a 404 when `FF_GOOGLE_CALENDAR_ENABLED` is off, so the
  page and the panel say "Google Calendar isn't switched on yet.", the same words
  as the `not_available` outcome, and offer no Retry, which could not change it.
- **What is held is held for its range.** When Google stops answering, the
  last events that did arrive are dimmed only for the range they were read for.
  Another range shows the error and Retry, never the previous range's events.
- **A failed read is not kept.** The next look asks again, so a Google that
  was slow comes back without a reload.
- **Disconnecting asks once.** The plug button opens a short note on what it does,
  and its button is the confirmation.
- **The place is in the address, and the hook reads it.** `docs/architectural-plan.md`
  puts navigation state in the URL and has a page parse its params once
  (Validation rule 8). The calendar's day and view
  (`?view=month&date=2026-10-01`) differ from that in three ways, because the
  panel sits in the campus layout, which receives no `searchParams`, and a
  `replaceState` change can only be read on the client:
  - `useCalendarNavigation` parses the address, with the Zod schema in
    `parseCalendarLocation`. It runs from both the page and the panel, so
    neither parses URL text and nothing below the hook does.
  - A change on the calendar page uses `window.history.replaceState`, so Back
    and Forward do not step through calendar moves. A `router.replace` would
    ask the server for the page on every arrow press. From another page,
    choosing a day uses `router.push` to the calendar.
  - The two filters (campus, busy) stay in memory in
    `store/calendar-filters-store.ts`. They are a view over the events already
    fetched, not a place a link should open on.
- **What that means for a link.** A reload or a shared link opens the same day
  and view, and a wrong value opens this week, never an error. A day that is
  today is left out of the address, so a tab left open overnight keeps following
  the day it is. If the panel moves somewhere that receives `searchParams`, the
  hook can give way to the plan's rule: parse at the page and pass the place
  down.

## Modules

| Module        | Owns                                                               | Seam                |
| ------------- | ------------------------------------------------------------------ | ------------------- |
| `schemas/`    | the outcomes of connecting and the events, parsed from campus-api  | `@/core/api/client` |
| `services/`   | the events and disconnect calls, ranges, placement, labels, words  | `@/core/api/client` |
| `store/`      | the two filters, shared by panel and page                          | none                |
| `hooks/`      | the events query, the model, the clock, disconnecting, connecting  | `@/core/session`    |
| `components/` | the panel, the page, the grids, event blocks and details, the menu | none                |

## Contributing

Keep a field out of `calendar-events.schema.ts` until something renders or
computes with it, and update `tests/evals/data-privacy.eval.test.ts` when you
widen it. Add a field to a Busy event only if it is a time. The title, location, description and links of an event belong to the
member: never keep them for an event with no room, never log them, never send
them to analytics or storage.

A new outcome of connecting goes in `connect-outcome.schema.ts` and
`connect-outcome-notice.ts`; campus-api's list is `CALENDAR_CONNECT_OUTCOMES`.

## Tests

```bash
pnpm vitest run --project=unit features/calendar
```
