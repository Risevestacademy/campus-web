import type { ApiClient } from "@/core/api/client";

import {
  parseAttendanceClasses,
  parseDashboard,
} from "../schemas/overview-figures.schema";
import type {
  AttendanceClass,
  DashboardRead,
  WeekAttendance,
  WeekAttendanceRead,
} from "../types/overview.types";
import type { OverviewWeek } from "./overview-week";

const UNAVAILABLE = { kind: "unavailable" } as const;

// The cohort's headline counts.
export async function readDashboard(
  api: ApiClient,
  cohortId: string,
): Promise<DashboardRead> {
  try {
    const { data, response } = await api.GET("/v1/dashboard", {
      params: { query: { cohortId } },
    });
    const figures = response.ok ? parseDashboard(data) : undefined;
    return figures ? { kind: "loaded", ...figures } : UNAVAILABLE;
  } catch {
    return UNAVAILABLE;
  }
}

// Each class's percentage is a share of the time its expected students could
// have been there, so a week's figure weighs each class by how many were.
export function attendanceOf(
  classes: readonly AttendanceClass[],
): WeekAttendance {
  const held = classes.filter(
    ({ cancelledAt, expected }) => !cancelledAt && expected > 0,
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
): Promise<WeekAttendanceRead> {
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
    return classes ? { kind: "loaded", ...attendanceOf(classes) } : UNAVAILABLE;
  } catch {
    return UNAVAILABLE;
  }
}
