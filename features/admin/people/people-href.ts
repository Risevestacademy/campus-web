import type { Route } from "next";

import { cohortAdministrationHref } from "../cohort-administration-href";
import type { PeopleQuery } from "./types/people.types";

export function peopleHref(
  cohortId: string,
  view: Partial<PeopleQuery> = {},
): Route {
  const search = new URLSearchParams();

  if (view.scope === "former") search.set("members", "former");
  if (view.chip && view.chip !== "all") search.set("role", view.chip);
  if (view.search) search.set("q", view.search);
  if (view.trackId) search.set("track", view.trackId);
  if (view.page && view.page > 1) search.set("page", String(view.page));

  return cohortAdministrationHref(cohortId, "people", search);
}

export function personHref(cohortId: string, userId: string): Route {
  return `${cohortAdministrationHref(cohortId, "people")}/${encodeURIComponent(userId)}` as Route;
}
