// @vitest-environment node

import { describe, expect, it } from "vitest";

import type { Avatar, ServerMessage } from "@/core/realtime";
import { callFrame, MEDIA_TOKEN } from "@/tests/fixtures/nearby-presence";

import {
  applyServerMessage,
  EMPTY_PRESENCE,
  type Presence,
  spaceNameOf,
  withoutRemoteParticipants,
  withOwnStatus,
} from "./presence";

const ADA: Avatar = {
  userId: "ada",
  x: 4,
  y: 7,
  facing: "down",
  displayName: "Ada",
  spriteKey: "placeholder-1",
  status: "available",
  statusUntil: null,
  spaceKey: "_default",
};
const GRACE: Avatar = {
  userId: "grace",
  x: 0,
  y: 0,
  facing: "right",
  displayName: null,
  spriteKey: null,
  status: "available",
  statusUntil: null,
  spaceKey: "_default",
};

const MAP = { id: "campus", version: "v1", width: 60, height: 40 };

function snapshotOf(...players: Avatar[]) {
  return applyServerMessage(EMPTY_PRESENCE, {
    type: "snapshot",
    map: MAP,
    players,
    spaces: [],
  });
}

function afterNearby(presence: Presence, ...userIds: string[]) {
  return applyServerMessage(presence, { type: "nearby", userIds });
}

