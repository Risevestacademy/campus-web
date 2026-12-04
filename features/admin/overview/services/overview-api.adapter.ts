import type { ApiClient } from "@/core/api/client";

import {
  type AttendanceClass,
  parseAttendanceClasses,
  parseDashboard,
} from "../schemas/overview-figures.schema";
import type { OverviewWeek } from "./overview-week";

export type WeekAttendance =
  | { kind: "loaded"; percentage: number | undefined; classes: number }
  | { kind: "unavailable" };

export interface DashboardFigures {
  // People with a live membership in the cohort.
  enrolled: number;
  // Invites sent to the cohort that nobody has answered yet.
  pendingInvites: number;
}

// The cohort's headline counts, or undefined when campus-api cannot say.
export async function readDashboard(
  api: ApiClient,
  cohortId: string,
): Promise<DashboardFigures | undefined> {
  try {
    const { data, response } = await api.GET("/v1/dashboard", {
      params: { query: { cohortId } },
    });
    return response.ok ? parseDashboard(data) : undefined;
  } catch {
    return undefined;
  }
}

// Each class's percentage is a share of the time its expected students could
// have been there, so a week's figure weighs each class by how many were.
export function attendanceOf(classes: readonly AttendanceClass[]) {
  const held = classes.filter(
    ({ cancelledAt, expected }) => cancelledAt === null && expected > 0,
  );
  const expected = held.reduce((total, run) => total + run.expected, 0);
  const weighted = held.reduce(
    (total, run) => total + run.percentage * run.expected,
    0,
  );

  return {
    classes: held.length,
    percentage: expected === 0 ? undefined : Math.round(weighted / expected),
  };
}

// The classes of the week that have been tallied, which is once they have
// ended. The first page is read: a cohort does not run past a hundred a week.
export async function readWeekAttendance(
  api: ApiClient,
  cohortId: string,
  week: Pick<OverviewWeek, "from" | "to">,
): Promise<WeekAttendance> {
  try {
    const { data, response } = await api.GET(
      "/v1/cohorts/{cohortId}/attendance/classes",
      {
        params: {
          path: { cohortId },
          query: {
            from: week.from.toISOString(),
            to: week.to.toISOString(),
            perPage: 100,
          },
        },
      },
    );
    const classes = response.ok ? parseAttendanceClasses(data) : undefined;
    return classes
      ? { kind: "loaded", ...attendanceOf(classes) }
      : { kind: "unavailable" };
  } catch {
    return { kind: "unavailable" };
  }
}
