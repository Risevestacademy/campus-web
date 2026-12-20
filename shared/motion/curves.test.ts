import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { EASE_IN_OUT, EASE_OUT } from "./curves";

const globals = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");

function cssCurve(token: string): number[] {
  const match = new RegExp(`${token}:\\s*cubic-bezier\\(([^)]+)\\)`).exec(
    globals,
  );
  if (!match?.[1])
    throw new Error(`${token} is not a cubic-bezier in globals.css`);
  return match[1].split(",").map(Number);
}

describe("motion curves", () => {
  it.each([
    ["--ease-out", EASE_OUT],
    ["--ease-in-out", EASE_IN_OUT],
  ])(
    "%s in globals.css matches the curve motion/react uses",
    (token, curve) => {
      expect(cssCurve(token)).toEqual([...curve]);
    },
  );
});
