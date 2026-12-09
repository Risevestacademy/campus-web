import { act, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Toaster } from "@/shared/ui/toast";

import { useRecordingFeedback } from "../hooks/use-recording-feedback";
import type { MeetingMediaTransportCallbacks } from "../services/media-session/contracts";
import { MediaSessionProvider } from "../services/media-session/media-session-provider";
import { createMediaSessionStore } from "../services/media-session/media-session-store";
import { noopMeetingMediaTransport } from "../services/media-session/meeting-media-transport";
import { RecordingStatus } from "./recording-status";

function recordedSession() {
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

describe("RecordingStatus", () => {
  it("says the space is being recorded only while LiveKit reports it", () => {
    const { transportReports, store } = recordedSession();
    render(
      <MediaSessionProvider store={store}>
        <RecordingStatus />
      </MediaSessionProvider>,
    );
    const status = screen.getByRole("status");

    transportReports(true);
    expect(status).toHaveTextContent("This space is being recorded");

    transportReports(false);
    expect(status).toBeEmptyDOMElement();
  });
});

function FeedbackProbe() {
  useRecordingFeedback();
  return null;
}

describe("useRecordingFeedback", () => {
  it("tells the member once the space is recorded, and takes it back when it stops", async () => {
    const { transportReports, store } = recordedSession();
    render(
      <MediaSessionProvider store={store}>
        <FeedbackProbe />
        <Toaster />
      </MediaSessionProvider>,
    );

    transportReports(true);
    expect(
      await screen.findAllByText("This space is being recorded"),
    ).not.toHaveLength(0);

    transportReports(false);
    await waitFor(() =>
      expect(
        screen.queryAllByText("This space is being recorded"),
      ).toHaveLength(0),
    );
  });
});