describe("applyServerMessage", () => {
  it("rebuilds who is here and where from a snapshot, dropping anyone it omits", () => {
    const before = snapshotOf(ADA, GRACE);

    const presence = applyServerMessage(before, {
      type: "snapshot",
      map: { id: "campus", version: "v1", width: 60, height: 40 },
      players: [{ ...ADA, x: 9 }],
      spaces: [],
    });

    expect([...presence.participants]).toEqual([
      [
        "ada",
        {
          userId: "ada",
          displayName: "Ada",
          spriteKey: "placeholder-1",
          status: "available",
          statusUntil: null,
          spaceKey: "_default",
        },
      ],
    ]);
    expect([...presence.positions]).toEqual([
      ["ada", { x: 9, y: 7, facing: "down" }],
    ]);
    expect(presence.map).toEqual({
      id: "campus",
      version: "v1",
      width: 60,
      height: 40,
    });
  });

  it("clamps every authoritative position to the snapshot map", () => {
    const presence = applyServerMessage(EMPTY_PRESENCE, {
      type: "snapshot",
      map: { id: "campus", version: "v1", width: 3, height: 2 },
      players: [{ ...ADA, x: 99, y: 99 }],
      spaces: [],
    });

    expect(presence.positions.get("ada")).toEqual({
      x: 2,
      y: 1,
      facing: "down",
    });
  });

  it("names you from welcome", () => {
    const presence = applyServerMessage(EMPTY_PRESENCE, {
      type: "welcome",
      userId: "ada",
      connectionId: "connection-1",
      heartbeatSeconds: 30,
      stepMs: 100,
      tickMs: 50,
      awayAfterSeconds: 600,
      displayName: "Ada",
      spriteKey: null,
    });

    expect(presence.selfId).toBe("ada");
  });

  it("adds whoever joined, replacing an entry already held for them", () => {
    const presence = applyServerMessage(snapshotOf(ADA, GRACE), {
      type: "joined",
      player: { ...GRACE, x: 5, displayName: "Grace" },
    });

    expect(presence.participants.size).toBe(2);
    expect(presence.participants.get("grace")?.displayName).toBe("Grace");
    expect(presence.positions.get("grace")).toEqual({
      x: 5,
      y: 0,
      facing: "right",
    });
  });

  it("removes whoever left, from who and where", () => {
    const presence = applyServerMessage(snapshotOf(ADA, GRACE), {
      type: "left",
      userId: "grace",
    });

    expect([...presence.participants.keys()]).toEqual(["ada"]);
    expect([...presence.positions.keys()]).toEqual(["ada"]);
  });

  it("redraws a known person with their new appearance", () => {
    const presence = applyServerMessage(snapshotOf(ADA, GRACE), {
      type: "appearance",
      userId: "grace",
      displayName: "Grace",
      spriteKey: "placeholder-2",
    });

    expect(presence.participants.get("grace")).toEqual({
      userId: "grace",
      displayName: "Grace",
      spriteKey: "placeholder-2",
      status: "available",
      statusUntil: null,
      spaceKey: "_default",
    });
  });

  it("keeps a person's status and room through a new appearance", () => {
    const before = applyServerMessage(snapshotOf(ADA), {
      type: "statusChanged",
      userId: "ada",
      status: "busy",
      until: null,
    });

    const presence = applyServerMessage(before, {
      type: "appearance",
      userId: "ada",
      displayName: "Ada L.",
      spriteKey: null,
    });

    expect(presence.participants.get("ada")).toMatchObject({
      displayName: "Ada L.",
      status: "busy",
      statusUntil: null,
      spaceKey: "_default",
    });
  });

  it("changes a known person's status, leaving where they stand alone", () => {
    const before = snapshotOf(ADA, GRACE);

    const presence = applyServerMessage(before, {
      type: "statusChanged",
      userId: "grace",
      status: "away",
      until: null,
    });

    expect(presence.participants.get("grace")?.status).toBe("away");
    expect(presence.participants.get("ada")).toBe(
      before.participants.get("ada"),
    );
    expect(presence.positions).toBe(before.positions);
  });

  it("moves a known person into the space they stepped into", () => {
    const presence = applyServerMessage(snapshotOf(ADA), {
      type: "spaceChanged",
      userId: "ada",
      spaceKey: "library",
    });

    expect(presence.participants.get("ada")?.spaceKey).toBe("library");
  });

  it.each<ServerMessage>([
    { type: "statusChanged", userId: "stranger", status: "busy", until: null },
    { type: "spaceChanged", userId: "stranger", spaceKey: "library" },
  ])("ignores a $type for somebody who is not here", (message) => {
    const before = snapshotOf(ADA);

    expect(applyServerMessage(before, message)).toBe(before);
  });

  it("moves everyone listed that it knows, leaving who is here alone", () => {
    const before = snapshotOf(ADA, GRACE);

    const presence = applyServerMessage(before, {
      type: "moved",
      players: [
        { userId: "grace", x: 1, y: 0, facing: "right" },
        { userId: "stranger", x: 2, y: 2, facing: "up" },
      ],
    });

    expect(presence.participants).toBe(before.participants);
    expect([...presence.positions]).toEqual([
      ["ada", { x: 4, y: 7, facing: "down" }],
      ["grace", { x: 1, y: 0, facing: "right" }],
    ]);
  });

  it.each<ServerMessage>([
    {
      type: "moveResult",
      seq: 3,
      outcome: "blocked",
      player: { userId: "ada", x: 4, y: 7, facing: "up" },
    },
    { type: "walking", player: { userId: "ada", x: 4, y: 7, facing: "up" } },
    {
      type: "walkEnded",
      reason: "arrived",
      player: { userId: "ada", x: 4, y: 7, facing: "up" },
      spaceKey: null,
      mayAsk: false,
    },
  ])("puts you where world's $type says", (message) => {
    const withSelf = applyServerMessage(snapshotOf(ADA), {
      type: "welcome",
      userId: "ada",
      connectionId: "connection-1",
      heartbeatSeconds: 30,
      stepMs: 100,
      tickMs: 50,
      awayAfterSeconds: 600,
      displayName: "Ada",
      spriteKey: null,
    });

    const presence = applyServerMessage(withSelf, message);

    expect(presence.positions.get("ada")).toEqual({ x: 4, y: 7, facing: "up" });
  });

  it.each<ServerMessage>([
    { type: "pong" },
    { type: "replaced" },
    {
      type: "appearance",
      userId: "stranger",
      displayName: "X",
      spriteKey: null,
    },
    { type: "left", userId: "stranger" },
    {
      type: "moved",
      players: [{ userId: "stranger", x: 1, y: 1, facing: "up" }],
    },
    {
      type: "moveResult",
      seq: 1,
      outcome: "moved",
      player: { userId: "ada", x: 5, y: 7, facing: "right" },
    },
    { type: "walking", player: { userId: "ada", x: 5, y: 7, facing: "right" } },
    { type: "nearby", userIds: [] },
    { type: "call", call: null },
  ])(
    "returns the same presence for $type that changes nobody it knows",
    (message) => {
      const before = snapshotOf(ADA, GRACE);

      expect(applyServerMessage(before, message)).toBe(before);
    },
  );

  it("records an error without touching who is here or where", () => {
    const before = snapshotOf(ADA, GRACE);

    const after = applyServerMessage(before, {
      type: "error",
      code: "BAD_MESSAGE",
      message: "Unknown type.",
    });

    expect(after.participants).toBe(before.participants);
    expect(after.positions).toBe(before.positions);
    expect(after.errors).toHaveLength(1);
  });
});

