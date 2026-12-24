import type { ApiClient } from "@/core/api/client";

export type RecordingAction = "start" | "stop";

export type RecordingOutcome =
  | "accepted"
  | "signed-out"
  | "not-allowed"
  | "not-found"
  | "busy"
  | "unavailable";

const RECORDING_ROUTE = "/v1/cohorts/{cohortId}/spaces/{spaceId}/recording";

// The same status means different things for a start and a stop (a start's
// 409 is a call already recorded or none yet; a stop's, one still starting),
// so the outcome stays neutral and the caller words it per action.
const outcomesByStatus: Record<number, RecordingOutcome> = {
  401: "signed-out",
  403: "not-allowed",
  404: "not-found",
  409: "busy",
};

// LiveKit tells everyone in the room when a recording begins, so nothing in
// the answer is read. Nothing throws.
export async function requestRecording(
  api: ApiClient,
  {
    action,
    cohortId,
    spaceId,
  }: { action: RecordingAction; cohortId: string; spaceId: string },
): Promise<RecordingOutcome> {
  const init = { params: { path: { cohortId, spaceId } } };
  try {
    const { response } =
      action === "start"
        ? await api.POST(RECORDING_ROUTE, init)
        : await api.DELETE(RECORDING_ROUTE, init);
    if (response.ok) return "accepted";
    return outcomesByStatus[response.status] ?? "unavailable";
  } catch {
    return "unavailable";
  }
}
