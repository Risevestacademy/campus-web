import { z } from "zod";

import type {
  AttendanceClass,
  AttendanceClassesBody,
  DashboardBody,
  DashboardFigures,
} from "../types/overview.types";

const dashboardSchema = z.toZod<DashboardBody>()(
  z.object({
    members: z.object({ total: z.number().int().nonnegative() }),
    pendingInvites: z.number().int().nonnegative(),
  }),
);

// `cancelledAt` is left out of the answer until a class is cancelled, so a
// missing one is a class that was held.
const attendanceClassesSchema = z.toZod<AttendanceClassesBody>()(
  z.object({
    items: z.array(
      z.object({
        expected: z.number().int().nonnegative(),
        percentage: z.number().min(0).max(100),
        cancelledAt: z.string().nullable().optional(),
        startsAt: z.iso.datetime({ offset: true }),
        endsAt: z.iso.datetime({ offset: true }),
      }),
    ),
  }),
);

// World's own answer, which the generated contract does not cover.
const onlineCountSchema = z.object({ online: z.number().int().nonnegative() });

export function parseDashboard(value: unknown): DashboardFigures | undefined {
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