describe("timed status", () => {
  const ENDS_AT = "2026-10-30T09:30:00.000Z";

  it("keeps when a status chosen for a while ends", () => {
    const presence = applyServerMessage(snapshotOf(ADA), {
      type: "statusChanged",
      userId: "ada",
      status: "busy",
      until: ENDS_AT,
    });

    expect(presence.participants.get("ada")).toMatchObject({
      status: "busy",
      statusUntil: ENDS_AT,
    });
  });

  it("drops the end time once the timer ends and the last status returns", () => {
    const timed = snapshotOf({ ...ADA, status: "busy", statusUntil: ENDS_AT });

    const presence = applyServerMessage(timed, {
      type: "statusChanged",
      userId: "ada",
      status: "available",
      until: null,
    });

    expect(presence.participants.get("ada")).toMatchObject({
      status: "available",
      statusUntil: null,
    });
  });
});

describe("withOwnStatus", () => {
  const welcomed = applyServerMessage(snapshotOf(ADA, GRACE), {
    type: "welcome",
    userId: "ada",
    connectionId: "connection",
    heartbeatSeconds: 25,
    stepMs: 150,
    tickMs: 50,
    awayAfterSeconds: 600,
    displayName: "Ada",
    spriteKey: "placeholder-1",
  });

  it("draws the member's own choice before world answers", () => {
    const presence = withOwnStatus(
      welcomed,
      "busy",
      "2026-10-30T09:30:00.000Z",
    );

    expect(presence.participants.get("ada")).toMatchObject({
      status: "busy",
      statusUntil: "2026-10-30T09:30:00.000Z",
    });
    expect(presence.participants.get("grace")).toBe(
      welcomed.participants.get("grace"),
    );
  });

  it("replaces a timed choice with one that lasts", () => {
    const timed = withOwnStatus(welcomed, "away", "2026-10-30T09:30:00.000Z");

    const presence = withOwnStatus(timed, "away", null);

    expect(presence.participants.get("ada")).toMatchObject({
      status: "away",
      statusUntil: null,
    });
  });

  it("changes nothing before world has said who the member is", () => {
    const before = snapshotOf(ADA);

    expect(withOwnStatus(before, "busy", null)).toBe(before);
  });
});

