import type { components } from "@/core/api/client";
import type { Simplify } from "@/core/api/schemas";

type Schemas = components["schemas"];

// The fields the person page reads, bound to the generated types.
export type AttendanceRun = Simplify<
  Pick<
    Schemas["StudentClassAttendanceDto"],
    "id" | "title" | "startsAt" | "endsAt" | "presentSeconds" | "status"
  >
>;

export type PersonAttendance = Simplify<
  Pick<
    Schemas["StudentAttendanceDto"],
    "classes" | "present" | "partial" | "absent" | "percentage"
  > & {
    // Newest first.
    runs: AttendanceRun[];
  }
>;

export type PersonAttendanceRead =
  ({ kind: "loaded" } & PersonAttendance) | { kind: "unavailable" };
