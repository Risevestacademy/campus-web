import { z } from "zod";

import { attendanceStatusSchema } from "@/core/api/schemas";

import type {
  AttendanceRun,
  PersonAttendance,
} from "../types/person-attendance.types";

const runSchema = z.toZod<AttendanceRun>()(
  z.object({
    id: z.string().min(1),
    title: z.string(),
    startsAt: z.iso.datetime({ offset: true }),
    endsAt: z.iso.datetime({ offset: true }),
    presentSeconds: z.number().int().nonnegative(),
    status: attendanceStatusSchema,
  }),
);

const personAttendanceSchema = z.toZod<PersonAttendance>()(
  z.object({
    classes: z.number().int().nonnegative(),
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
