import { z } from "zod";

import type { components } from "@/core/api/client";
import type { Simplify } from "@/core/api/schemas";

type Schemas = components["schemas"];

// Only the fields the person page reads are kept, each bound to the generated
// type, so a change in the contract fails the build here.
type Run = Simplify<
  Pick<
    Schemas["StudentClassAttendanceDto"],
    "id" | "title" | "startsAt" | "endsAt" | "presentSeconds" | "status"
  >
>;

type PersonAttendance = Simplify<
  Pick<
    Schemas["StudentAttendanceDto"],
    "classes" | "present" | "partial" | "absent" | "percentage"
  > & { runs: Run[] }
>;

const runSchema = z.toZod<Run>()(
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
    // Newest first.
    runs: z.array(runSchema),
  }),
);

export type { PersonAttendance };
export type AttendanceRun = Run;

export function parsePersonAttendance(
  value: unknown,
): PersonAttendance | undefined {
  const parsed = personAttendanceSchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}
