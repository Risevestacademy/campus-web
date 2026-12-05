import type { components } from "@/core/api/client";
import type { Simplify } from "@/core/api/schemas";

type Schemas = components["schemas"];

// The fields the overview reads, bound to the generated types.
export type DashboardBody = Simplify<{
  members: Simplify<Pick<Schemas["MemberFiguresDto"], "total">>;
  pendingInvites: Schemas["DashboardFiguresDto"]["pendingInvites"];
}>;

export type AttendanceClass = Simplify<
  Pick<
    Schemas["AttendanceClassDto"],
    "expected" | "percentage" | "cancelledAt" | "startsAt" | "endsAt"
  >
>;

export type AttendanceClassesBody = Simplify<{ items: AttendanceClass[] }>;

export interface DashboardFigures {
  // People with a live membership in the cohort.
  enrolled: number;
  // Invites sent to the cohort that nobody has answered yet.
  pendingInvites: number;
}

export interface WeekAttendance {
  classes: number;
  // Undefined when no class held this week has anyone expected at it.
  percentage: number | undefined;
}

export type DashboardRead =
  ({ kind: "loaded" } & DashboardFigures) | { kind: "unavailable" };

export type WeekAttendanceRead =
  ({ kind: "loaded" } & WeekAttendance) | { kind: "unavailable" };

// A refusal (signed out, not an admin) will not change on a retry; any other
// failure may.
export type OnlineCountRead =
  | { kind: "loaded"; online: number }
  | { kind: "unavailable"; refused: boolean };

// What the card shows while it reads and after.
export type OnlineNow =
  | { kind: "loading" }
  | { kind: "loaded"; online: number }
  | { kind: "unavailable" };
