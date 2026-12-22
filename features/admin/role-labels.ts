import type { components } from "@/core/api/client";
import { COHORT_ROLE_LABELS } from "@/core/api/schemas";

type Schemas = components["schemas"];

export interface AdminRole {
  systemRole: Schemas["SystemRole"];
  role: Schemas["CohortRole"] | undefined;
}

// A system administrator reads as Admin whatever their cohort role.
export function roleLabelOf({ systemRole, role }: AdminRole): string {
  if (systemRole !== "user") return "Admin";
  return role ? COHORT_ROLE_LABELS[role] : "Member";
}
