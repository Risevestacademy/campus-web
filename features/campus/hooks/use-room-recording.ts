import { useSyncExternalStore } from "react";
import { useStore } from "zustand";

import { type Presence, presenceFor } from "@/core/presence";

import { useMediaSession } from "../services/media-session/media-session-provider";
import type { RecordingAction } from "../services/recording/recording-api.adapter";
import {
  getRecordingRequest,
  requestRoomRecording,
  subscribeToRecordingRequests,
} from "../store/recording-request-store";

type RoomRecordingControl = Readonly<{
  pending: RecordingAction | null;
  toggle: () => void;
}>;

// Rooms only: a recording of a proximity space would hold every conversation
// in it, including ones the presser could not hear.
function recordableSpaceOf({
  hearing,
  mayRecord,
  spaceId,
}: Presence): string | null {
  return mayRecord && hearing === "room" ? spaceId : null;
}

export function useRoomRecording(
  cohortId: string,
): Readonly<{ recording: boolean; control: RoomRecordingControl | null }> {
  const recording = useMediaSession((state) => state.roomRecording);
  const spaceId = useStore(presenceFor(cohortId), recordableSpaceOf);
  const pending = useSyncExternalStore(
    subscribeToRecordingRequests,
    () => getRecordingRequest(cohortId),
    () => getRecordingRequest(cohortId),
  );

  return {
    recording,
    control:
      spaceId === null
        ? null
        : {
            pending,
            toggle: () =>
              void requestRoomRecording(cohortId, {
                action: recording ? "stop" : "start",
                spaceId,
              }),
          },
  };
}