describe("nearby", () => {
  it("keeps whoever came near in arrival order, not world's sorted order", () => {
    const presence = afterNearby(
      afterNearby(snapshotOf(ADA, GRACE), "grace"),
      "ada",
      "grace",
    );

    expect(presence.nearby).toEqual(["grace", "ada"]);
  });

  it("drops whoever walked away and keeps the rest in place", () => {
    const presence = afterNearby(
      afterNearby(afterNearby(snapshotOf(ADA, GRACE), "grace"), "ada", "grace"),
      "ada",
    );

    expect(presence.nearby).toEqual(["ada"]);
  });

  it("holds somebody a frame names twice only once", () => {
    const presence = afterNearby(
      afterNearby(snapshotOf(ADA, GRACE), "grace"),
      "ada",
      "ada",
      "grace",
      "grace",
    );

    expect(presence.nearby).toEqual(["grace", "ada"]);
  });

  it("returns the same presence when world resends the same people in another order", () => {
    const before = afterNearby(snapshotOf(ADA, GRACE), "ada", "grace");

    expect(afterNearby(before, "grace", "ada")).toBe(before);
  });

  it("counts an encounter only when somebody comes near after nobody was", () => {
    const firstEncounter = afterNearby(
      afterNearby(snapshotOf(ADA, GRACE), "grace"),
      "ada",
      "grace",
    );
    const aloneAgain = afterNearby(firstEncounter);
    const secondEncounter = afterNearby(aloneAgain, "ada");

    expect(
      [firstEncounter, aloneAgain, secondEncounter].map(
        ({ encounter }) => encounter,
      ),
    ).toEqual([1, 1, 2]);
  });

  it("forgets who is near on a snapshot or a closed socket, keeping the encounter count", () => {
    const near = afterNearby(
      applyServerMessage(snapshotOf(ADA, GRACE), {
        type: "welcome",
        userId: "ada",
        connectionId: "connection-1",
        heartbeatSeconds: 30,
        stepMs: 100,
        tickMs: 50,
        awayAfterSeconds: 600,
        displayName: "Ada",
        spriteKey: null,
      }),
      "grace",
    );

    const reconnected = applyServerMessage(near, {
      type: "snapshot",
      map: MAP,
      players: [ADA, GRACE],
      spaces: [],
    });
    const closed = withoutRemoteParticipants(near);

    expect([reconnected.nearby, reconnected.encounter]).toEqual([[], 1]);
    expect([closed.nearby, closed.meetingRoster, closed.encounter]).toEqual([
      [],
      [],
      1,
    ]);
  });

  it("is synced from a snapshot until the socket closes, and keeps the map and space names meanwhile", () => {
    const joined = applyServerMessage(EMPTY_PRESENCE, {
      type: "snapshot",
      map: MAP,
      players: [ADA, GRACE],
      spaces: [{ spaceKey: "library", name: "Library" }],
    });
    const closed = withoutRemoteParticipants(joined);

    expect(EMPTY_PRESENCE.synced).toBe(false);
    expect(joined.synced).toBe(true);
    expect(closed.synced).toBe(false);
    expect(closed.map).toEqual(MAP);
    expect(spaceNameOf(closed, "library")).toBe("Library");
    expect(
      applyServerMessage(closed, {
        type: "snapshot",
        map: MAP,
        players: [ADA],
        spaces: [],
      }).synced,
    ).toBe(true);
  });
});

