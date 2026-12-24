// @vitest-environment node

import { describe, expect, it } from "vitest";

import { firstNameOf, nameOf } from "./person-name";

describe("nameOf", () => {
  it.each([null, undefined, "", "   "])("reads %j as Campus member", (name) => {
    expect(nameOf(name)).toBe("Campus member");
  });

  it("keeps a name without its outer spaces", () => {
    expect(nameOf("  Ada Lovelace ")).toBe("Ada Lovelace");
  });
});

describe("firstNameOf", () => {
  it.each([null, undefined, "", "   "])("has none for %j", (name) => {
    expect(firstNameOf(name)).toBeUndefined();
  });

  it.each([
    ["Ada Lovelace", "Ada"],
    ["  Ada   Lovelace", "Ada"],
    ["Bola", "Bola"],
  ])("takes the first word of %j", (name, first) => {
    expect(firstNameOf(name)).toBe(first);
  });
});
