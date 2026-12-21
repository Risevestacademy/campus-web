import type { Route } from "next";

import { campusHref } from "@/core/navigation";

export type CohortAdministrationPage =
  "overview" | "people" | "invites" | "tracks" | "maps" | "feedback";

export function cohortAdministrationHref(
  cohortId: string,
  page: CohortAdministrationPage,
  search?: URLSearchParams,
): Route {
  const path = `${campusHref(cohortId)}/${page}`;
  const query = search?.toString();
  return (query ? `${path}?${query}` : path) as Route;
}