describe("meeting roster", () => {
  const LIN: Avatar = { ...GRACE, userId: "lin", displayName: "Lin" };

  function inLibrary(avatar: Avatar): Avatar {
    return { ...avatar, spaceKey: "library" };
  }

  function stepInto(userId: string, spaceKey: string): ServerMessage {
    return { type: "spaceChanged", userId, spaceKey };
  }

  function presenceAfter(players: Avatar[], ...messages: ServerMessage[]) {
    return [
      {
        type: "welcome",
        userId: "ada",
        connectionId: "connection-1",
        heartbeatSeconds: 30,
        stepMs: 100,
        tickMs: 50,
        awayAfterSeconds: 600,
        displayName: "Ada",
        spriteKey: null,
      } satisfies ServerMessage,
      {
        type: "snapshot",
        map: MAP,
        players,
        spaces: [],
      } satisfies ServerMessage,
      ...messages,
    ].reduce(applyServerMessage, EMPTY_PRESENCE);
  }

  it.each([
    {
      hearing: "proximity",
      players: [ADA, GRACE, LIN],
      messages: [
        callFrame("proximity"),
        { type: "nearby", userIds: ["lin"] },
        { type: "nearby", userIds: ["ada", "grace", "lin", "stranger"] },
      ],
    },
    {
      hearing: "room",
      players: [inLibrary(ADA), GRACE, inLibrary(LIN)],
      messages: [callFrame("room"), stepInto("grace", "library")],
    },
  ] satisfies {
    hearing: string;
    players: Avatar[];
    messages: ServerMessage[];
  }[])(
    "lists who you meet under $hearing hearing in the order they arrived, without you",
    ({ players, messages }) => {
      expect(presenceAfter(players, ...messages).meetingRoster).toEqual([
        "lin",
        "grace",
      ]);
    },
  );

  it("counts a room encounter when the first mate arrives, not when you enter an empty room", () => {
    const enteredAlone = presenceAfter(
      [ADA, GRACE],
      stepInto("ada", "library"),
      callFrame("room"),
    );
    const mateArrived = applyServerMessage(
      enteredAlone,
      stepInto("grace", "library"),
    );

    expect([enteredAlone.encounter, mateArrived.encounter]).toEqual([0, 1]);
    expect(mateArrived.meetingRoster).toEqual(["grace"]);
  });

  it.each([
    ["your own step into another space", stepInto("ada", "_default")],
    [
      "a reconnect snapshot",
      {
        type: "snapshot",
        map: MAP,
        players: [ADA, inLibrary(GRACE), LIN],
        spaces: [],
      } satisfies ServerMessage,
    ],
  ])(
    "meets nobody after %s until World sends that space's call",
    (_case, message) => {
      const inRoom = presenceAfter(
        [inLibrary(ADA), inLibrary(GRACE), LIN],
        callFrame("room"),
      );

      const waiting = applyServerMessage(inRoom, message);
      const called = applyServerMessage(waiting, callFrame("proximity"));

      expect(waiting.meetingRoster).toEqual([]);
      expect(called.hearing).toBe("proximity");
    },
  );

  it("opens a new encounter in a room even before World empties the corridor's nearby", () => {
    const inCorridor = presenceAfter(
      [ADA, GRACE, inLibrary(LIN)],
      callFrame("proximity"),
      { type: "nearby", userIds: ["grace"] },
    );

    const inRoom = [stepInto("ada", "library"), callFrame("room")].reduce(
      applyServerMessage,
      inCorridor,
    );

    expect(inRoom.meetingRoster).toEqual(["lin"]);
    expect(inRoom.encounter).toBe(inCorridor.encounter + 1);
  });

  function nearGraceInCorridor() {
    return presenceAfter([ADA, GRACE], callFrame("proximity"), {
      type: "nearby",
      userIds: ["grace"],
    });
  }

  it.each([
    ["a proximity call", callFrame("proximity")],
    ["no call", { type: "call", call: null } satisfies ServerMessage],
  ])(
    "meets nobody from the space you left when %s arrives before World's next nearby",
    (_case, call) => {
      const inCorridor = nearGraceInCorridor();

      const crossed = [stepInto("ada", "courtyard"), call].reduce(
        applyServerMessage,
        inCorridor,
      );

      expect([crossed.meetingRoster, crossed.encounter]).toEqual([
        [],
        inCorridor.encounter,
      ]);
    },
  );

  it("still meets whoever crosses with you before World's next nearby", () => {
    const crossedTogether = [
      stepInto("ada", "courtyard"),
      stepInto("grace", "courtyard"),
      callFrame("proximity"),
    ].reduce(applyServerMessage, nearGraceInCorridor());

    expect(crossedTogether.meetingRoster).toEqual(["grace"]);
  });

  it.each([
    ["no call", { type: "call", call: null } satisfies ServerMessage],
    ["a hearing world added later", callFrame("unknown")],
  ])("meets whoever is near with %s", (_case, call) => {
    const presence = presenceAfter([ADA, GRACE], callFrame("room"), call, {
      type: "nearby",
      userIds: ["grace"],
    });

    expect([presence.hearing, presence.meetingRoster]).toEqual([
      null,
      ["grace"],
    ]);
  });

  it("keeps the hearing of World's call and never its token", () => {
    const presence = presenceAfter([ADA], callFrame("room"));

    const serialized = JSON.stringify(presence, (_key, value: unknown) =>
      value instanceof Map ? [...value] : value,
    );

    expect(presence.hearing).toBe("room");
    expect(serialized).not.toContain(MEDIA_TOKEN);
  });

  it("keeps the same roster through a movement tick", () => {
    const before = presenceAfter([ADA, GRACE], {
      type: "nearby",
      userIds: ["grace"],
    });

    const after = applyServerMessage(before, {
      type: "moved",
      players: [{ userId: "grace", x: 1, y: 0, facing: "right" }],
    });

    expect(after.meetingRoster).toBe(before.meetingRoster);
    expect(after.encounter).toBe(before.encounter);
  });
});

