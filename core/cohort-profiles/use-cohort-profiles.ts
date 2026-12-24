import { skipToken, useQuery } from "@tanstack/react-query";

import { browserApi } from "@/core/api/client/browser";
import { loadedReadOptions } from "@/shared/lib/loaded-read-options";

import { readCohortProfiles } from "./cohort-profiles-api.adapter";

export const COHORT_PROFILES_KEY = ["cohort-profiles"] as const;

// One cache entry per cohort for every reader. Each reader decides whether a
// cached list may be shown while it is refetched.
export function useCohortProfiles(cohortId: string | undefined) {
  return useQuery({
    queryKey: [...COHORT_PROFILES_KEY, cohortId],
    queryFn:
      cohortId === undefined
        ? skipToken
        : () => readCohortProfiles(browserApi, cohortId),
    ...loadedReadOptions(),
  });
}
