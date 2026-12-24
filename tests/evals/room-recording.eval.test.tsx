import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Hearing } from "@/core/presence";
import type { ServerMessage } from "@/core/realtime";
import { RecordingControl } from "@/features/campus/components/recording-control";
import { MediaSessionProvider } from "@/features/campus/services/media-session/media-session-provider";
import {
  type RecordingOutcome,
  requestRecording,
} from "@/features/campus/services/recording/recording-api.adapter";
import { resetRecordingRequests } from "@/features/campus/store/recording-request-store";
import { recordedSession } from "@/features/campus/testing/recorded-media-session";
import {
  joinedMember,
  proximityCall,
} from "@/tests/fixtures/call-media-member";
import {
  ADA,
  applyFrame,
  callFrame,
  clearPresence,
  GRACE,
  nearbyFrame,
  seedPresence,
  spaceChangedFrame,
} from "@/tests/fixtures/nearby-presence";
import { serverFrames } from "@/tests/fixtures/world-frames";

vi.mock("@/features/campus/services/recording/recording-api.adapter", () => ({
  requestRecording: vi.fn(async () => "accepted"),
}));

const GRACE_MET_UNDER: Record<Hearing, ServerMessage[]> = {
  proximity: [nearbyFrame(GRACE)],
  room: [
    spaceChangedFrame(ADA, "library"),
    spaceChangedFrame(GRACE, "library"),
  ],
};

async function meetingGrace({
  hearing = "proximity",
  recording = false,
}: { hearing?: Hearing; recording?: boolean } = {}) {
  const member = joinedMember();
  member.livekit.control.alreadyRecording = recording;
  for (const frame of GRACE_MET_UNDER[hearing]) member.receive(frame);
  member.receive({
    ...serverFrames.call,
    call: { ...proximityCall(), hearing },
  });
  await member.connected();
  return member;
}

async function walkIntoUnrecordedSpace(
  member: Awaited<ReturnType<typeof meetingGrace>>,
) {
  member.livekit.control.alreadyRecording = false;
  member.receive({
    ...serverFrames.call,
    call: { ...proximityCall(), token: "next-room" },
  });
  const noticeAtThreshold = member.recordingNotice();
  await member.connected(2);
  return noticeAtThreshold;
}

describe("room recording eval (required threshold: 8/8, notice on in every recorded room, off everywhere else, one trace per notice)", () => {
  it.each(["room", "proximity"] as const)(
    "tells a member who joins a %s call mid-recording at once",
    async (hearing) => {
      const member = await meetingGrace({ hearing, recording: true });

      expect(member.recordingNotice()).toBe(true);
      expect(member.noticesShown).toEqual([{ hearing, lateJoin: true }]);
    },
  );

  it("tells everyone present when recording starts", async () => {
    const member = await meetingGrace();
    expect(member.recordingNotice()).toBe(false);

    member.livekit.roomAt(0).recorderJoins();

    expect(member.recordingNotice()).toBe(true);
    expect(member.noticesShown).toEqual([
      { hearing: "proximity", lateJoin: false },
    ]);
  });

  it("takes the notice down when recording stops", async () => {
    const member = await meetingGrace();
    const room = member.livekit.roomAt(0);

    room.recorderJoins();
    room.recorderLeaves();

    expect(member.recordingNotice()).toBe(false);
  });

  it("takes the notice down at the threshold of an unrecorded space", async () => {
    const member = await meetingGrace({ recording: true });

    const noticeAtThreshold = await walkIntoUnrecordedSpace(member);

    expect(noticeAtThreshold).toBe(false);
    expect(member.recordingNotice()).toBe(false);
  });

  it("ignores the old room's recording once the member moved on", async () => {
    const member = await meetingGrace();
    await walkIntoUnrecordedSpace(member);

    member.livekit.roomAt(0).recorderJoins();

    expect(member.recordingNotice()).toBe(false);
    expect(member.noticesShown).toEqual([]);
  });

  it("shows the notice again after rejoining a recorded room", async () => {
    const member = await meetingGrace({ recording: true });

    member.livekit.roomAt(0).emit("disconnected");
    expect(member.recordingNotice()).toBe(false);
    member.tryAgain();
    await member.connected(2);

    expect(member.recordingNotice()).toBe(true);
    expect(member.noticesShown.map(({ lateJoin }) => lateJoin)).toEqual([
      true,
      true,
    ]);
  });

  it("takes the notice down when the Presence Session ends", async () => {
    const member = await meetingGrace({ recording: true });

    member.leave();

    expect(member.recordingNotice()).toBe(false);
  });
});

const COHORT = "room-recording-eval";

function controlFor(call: ServerMessage) {
  seedPresence(COHORT);
  applyFrame(COHORT, call);
  render(
    <MediaSessionProvider store={recordedSession().store}>
      <RecordingControl cohortId={COHORT} />
    </MediaSessionProvider>,
  );
  return screen.queryByRole("button", { name: "Record this space" });
}

describe("room recording control eval (required threshold: 3/3, a control only for staff world names in a room space, one request per press)", () => {
  afterEach(() => {
    clearPresence(COHORT);
    resetRecordingRequests();
    vi.mocked(requestRecording).mockClear();
  });

  it.each([
    ["a member world did not name, in a room space", callFrame("room")],
    [
      "staff under proximity hearing",
      callFrame("proximity", { mayRecord: true }),
    ],
  ])("offers no control to %s", (_case, call) => {
    expect(controlFor(call)).not.toBeInTheDocument();
  });

  it("sends exactly one request for a double click", async () => {
    let answer!: (outcome: RecordingOutcome) => void;
    vi.mocked(requestRecording).mockImplementationOnce(
      () => new Promise((resolve) => (answer = resolve)),
    );
    const record = controlFor(callFrame("room", { mayRecord: true }))!;

    fireEvent.click(record);
    fireEvent.click(record);
    await act(async () => answer("accepted"));

    expect(requestRecording).toHaveBeenCalledOnce();
  });
});
