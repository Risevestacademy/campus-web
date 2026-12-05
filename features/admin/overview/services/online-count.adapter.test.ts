import { afterEach, describe, expect, it, vi } from "vitest";

import { readOnlineCount } from "./online-count.adapter";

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

const URL_OF = "https://world.test/admin/online";

describe("readOnlineCount", () => {
  it("reads the count, sending the session cookie", async () => {
    const fetch = answer(Response.json({ online: 12 }));

    expect(await readOnlineCount(URL_OF)).toEqual({
      kind: "loaded",
      online: 12,
    });
    expect(fetch).toHaveBeenCalledWith(
      URL_OF,
      expect.objectContaining({ credentials: "include" }),
    );
  });

  it.each([401, 403])(
    "is refused for a %s, which a retry will not change",
    async (status) => {
      answer(new Response(null, { status }));

      expect(await readOnlineCount(URL_OF)).toEqual({
        kind: "unavailable",
        refused: true,
      });
    },
  );

  it.each([
    ["a rate limit", new Response(null, { status: 429 })],
    ["a server error", new Response(null, { status: 503 })],
    ["no count in the answer", Response.json({ online: "many" })],
    ["a negative count", Response.json({ online: -1 })],
    ["a network failure", new Error("offline")],
  ])("is unavailable, and worth retrying, for %s", async (_name, response) => {
    answer(response);

    expect(await readOnlineCount(URL_OF)).toEqual({
      kind: "unavailable",
      refused: false,
    });
  });
});
