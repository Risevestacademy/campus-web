import type { Route } from "next";

const CAMPUS_PRE_JOIN_COMPLETION_PARAMETER = "prejoin";
export const GO_TO_SPACE_PARAMETER = "goToSpace";
export const CALENDAR_OUTCOME_PARAMETER = "calendar";
const ROUTE_ORIGIN = "https://campus.invalid";

// Typed routes cannot check runtime-built hrefs, so each builder casts here
// and callers never need to.
export function campusHref(cohortId: string): Route {
  return `/campus/${encodeURIComponent(cohortId)}` as Route;
}

export function calendarHref(cohortId: string): Route {
  return `${campusHref(cohortId)}/calendar` as Route;
}

export function campusJoinHref(cohortId: string): Route {
  return `${campusHref(cohortId)}/join` as Route;
}

// The map, walking the member into a space once world is ready.
export function campusWalkHref(cohortId: string, spaceKey: string): Route {
  const query = new URLSearchParams({ [GO_TO_SPACE_PARAMETER]: spaceKey });
  return `${campusHref(cohortId)}?${query.toString()}` as Route;
}

// The calendar, saying how connecting Google went.
export function calendarOutcomeHref(cohortId: string, outcome: string): Route {
  const query = new URLSearchParams({ [CALENDAR_OUTCOME_PARAMETER]: outcome });
  return `${calendarHref(cohortId)}?${query.toString()}` as Route;
}

function removeLegacyCampusPreJoinCompletion(activeHref: string): string {
  const url = new URL(activeHref, ROUTE_ORIGIN);
  url.searchParams.delete(CAMPUS_PRE_JOIN_COMPLETION_PARAMETER);
  return `${url.pathname}${url.search}${url.hash}`;
}

export function campusPreJoinHref(cohortId: string, activeHref: string): Route {
  const searchParameters = new URLSearchParams({
    returnTo: removeLegacyCampusPreJoinCompletion(activeHref),
  });
  return `${campusJoinHref(cohortId)}?${searchParameters.toString()}` as Route;
}
