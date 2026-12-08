import { act } from "@testing-library/react";

import type { MeetingMediaTransportCallbacks } from "../services/media-session/contracts";
import { createMediaSessionStore } from "../services/media-session/media-session-store";
import { noopMeetingMediaTransport } from "../services/media-session/meeting-media-transport";

export function recordedSession() {
  let session: MeetingMediaTransportCallbacks | undefined;
  const store = createMediaSessionStore({
    mediaDevices: null,
    transport: {
      ...noopMeetingMediaTransport,
      connect(callbacks) {
        session = callbacks;
        return () => undefined;
      },
    },
  });
  store.getState().connect();
  return {
    transportReports: (recording: boolean) =>
      act(() => session?.onRecordingChange(recording)),
    store,
  };
}
