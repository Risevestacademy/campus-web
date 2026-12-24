import { describe, expect, it } from "vitest";

import { loadedReadOptions } from "./loaded-read-options";

describe("loadedReadOptions", () => {
  it.each([
    [{ kind: "loaded" }, 60_000],
    [{ kind: "unavailable" }, 0],
    [undefined, 0],
  ])("keeps %j fresh for %i ms", (data, expected) => {
    const { staleTime } = loadedReadOptions(60_000);

    expect(staleTime({ state: { data } })).toBe(expected);
  });
});