describe("the space whose call you are in", () => {
  const COHORT = "11111111-1111-4111-8111-111111111111";
  const LIBRARY = "7c2f0a64-93d1-4a52-a5d7-0b6c9f4c2e11";

  function callIn(room: string, mayRecord = false): ServerMessage {
    return {
      type: "call",
      call: {
        url: "wss://media.example.test",
        token: "media-token",
        hearing: "room",
        audibleRadius: 6,
        room,
        mayRecord,
      },
    };
  }

  function placed(...messages: ServerMessage[]) {
    return [
      {
        type: "welcome",
        userId: "ada",
        connectionId: "c",
        heartbeatSeconds: 30,
        stepMs: 100,
        tickMs: 50,
        awayAfterSeconds: 300,
        displayName: "Ada",
        spriteKey: null,
      } satisfies ServerMessage,
      {
        type: "snapshot",
        map: { id: "campus", version: "v1", width: 5, height: 4 },
        players: [ADA],
        spaces: [],
      } satisfies ServerMessage,
      ...messages,
    ].reduce(applyServerMessage, EMPTY_PRESENCE);
  }

  it("is read from a space's call room name", () => {
    const presence = placed(callIn(`space:${COHORT}:${LIBRARY}`));

    expect(presence.spaceId).toBe(LIBRARY);
  });

  it.each([
    ["a room that names no space id", "cohort-1:library"],
    ["a corridor room", `space:${COHORT}:_default`],
    ["a room with a malformed id", `space:${COHORT}:not-a-uuid`],
  ])("is none for %s", (_, room) => {
    expect(placed(callIn(room)).spaceId).toBeNull();
  });

  it("is none after the call ends", () => {
    const presence = placed(callIn(`space:${COHORT}:${LIBRARY}`), {
      type: "call",
      call: null,
    });

    expect(presence.spaceId).toBeNull();
  });

  it("is none from the member's own crossing until world sends the new call", () => {
    const inLibrary = placed(callIn(`space:${COHORT}:${LIBRARY}`));

    const crossed = applyServerMessage(inLibrary, {
      type: "spaceChanged",
      userId: "ada",
      spaceKey: "courtyard",
    });

    expect(crossed.spaceId).toBeNull();
  });

  it("is none after a snapshot, until the call comes again", () => {
    const inLibrary = placed(callIn(`space:${COHORT}:${LIBRARY}`));

    const reconnected = applyServerMessage(inLibrary, {
      type: "snapshot",
      map: { id: "campus", version: "v1", width: 5, height: 4 },
      players: [ADA],
      spaces: [],
    });

    expect(reconnected.spaceId).toBeNull();
  });

  it("keeps the same presence when the same call arrives again", () => {
    const first = placed(callIn(`space:${COHORT}:${LIBRARY}`));

    expect(
      applyServerMessage(first, callIn(`space:${COHORT}:${LIBRARY}`)),
    ).toBe(first);
  });

  describe("whether you may record it", () => {
    const LIBRARY_ROOM = `space:${COHORT}:${LIBRARY}`;

    it.each([true, false])("is %s when world's call says so", (mayRecord) => {
      expect(placed(callIn(LIBRARY_ROOM, mayRecord)).mayRecord).toBe(mayRecord);
    });

    it.each([
      ["the call ends", { type: "call", call: null }],
      [
        "the member crosses into another space",
        { type: "spaceChanged", userId: "ada", spaceKey: "courtyard" },
      ],
      [
        "a snapshot arrives",
        {
          type: "snapshot",
          map: { id: "campus", version: "v1", width: 5, height: 4 },
          players: [ADA],
          spaces: [],
        },
      ],
    ] satisfies [string, ServerMessage][])(
      "is withdrawn when %s, until world says again",
      (_, message) => {
        expect(placed(callIn(LIBRARY_ROOM, true), message).mayRecord).toBe(
          false,
        );
      },
    );
  });
});

