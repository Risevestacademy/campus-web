import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { EASE_IN_OUT, EASE_OUT } from "./curves";

const globals = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");

// Every definition, so a later override in globals.css cannot hide behind the
// first one.
function cssCurves(token: string): number[][] {
  const definition = new RegExp(
    `(?<![\\w-])${token}:\\s*cubic-bezier\\(([^)]+)\\)`,
    "g",
  );
  return [...globals.matchAll(definition)].map((match) =>
    (match[1] ?? "").split(",").map(Number),
  );
}

describe("motion curves", () => {
  it.each([
    ["--ease-out", EASE_OUT],
    ["--ease-in-out", EASE_IN_OUT],
  ])(
    "%s in globals.css matches the curve motion/react uses",
    (token, curve) => {
      expect(cssCurves(token)).toEqual([[...curve]]);
    },
  );
});
