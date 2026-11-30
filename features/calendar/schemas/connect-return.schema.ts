import { parseCohortId } from "@/core/navigation";

// Holds only the id of the cohort a member connected from, so that coming back
// from Google lands there. campus-api sends everybody back to /campus.
export const CONNECT_RETURN_COOKIE = "campus_calendar_cohort";

export function parseConnectReturn(value: unknown): string | undefined {
  return parseCohortId(value);
}
