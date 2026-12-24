import type { Route } from "next";

import { cohortAdministrationHref } from "../cohort-administration-href";
import type { InvitesQuery } from "./types/invite.types";

export function invitesHref(
  cohortId: string,
  view: Partial<InvitesQuery> = {},
): Route {
  const search = new URLSearchParams();

  if (view.tab && view.tab !== "pending") search.set("status", view.tab);
  if (view.page && view.page > 1) search.set("page", String(view.page));

  return cohortAdministrationHref(cohortId, "invites", search);
}
