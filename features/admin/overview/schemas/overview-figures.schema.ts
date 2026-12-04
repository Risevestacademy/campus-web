import { z } from "zod";

import type { components } from "@/core/api/client";
import type { Simplify } from "@/core/api/schemas";

type Schemas = components["schemas"];

// Only the fields the overview reads are kept, each bound to the generated
// type, so a change in the contract fails the build here.
type Dashboard = Simplify<{
  members: Simplify<Pick<Schemas["MemberFiguresDto"], "total">>;
  pendingInvites: Schemas["DashboardFiguresDto"]["pendingInvites"];
}>;

type AttendanceClass = Simplify<
  Pick<Schemas["AttendanceClassDto"], "expected" | "percentage" | "cancelledAt">
>;

type AttendanceClasses = Simplify<{ items: AttendanceClass[] }>;

const dashboardSchema = z.toZod<Dashboard>()(
  z.object({
    members: z.object({ total: z.number().int().nonnegative() }),
    pendingInvites: z.number().int().nonnegative(),
  }),
);

// `cancelledAt` is left out of the answer until a class is cancelled, so a
// missing one is a class that was held.
const attendanceClassesSchema = z.toZod<AttendanceClasses>()(
  z.object({
    items: z.array(
      z.object({
        expected: z.number().int().nonnegative(),
        percentage: z.number().min(0).max(100),
        cancelledAt: z.string().nullable().optional(),
      }),
    ),
  }),
);

// World's own answer, which the generated contract does not cover.
const onlineCountSchema = z.object({ online: z.number().int().nonnegative() });

export type { AttendanceClass };

export function parseDashboard(
  value: unknown,
): { enrolled: number; pendingInvites: number } | undefined {
  const parsed = dashboardSchema.safeParse(value);
  return parsed.success
    ? {
        enrolled: parsed.data.members.total,
        pendingInvites: parsed.data.pendingInvites,
      }
    : undefined;
}

export function parseAttendanceClasses(
  value: unknown,
): AttendanceClass[] | undefined {
  const parsed = attendanceClassesSchema.safeParse(value);
  return parsed.success ? parsed.data.items : undefined;
}

export function parseOnlineCount(value: unknown): number | undefined {
  const parsed = onlineCountSchema.safeParse(value);
  return parsed.success ? parsed.data.online : undefined;
}
