// @vitest-environment node

import { describe, expect, it } from "vitest";

import { plural } from "./plural";

describe("plural", () => {
  it.each([
    [0, "0 invites"],
    [1, "1 invite"],
    [2, "2 invites"],
  ])("counts %i", (count, text) => {
    expect(plural(count, "invite")).toBe(text);
  });

  it("takes an irregular plural", () => {
    expect(plural(2, "class", "classes")).toBe("2 classes");
  });
});