describe("space names", () => {
  function namedSnapshot(...spaces: { spaceKey: string; name: string }[]) {
    return applyServerMessage(EMPTY_PRESENCE, {
      type: "snapshot",
      map: MAP,
      players: [ADA],
      spaces,
    });
  }

  it("names each space from the snapshot", () => {
    const presence = namedSnapshot({ spaceKey: "library", name: "Library" });

    expect(spaceNameOf(presence, "library")).toBe("Library");
  });

  it("replaces every name on a spaces frame, dropping any it omits", () => {
    const presence = applyServerMessage(
      namedSnapshot(
        { spaceKey: "library", name: "Library" },
        { spaceKey: "pod-1", name: "Pod One" },
      ),
      {
        type: "spaces",
        spaces: [{ spaceKey: "library", name: "Reading Room" }],
      },
    );

    expect([
      spaceNameOf(presence, "library"),
      spaceNameOf(presence, "pod-1"),
    ]).toEqual(["Reading Room", "pod-1"]);
  });

  it("shows the key for a space world has not named", () => {
    expect(spaceNameOf(EMPTY_PRESENCE, "pod-9")).toBe("pod-9");
  });
});

describe("own walk", () => {
  const WELCOME_ADA: ServerMessage = {
    type: "welcome",
    userId: "ada",
    connectionId: "connection-1",
    heartbeatSeconds: 30,
    stepMs: 100,
    tickMs: 50,
    awayAfterSeconds: 600,
    displayName: "Ada",
    spriteKey: null,
  };

  function walkingAs(userId: string): ServerMessage {
    return { type: "walking", player: { userId, x: 5, y: 7, facing: "right" } };
  }

  function walking() {
    return applyServerMessage(
      applyServerMessage(snapshotOf(ADA, GRACE), WELCOME_ADA),
      walkingAs("ada"),
    );
  }

  function walkEnded(reason: "stopped" | "arrived"): ServerMessage {
    return {
      type: "walkEnded",
      reason,
      player: { userId: "ada", x: 5, y: 7, facing: "right" },
      spaceKey: null,
      mayAsk: false,
    };
  }

  it("is going from your own walking frame", () => {
    expect(walking().walking).toBe(true);
  });

  it("ignores somebody else's walking frame", () => {
    const before = applyServerMessage(snapshotOf(ADA, GRACE), WELCOME_ADA);

    expect(applyServerMessage(before, walkingAs("grace"))).toBe(before);
  });

  it.each<[string, (presence: Presence) => Presence]>([
    ["walkEnded stopped", (p) => applyServerMessage(p, walkEnded("stopped"))],
    ["walkEnded arrived", (p) => applyServerMessage(p, walkEnded("arrived"))],
    [
      "a snapshot",
      (p) =>
        applyServerMessage(p, {
          type: "snapshot",
          map: MAP,
          players: [ADA],
          spaces: [],
        }),
    ],
    ["the socket closing", withoutRemoteParticipants],
    // Another tab took over: World says to stop drawing yourself walking.
    ["a watching frame", (p) => applyServerMessage(p, { type: "watching" })],
  ])("ends on %s", (_, end) => {
    expect(end(walking()).walking).toBe(false);
  });
});

describe("staff moving somebody out of a space", () => {
  const signedInAsAda = () =>
    applyServerMessage(snapshotOf(ADA, GRACE), {
      type: "welcome",
      userId: "ada",
      connectionId: "connection-1",
      heartbeatSeconds: 30,
      stepMs: 100,
      tickMs: 50,
      awayAfterSeconds: 600,
      displayName: "Ada",
      spriteKey: null,
    });

  function removed(userId: string): ServerMessage {
    return {
      type: "staffAction",
      action: "removed",
      userId,
      by: "grace",
      spaceKey: "library",
      until: "2026-12-20T09:01:30.000Z",
      player: { userId, x: 2, y: 3, facing: "left" },
    };
  }

  it("puts you on the tile outside, since you are never in your own moved frame", () => {
    const presence = applyServerMessage(signedInAsAda(), removed("ada"));

    expect(presence.positions.get("ada")).toEqual({
      x: 2,
      y: 3,
      facing: "left",
    });
    expect(presence.staffActions.at(-1)?.userId).toBe("ada");
  });

  it("leaves positions to the moved tick when it was somebody else", () => {
    const before = signedInAsAda();

    const presence = applyServerMessage(before, removed("grace"));

    expect(presence.positions).toEqual(before.positions);
    expect(presence.staffActions.at(-1)?.userId).toBe("grace");
  });
});
