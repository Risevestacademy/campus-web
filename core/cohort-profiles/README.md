# Cohort profiles

The people in a cohort, by id and display name, read from
`GET /v1/cohorts/{id}/profiles`. Two features list them: the roster (its
Offline group) and feedback (the report's person picker). Features may not
import each other, so the one read lives here and both share its cache.

## Interface

```ts
import {
  COHORT_PROFILES_KEY,
  type CohortProfile,
  type CohortProfilesRead,
  parseCohortProfiles,
  useCohortProfiles,
} from "@/core/cohort-profiles";

const query = useCohortProfiles(cohortId); // undefined cohort: nothing is read
```

- `CohortProfilesRead` is `{ kind: "loaded"; people }` or
  `{ kind: "unavailable" }`. Any failure, a 401 included, is unavailable: a
  list never signs the member out.
- A loaded list is fresh for five minutes; an unavailable one is not kept, so
  the next mount asks again. No retry.
- One query key per cohort (`[...COHORT_PROFILES_KEY, cohortId]`).
  Invalidate `COHORT_PROFILES_KEY` when a list is known to be out of date.

## Readers decide what a stale list means

- **Roster** shows nothing while the list is refetched or after a failed
  refetch: whoever left meanwhile would still read as Offline.
- **Feedback** shows the cached list while it refetches: the picker only
  needs a name to choose, and sending re-checks the person. A report sends
  the id as a uuid, so feedback treats a list holding any other id as
  unavailable (`reportablePeople`). The roster accepts any non-empty id.

## Privacy

Each profile also carries a sprite. The schema keeps only `id` and
`displayName`; `tests/evals/privacy/data-privacy.eval.test.ts` pins that allow-list.
