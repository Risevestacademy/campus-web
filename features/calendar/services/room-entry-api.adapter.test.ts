import { describe, expect, it, vi } from "vitest";

import type { ApiClient } from "@/core/api/client";

import { enterRoom } from "./room-entry-api.adapter";

function api(status: number, data?: unknown): ApiClient {
  return {
    POST: vi.fn(async () => ({
      data,
      response: new Response(null, { status }),
    })),
  } as unknown as ApiClient;
}

describe("enterRoom", () => {
  it("keeps only the cohort and the space", async () => {
    const read = await enterRoom(
      api(200, {
        cohortId: "c-1",
        spaceKey: "pod-a",
        title: "Design review",
        admitted: true,
      }),
      "k3F9xQ2pLm",
    );

    expect(read).toEqual({
      kind: "entered",
      cohortId: "c-1",
      spaceKey: "pod-a",
    });
  });

  it.each([
    [400, "unusable"],
    [404, "unusable"],
    [401, "unavailable"],
    [500, "unavailable"],
  ])("reads a %i as %s", async (status, kind) => {
    expect(await enterRoom(api(status), "k3F9xQ2pLm")).toEqual({ kind });
  });

  it("does not trust an answer with no space", async () => {
    expect(
      await enterRoom(api(200, { cohortId: "c-1" }), "k3F9xQ2pLm"),
    ).toEqual({ kind: "unavailable" });
  });
});
