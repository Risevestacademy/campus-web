import { z } from "zod";

import type { CohortProfilesRead } from "@/core/cohort-profiles";

const reportableIdSchema = z.uuid();

// A report sends the picked person's id as reportedUserId, a uuid. A list
// holding any other id is not trusted at all, as if it could not be read.
export function reportablePeople(
  read: CohortProfilesRead | undefined,
): CohortProfilesRead | undefined {
  if (read?.kind !== "loaded") return read;

  return read.people.every(({ id }) => reportableIdSchema.safeParse(id).success)
    ? read
    : { kind: "unavailable" };
}
