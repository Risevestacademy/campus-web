import { presenceFor } from "@/core/presence";
import type { Avatar, Call, ServerMessage } from "@/core/realtime";

import { serverFrames } from "./world-frames";

function avatar(userId: string, displayName: string | null): Avatar {
  return {
    userId,
    x: 1,
    y: 1,
    facing: "down",
    displayName,
    spriteKey: null,
    status: "available",
    statusUntil: null,
    spaceKey: "_default",
  };
}

export const ADA = avatar(serverFrames.welcome.userId, "Ada Lovelace");
export const GRACE = avatar(serverFrames.joined.player.userId, "Grace Hopper");
export const LIN = avatar("33333333-3333-4333-8333-333333333333", "Lin Wei");
export const MAYA = avatar(
  "44444444-4444-4444-8444-444444444444",
  "Maya Angelou",
);

export function nearbyFrame(...people: Avatar[]): ServerMessage {
  return { type: "nearby", userIds: people.map(({ userId }) => userId) };
}

export function joinedFrame(player: Avatar): ServerMessage {
  return { type: "joined", player };
}

export function spaceChangedFrame(
  person: Avatar,
  spaceKey: string,
): ServerMessage {
  return { type: "spaceChanged", userId: person.userId, spaceKey };
}

export const MEDIA_TOKEN = "media-token";

// A space id is a UUID, the only form presence reads as one.
export const LIBRARY_ID = "33333333-3333-4333-8333-333333333333";

export function callFrame(
  hearing: Call["hearing"],
  { mayRecord = false }: { mayRecord?: boolean } = {},
): ServerMessage {
  return {
    type: "call",
    call: {
      url: "wss://media.example.test",
      room: `space:c-1:${LIBRARY_ID}`,
      token: MEDIA_TOKEN,
      hearing,
      audibleRadius: 6,
      mayRecord,
    },
  };
}

export function seedPresence(cohortId: string, ...near: Avatar[]) {
  const presence = presenceFor(cohortId).getState();
  presence.clear();
  presence.apply(serverFrames.welcome);
  presence.apply({
    type: "snapshot",
    map: serverFrames.snapshot.map,
    players: [ADA, GRACE, LIN, MAYA],
    spaces: [],
  });
  if (near.length > 0) presence.apply(nearbyFrame(...near));
}

export function applyFrame(cohortId: string, frame: ServerMessage) {
  presenceFor(cohortId).getState().apply(frame);
}

export function clearPresence(cohortId: string) {
  presenceFor(cohortId).getState().clear();
}
