import type { components } from "@/core/api/client";
import { COHORT_ROLE_LABELS } from "@/core/api/schemas";

type Schemas = components["schemas"];

export interface AdminRole {
  systemRole: Schemas["SystemRole"];
  role: Schemas["CohortRole"] | undefined;
}

// Typed by role, so a new role fails typecheck until it has its plural.
export const COHORT_ROLE_PLURALS: Readonly<
  Record<Schemas["CohortRole"], string>
> = {
  student: "Students",
  professor: "Professors",
  mentor: "Mentors",
  guest: "Guests",
};

// A system administrator reads as Admin whatever their cohort role.
export function roleLabelOf({ systemRole, role }: AdminRole): string {
  if (systemRole !== "user") return "Admin";
  return role ? COHORT_ROLE_LABELS[role] : "Member";
}
