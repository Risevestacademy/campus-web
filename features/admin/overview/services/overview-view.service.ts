import { plural } from "../../invites/invite-format";
import type { OverviewStat } from "../overview-data";
import type {
  AttendanceClass,
  DashboardRead,
  WeekAttendance,
  WeekAttendanceRead,
} from "../types/overview.types";

function length(run: AttendanceClass): number {
  return Date.parse(run.endsAt) - Date.parse(run.startsAt);
}

// A class's percentage is time in the call as a share of the time its expected
// students could have had, so a longer class with more expected counts for
// more: each is weighed by the students expected times its length. campus-api
// rounds each percentage down before it reaches us and gives no seconds to do
// better, so a week reads a little low.
export function attendanceOf(
  classes: readonly AttendanceClass[],
): WeekAttendance {
  const held = classes.filter(
    (run) => !run.cancelledAt && run.expected > 0 && length(run) > 0,
  );
  const weight = (run: AttendanceClass) => run.expected * length(run);
  const total = held.reduce((sum, run) => sum + weight(run), 0);
  const weighted = held.reduce(
    (sum, run) => sum + run.percentage * weight(run),
    0,
  );

  return {
    classes: held.length,
    percentage: total === 0 ? undefined : Math.round(weighted / total),
  };
}

export function attendanceStat(attendance: WeekAttendanceRead): OverviewStat {
  const base = { id: "attendance", label: "Attendance" } as const;

  if (attendance.kind === "unavailable") {
    return { ...base, value: "—", caption: "Couldn't load this week" };
  }
  if (attendance.percentage === undefined) {
    return { ...base, value: "—", caption: "No classes finished this week" };
  }

  return {
    ...base,
    value: `${attendance.percentage}%`,
    caption: `avg this week · ${plural(attendance.classes, "class", "classes")}`,
  };
}

export function invitesStat(dashboard: DashboardRead): OverviewStat {
  const base = { id: "invites", label: "Pending invites" } as const;

  return dashboard.kind === "unavailable"
    ? { ...base, value: "—", caption: "Couldn't load invites" }
    : {
        ...base,
        value: String(dashboard.pendingInvites),
        caption: "waiting for an answer",
      };
}
