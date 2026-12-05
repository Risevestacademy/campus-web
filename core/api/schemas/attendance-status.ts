import { z } from "zod";

import type { components } from "../client";

export const attendanceStatusSchema = z.toZod<
  components["schemas"]["AttendanceStatus"]
>()(z.enum(["present", "partial", "absent"]));
