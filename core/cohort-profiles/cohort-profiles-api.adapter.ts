import type { ApiClient } from "@/core/api/client";

import {
  type CohortProfile,
  parseCohortProfiles,
} from "./cohort-profiles.schema";

export type CohortProfilesRead =
  { kind: "loaded"; people: CohortProfile[] } | { kind: "unavailable" };

// Any failure, a 401 included, reads as unavailable. Each reader says what
// that means for it; neither signs the member out over a list.
export async function readCohortProfiles(
  api: ApiClient,
  cohortId: string,
): Promise<CohortProfilesRead> {
  try {
    const { data, response } = await api.GET("/v1/cohorts/{id}/profiles", {
      params: { path: { id: cohortId } },
    });
    const people = response.ok ? parseCohortProfiles(data) : undefined;
    return people ? { kind: "loaded", people } : { kind: "unavailable" };
  } catch {
    return { kind: "unavailable" };
  }
}
