import { z } from "zod";

// Only the fields the person page reads are kept.
const runSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  startsAt: z.iso.datetime(),
  endsAt: z.iso.datetime(),
  presentSeconds: z.number().int().nonnegative(),
  status: z.enum(["present", "partial", "absent"]),
});

const personAttendanceSchema = z.object({
  classes: z.number().int().nonnegative(),
  present: z.number().int().nonnegative(),
  partial: z.number().int().nonnegative(),
  absent: z.number().int().nonnegative(),
  percentage: z.number().min(0).max(100),
  // Newest first.
  runs: z.array(runSchema),
});

export type PersonAttendance = z.infer<typeof personAttendanceSchema>;
export type AttendanceRun = PersonAttendance["runs"][number];

export function parsePersonAttendance(
  value: unknown,
): PersonAttendance | undefined {
  const parsed = personAttendanceSchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}
