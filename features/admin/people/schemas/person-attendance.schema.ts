import { z } from "zod";

import type {
  AttendanceRun,
  PersonAttendance,
} from "../types/person-attendance.types";

const runSchema = z.toZod<AttendanceRun>()(
  z.object({
    id: z.string().min(1),
    title: z.string(),
    startsAt: z.iso.datetime(),
    endsAt: z.iso.datetime(),
    presentSeconds: z.number().int().nonnegative(),
    status: z.enum(["present", "partial", "absent"]),
  }),
);

const personAttendanceSchema = z.toZod<PersonAttendance>()(
  z.object({
    classes: z.number().int().nonnegative(),
    present: z.number().int().nonnegative(),
    partial: z.number().int().nonnegative(),
    absent: z.number().int().nonnegative(),
    percentage: z.number().min(0).max(100),
    runs: z.array(runSchema),
  }),
);

export function parsePersonAttendance(
  value: unknown,
): PersonAttendance | undefined {
  const parsed = personAttendanceSchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}
