# 0001. The calendar's place lives in the address, read in the hook

Status: accepted

## Context

`docs/architectural-plan.md` puts navigation and filter state under the URL and
Next.js router, and says a page parses its search params once and passes typed
values down (Validation rule 8). The calendar's day and view
(`?view=month&date=2026-10-01`) follow that in spirit, but three choices differ
from the plan as written.

The calendar panel sits in the campus layout, and a layout receives no
`searchParams`. The panel and the calendar page both need the place, and a
change made with `window.history.replaceState` is not seen by the server, so it
can only be read on the client.

## Decisions

1. **The address is parsed in `useCalendarNavigation`, not at the page.** The
   hook calls `parseCalendarLocation` (a Zod schema) over `useSearchParams()`.
   It runs from both the page and the panel, so neither parses URL text itself
   and nothing below the hook does. Rule 8 points here for this exception.
2. **Changes use `replaceState`, so Back and Forward do not step through
   calendar moves.** A `router.replace` would ask the server for the page again
   on every arrow press. `replaceState` costs no request, and Back still leaves
   the page. From another page, choosing a day uses `router.push` to the
   calendar.
3. **The two filters (campus, busy) stay in memory.** They are a view over the
   events already fetched, not a place a link should open on. They live in
   `store/calendar-filters-store.ts`.

## Consequences

- A reload or a shared link opens the same day and view. A wrong value opens
  this week and is never an error.
- A day that is today is left out of the address, so a tab left open overnight
  keeps following the day it is.
- If the panel moves somewhere that receives `searchParams`, decision 1 can go
  back to the plan's rule: parse at the page and pass the place down.
