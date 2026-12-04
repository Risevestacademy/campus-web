import { afterEach, describe, expect, it, vi } from "vitest";

import { readOnlineCount } from "./online-count";

afterEach(() => vi.unstubAllGlobals());

function answer(response: Response | Error) {
  const fetch = vi.fn(() =>
    response instanceof Error
      ? Promise.reject(response)
      : Promise.resolve(response),
  );
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

describe("readOnlineCount", () => {
  it("reads the count, sending the session cookie", async () => {
    const fetch = answer(Response.json({ online: 12 }));

    expect(await readOnlineCount("https://world.test/admin/online")).toEqual({
      kind: "loaded",
      online: 12,
    });
    expect(fetch).toHaveBeenCalledWith(
      "https://world.test/admin/online",
      expect.objectContaining({ credentials: "include" }),
    );
  });

  it.each([
    ["a refusal", new Response(null, { status: 403 })],
    ["a rate limit", new Response(null, { status: 429 })],
    ["no count in the answer", Response.json({ online: "many" })],
    ["a negative count", Response.json({ online: -1 })],
    ["a network failure", new Error("offline")],
  ])("has no count for %s", async (_name, response) => {
    answer(response);

    expect(await readOnlineCount("https://world.test/admin/online")).toEqual({
      kind: "unavailable",
    });
  });
});
