import type {
  AttendanceRun,
  PersonAttendance,
} from "../schemas/person-attendance.schema";
import type { PersonAttendanceRead } from "./person-attendance.adapter";

export interface AttendanceStat {
  label: string;
  value: string;
  unit: string;
  note: string;
}

const HISTORY_LENGTH = 10;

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

const UNREAD = "Couldn't load attendance";

// The attendance, time in class and missed-class figures.
export function attendanceStats(read: PersonAttendanceRead): {
  attendance: AttendanceStat;
  time: AttendanceStat;
  missed: AttendanceStat;
} {
  if (read.kind === "unavailable") {
    const unread = (label: string): AttendanceStat => ({
      label,
      value: "—",
      unit: "",
      note: UNREAD,
    });
    return {
      attendance: unread("Attendance"),
      time: unread("Avg time in class"),
      missed: unread("Classes missed"),
    };
  }

  const { attendance } = read;
  const none = attendance.classes === 0;
  const across = none
    ? "No classes tallied yet"
    : `Across ${attendance.classes}`;
  const word = attendance.classes === 1 ? "class" : "classes";
  const total = attendance.runs.reduce(
    (seconds, run) => seconds + run.presentSeconds,
    0,
  );

  return {
    attendance: {
      label: "Attendance",
      value: none ? "—" : `${attendance.percentage}%`,
      unit: "",
      note: none ? across : `${across} ${word}`,
    },
    time: {
      label: "Avg time in class",
      value: none ? "—" : String(minutes(total / attendance.runs.length)),
      unit: none ? "" : "min",
      note: none ? across : `${across} ${word}`,
    },
    missed: {
      label: "Classes missed",
      value: none ? "—" : String(attendance.absent),
      unit: none ? "" : `of ${attendance.classes}`,
      note: none ? across : `${attendance.partial} attended in part`,
    },
  };
}
