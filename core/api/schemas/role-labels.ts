import type { components } from "../client";

type CohortRole = components["schemas"]["CohortRole"];

export const COHORT_ROLE_LABELS: Readonly<Record<CohortRole, string>> = {
  student: "Student",
  professor: "Professor",
  mentor: "Mentor",
  guest: "Guest",
};
