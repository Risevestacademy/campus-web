import type { ApiClient } from "@/core/api/client";

import {
  parsePersonAttendance,
  type PersonAttendance,
} from "../schemas/person-attendance.schema";

export type PersonAttendanceRead =
  { kind: "loaded"; attendance: PersonAttendance } | { kind: "unavailable" };

const UNAVAILABLE: PersonAttendanceRead = { kind: "unavailable" };

// One person's tallied classes in one cohort. Somebody with none, such as a
// professor, comes back as zeros and no runs.
export async function readPersonAttendance(
  api: ApiClient,
  cohortId: string,
  userId: string,
): Promise<PersonAttendanceRead> {
  try {
    const { data, response } = await api.GET(
      "/v1/cohorts/{cohortId}/attendance/students/{userId}",
      { params: { path: { cohortId, userId } } },
    );
    const attendance = response.ok ? parsePersonAttendance(data) : undefined;
    return attendance ? { kind: "loaded", attendance } : UNAVAILABLE;
  } catch {
    return UNAVAILABLE;
  }
}
