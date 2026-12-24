import { plural } from "@/shared/lib/plural";

import type {
  AttendanceRun,
  PersonAttendance,
  PersonAttendanceRead,
} from "../types/person-attendance.types";

export interface AttendanceStat {
  label: string;
  value: string;
  unit: string;
  note: string;
}

const HISTORY_LENGTH = 10;
const LABELS = ["Attendance", "Avg time in class", "Classes missed"] as const;

function minutes(seconds: number): number {
  return Math.round(seconds / 60);
}

export function classMinutes(run: AttendanceRun): number {
  return minutes((Date.parse(run.endsAt) - Date.parse(run.startsAt)) / 1000);
}

export function minutesInClass(run: AttendanceRun): number {
  return minutes(run.presentSeconds);
}

export function recentRuns(attendance: PersonAttendance): AttendanceRun[] {
  return attendance.runs.slice(0, HISTORY_LENGTH);
}

const NO_VALUE = "—";

function dashes(note: string): AttendanceStat[] {
  return LABELS.map((label) => ({ label, value: NO_VALUE, unit: "", note }));
}

// The average divides by the listed runs, so without them it has no value.
// The other two cards come from the totals and stand without the list.
function averageTime(runs: AttendanceRun[], across: string): AttendanceStat {
  if (runs.length === 0) {
    return {
      label: LABELS[1],
      value: NO_VALUE,
      unit: "",
      note: "No classes listed",
    };
  }

  const seconds = runs.reduce((sum, run) => sum + run.presentSeconds, 0);
  return {
    label: LABELS[1],
    value: String(minutes(seconds / runs.length)),
    unit: "min",
    note: across,
  };
}

// The attendance, time in class and missed-class cards, in the order shown.
export function attendanceStats(read: PersonAttendanceRead): AttendanceStat[] {
  if (read.kind === "unavailable") return dashes("Couldn't load attendance");
  if (read.classes === 0) return dashes("No classes tallied yet");

  const across = `Across ${plural(read.classes, "class", "classes")}`;

  return [
    {
      label: LABELS[0],
      value: `${read.percentage}%`,
      unit: "",
      note: across,
    },
    averageTime(read.runs, across),
    {
      label: LABELS[2],
      value: String(read.absent),
      unit: `of ${read.classes}`,
      note: `${read.partial} attended in part`,
    },
  ];
}
