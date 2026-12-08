import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ANALYTICS_EVENTS } from "@/core/analytics";
import { captureBrowserAnalyticsEvent } from "@/core/analytics/client";
import { SIGN_IN_PATH } from "@/core/navigation";
import { Toaster } from "@/shared/ui/toast";
import {
  applyFrame,
  callFrame,
  clearPresence,
  LIBRARY_ID,
  seedPresence,
} from "@/tests/fixtures/nearby-presence";

import { MediaSessionProvider } from "../services/media-session/media-session-provider";
import {
  type RecordingOutcome,
  requestRecording,
} from "../services/recording/recording-api.adapter";
import { resetRecordingRequests } from "../store/recording-request-store";
import { recordedSession } from "../testing/recorded-media-session";
import { RecordingControl } from "./recording-control";

const replaceDocument = vi.hoisted(() => vi.fn());

vi.mock("../services/recording/recording-api.adapter", () => ({
  requestRecording: vi.fn(async () => "accepted"),
}));
vi.mock("@/shared/lib/document-navigation", () => ({ replaceDocument }));
vi.mock("@/core/analytics/client", () => ({
  captureBrowserAnalyticsEvent: vi.fn(),
}));

const COHORT = "recording-control-cohort";

function renderControl({ store }: ReturnType<typeof recordedSession>) {
  return render(
    <MediaSessionProvider store={store}>
      <RecordingControl cohortId={COHORT} />
      <Toaster />
    </MediaSessionProvider>,
  );
}

function staffInRoomSpace() {
  seedPresence(COHORT);
  applyFrame(COHORT, callFrame("room", { mayRecord: true }));
}

afterEach(() => {
  clearPresence(COHORT);
  resetRecordingRequests();
  vi.mocked(requestRecording).mockClear();
  replaceDocument.mockReset();
  vi.mocked(captureBrowserAnalyticsEvent).mockClear();
});

describe("RecordingControl", () => {
  it.each([
    [false, "Record this space", "start"],
    [true, "Stop recording", "stop"],
  ] as const)(
    "while LiveKit reports recording %s, reads %s and sends a %s",
    async (recording, name, action) => {
      staffInRoomSpace();
      const session = recordedSession();
      renderControl(session);
      session.transportReports(recording);
      const button = screen.getByRole("button", { name });

      expect(button).toHaveAttribute("aria-pressed", String(recording));
      fireEvent.click(button);

      await waitFor(() =>
        expect(requestRecording).toHaveBeenCalledExactlyOnceWith(
          expect.anything(),
          { action, cohortId: COHORT, spaceId: LIBRARY_ID },
        ),
      );
    },
  );

  it.each([
    [false, "Starting recording…"],
    [true, "Stopping recording…"],
  ] as const)(
    "while the request is on its way with recording %s, reads %s until the answer",
    async (recording, pendingName) => {
      let answer!: (outcome: RecordingOutcome) => void;
      vi.mocked(requestRecording).mockImplementationOnce(
        () => new Promise((resolve) => (answer = resolve)),
      );
      staffInRoomSpace();
      const session = recordedSession();
      renderControl(session);
      session.transportReports(recording);

      fireEvent.click(screen.getByRole("button"));
      expect(
        screen.getByRole("button", { name: pendingName }),
      ).toBeInTheDocument();

      await act(async () => answer("accepted"));
      expect(
        screen.queryByRole("button", { name: pendingName }),
      ).not.toBeInTheDocument();
    },
  );

  async function press({
    answer,
    recording,
  }: Readonly<{ answer: RecordingOutcome; recording: boolean }>) {
    vi.mocked(requestRecording).mockResolvedValueOnce(answer);
    staffInRoomSpace();
    const session = recordedSession();
    renderControl(session);
    session.transportReports(recording);
    await act(async () => fireEvent.click(screen.getByRole("button")));
  }

  it.each([
    [false, "not-allowed", "You can't record this space."],
    [false, "not-found", "This space isn't available."],
    [
      false,
      "busy",
      "Recording couldn't start. It may already be starting, or the call hasn't begun. Try again in a moment.",
    ],
    [true, "not-allowed", "You can't stop this recording."],
    [true, "not-found", "Nothing is being recorded in this space."],
    [true, "busy", "The recording is still starting. Try again in a moment."],
    [
      true,
      "unavailable",
      "Recording isn't available right now. Try again in a few minutes.",
    ],
  ] as const)(
    "with recording %s, an answer of %s tells the presser: %s",
    async (recording, answer, message) => {
      await press({ answer, recording });

      expect(await screen.findByRole("alert")).toHaveTextContent(message);
    },
  );

  it("says nothing when the request is accepted: LiveKit's notice says the rest", async () => {
    await press({ answer: "accepted", recording: false });

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("sends a signed-out presser to sign in, with no toast", async () => {
    await press({ answer: "signed-out", recording: false });

    expect(replaceDocument).toHaveBeenCalledExactlyOnceWith(SIGN_IN_PATH);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it.each([
    [false, "accepted", "start"],
    [true, "busy", "stop"],
  ] as const)(
    "with recording %s, traces an answer of %s to a %s once",
    async (recording, answer, action) => {
      await press({ answer, recording });

      expect(captureBrowserAnalyticsEvent).toHaveBeenCalledExactlyOnceWith(
        ANALYTICS_EVENTS.CAMPUS_RECORDING_REQUESTED,
        { action, outcome: answer },
      );
    },
  );
});
