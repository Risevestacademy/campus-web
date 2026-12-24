import { describe, expect, it } from "vitest";

import { isOptionOf } from "./is-option-of";

const OPTIONS = { open: "Anyone", designated: "Chosen people" };

describe("isOptionOf", () => {
  it.each([
    ["open", true],
    ["designated", true],
    ["closed", false],
    ["", false],
    ["toString", false],
    ["__proto__", false],
  ])("treats %j as an option: %s", (value, expected) => {
    expect(isOptionOf(OPTIONS, value)).toBe(expected);
  });
});
