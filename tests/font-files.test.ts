import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import sources from "@/assets/fonts/sources.json";

const FONTS_DIR = join(process.cwd(), "assets", "fonts");

const recorded = sources.families.flatMap((family) => family.files);

function fontFilesOnDisk(): string[] {
  return readdirSync(FONTS_DIR, { recursive: true, encoding: "utf8" })
    .filter((path) => path.endsWith(".woff2"))
    .map((path) => path.split("\\").join("/"));
}

describe("self-hosted font files", () => {
  it.each(recorded)("$path is the file its record names", (file) => {
    const bytes = readFileSync(join(FONTS_DIR, file.path));

    expect(bytes.byteLength).toBe(file.bytes);
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(file.sha256);
  });

  it("has a record for every font file", () => {
    expect(fontFilesOnDisk().sort()).toEqual(
      recorded.map((file) => file.path).sort(),
    );
  });
});
