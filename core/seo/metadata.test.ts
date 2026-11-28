import { describe, expect, it } from "vitest";

import { buildHomeMetadata, buildRootMetadata } from "./metadata";

const ORIGIN = new URL("https://campus.example.test");

describe("buildRootMetadata", () => {
  it.each([undefined, ORIGIN])(
    "hides every page by default, whatever the site URL (%s)",
    (origin) => {
      expect(buildRootMetadata(origin).robots).toEqual({
        index: false,
        follow: false,
      });
    },
  );

  it("resolves share URLs against the site origin", () => {
    expect(buildRootMetadata(ORIGIN).metadataBase).toBe(ORIGIN);
  });

  it("never sets a canonical a child page would inherit", () => {
    const metadata = buildRootMetadata(ORIGIN);

    expect(metadata.alternates?.canonical).toBeUndefined();
    expect(metadata.openGraph?.url).toBeUndefined();
  });
});

describe("buildHomeMetadata", () => {
  it("opts the home page into indexing only on the public site", () => {
    expect(buildHomeMetadata(ORIGIN).robots).toEqual({
      index: true,
      follow: true,
    });
    expect(buildHomeMetadata(undefined).robots).toBeUndefined();
  });
});
