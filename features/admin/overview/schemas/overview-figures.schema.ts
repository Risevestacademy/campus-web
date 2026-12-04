import { z } from "zod";

// Only the fields the overview reads are kept.
const dashboardSchema = z.object({
  members: z.object({ total: z.number().int().nonnegative() }),
  pendingInvites: z.number().int().nonnegative(),
});

const attendanceClassesSchema = z.object({
  items: z.array(
    z.object({
      expected: z.number().int().nonnegative(),
      percentage: z.number().min(0).max(100),
      cancelledAt: z.string().nullable(),
    }),
  ),
});

const onlineCountSchema = z.object({ online: z.number().int().nonnegative() });

export type AttendanceClass = z.infer<
  typeof attendanceClassesSchema
>["items"][number];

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
