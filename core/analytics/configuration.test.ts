import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("readAnalyticsConfiguration", () => {
  it.each([
    [
      "https://eu.i.posthog.com",
      "https://eu-assets.i.posthog.com",
      "https://eu.posthog.com",
    ],
    [
      "https://us.i.posthog.com",
      "https://us-assets.i.posthog.com",
      "https://us.posthog.com",
    ],
    [
      "https://posthog.campus.example",
      "https://posthog.campus.example",
      undefined,
    ],
  ])(
    "serves %s's scripts from %s and links its app at %s",
    async (host, assetsHost, uiHost) => {
      vi.stubEnv("NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN", "phc_project");
      vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", host);

      const { readAnalyticsConfiguration } = await import("./configuration");

      expect(readAnalyticsConfiguration()).toEqual({
        assetsHost,
        host,
        projectToken: "phc_project",
        uiHost,
      });
    },
  );
});
