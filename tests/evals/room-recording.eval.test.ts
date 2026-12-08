import { describe, expect, it } from "vitest";

import type { Hearing } from "@/core/presence";
import type { ServerMessage } from "@/core/realtime";
import {
  joinedMember,
  proximityCall,
} from "@/tests/fixtures/call-media-member";
import {
  ADA,
  GRACE,
  nearbyFrame,
  spaceChangedFrame,
} from "@/tests/fixtures/nearby-presence";
import { serverFrames } from "@/tests/fixtures/world-frames";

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
