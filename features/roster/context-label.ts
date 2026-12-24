import { COHORT_ROLE_LABELS } from "@/core/api/schemas";

import type { CohortContext } from "./types";

// An administrator may hold no place in the cohort they open, so the session
// has no name or role to show for them.
export function contextLabelFor(cohort: CohortContext | undefined): string {
  if (!cohort) return "Administrator";
  return cohort.role
    ? `${cohort.name} · ${COHORT_ROLE_LABELS[cohort.role]}`
    : cohort.name;
}
