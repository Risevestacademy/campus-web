// @vitest-environment node

import { existsSync } from "node:fs";
import path from "node:path";

import { describe, expect, it, vi } from "vitest";

import type { Logger } from "@/core/observability";

import type { AnalyticsConfiguration } from "./configuration";
import { createAnalyticsProxy } from "./proxy";
import { ANALYTICS_PROXY_PATH } from "./proxy-path";

vi.mock("server-only", () => ({}));

const CONFIGURATION: AnalyticsConfiguration = {
  assetsHost: "https://eu-assets.i.posthog.com",
  host: "https://eu.i.posthog.com",
  projectToken: "phc_project",
  uiHost: "https://eu.posthog.com",
};

const quietLogger: Logger = { error: vi.fn(), info: vi.fn(), warn: vi.fn() };

function proxyWith(
  reply: () => Promise<Response> = () =>
    Promise.resolve(new Response("{}", { status: 200 })),
) {
  const sent: Request[] = [];
  const logger: Logger = { error: vi.fn(), info: vi.fn(), warn: vi.fn() };
  const handler = createAnalyticsProxy({
    configuration: () => CONFIGURATION,
    fetch: (request) => {
      sent.push(request);
      return reply();
    },
    logger,
  });
  return { handler, logger, sent };
}

function relayRequest(pathAndQuery: string, init?: RequestInit) {
  return new Request(
    `https://campus.example${ANALYTICS_PROXY_PATH}${pathAndQuery}`,
    init,
  );
}

describe("createAnalyticsProxy", () => {
  it.each([
    [
      "/static/recorder.js",
      "https://eu-assets.i.posthog.com/static/recorder.js",
    ],
    [
      "/array/phc_project/config.js",
      "https://eu-assets.i.posthog.com/array/phc_project/config.js",
    ],
    [
      "/e?compression=gzip-js&ver=1",
      "https://eu.i.posthog.com/e/?compression=gzip-js&ver=1",
    ],
    ["/i/v0/e", "https://eu.i.posthog.com/i/v0/e/"],
    ["/flags/?v=2", "https://eu.i.posthog.com/flags/?v=2"],
  ])("forwards %s to %s", async (pathAndQuery, upstream) => {
    const { handler, sent } = proxyWith();

    await handler(relayRequest(pathAndQuery));

    expect(sent[0]!.url).toBe(upstream);
  });

  it("forwards nothing when analytics is off", async () => {
    const fetchUpstream = vi.fn();
    const handler = createAnalyticsProxy({
      configuration: () => undefined,
      fetch: fetchUpstream,
      logger: quietLogger,
    });

    const response = await handler(relayRequest("/e/", { method: "POST" }));

    expect(response.status).toBe(404);
    expect(fetchUpstream).not.toHaveBeenCalled();
  });

  it("answers 502 and logs once when PostHog cannot be reached", async () => {
    const { handler, logger } = proxyWith(() =>
      Promise.reject(new TypeError("fetch failed")),
    );

    const response = await handler(relayRequest("/e/", { method: "POST" }));

    expect(response.status).toBe(502);
    expect(logger.error).toHaveBeenCalledExactlyOnceWith(
      "analytics.proxy.failed",
      { errorName: "TypeError", method: "POST", status: 502 },
    );
  });

  it("answers 502 when PostHog does not begin to answer in time", async () => {
    const logger: Logger = { error: vi.fn(), info: vi.fn(), warn: vi.fn() };
    const handler = createAnalyticsProxy({
      configuration: () => CONFIGURATION,
      fetch: ({ signal }) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener("abort", () => reject(signal.reason));
        }),
      logger,
      timeoutMs: 5,
    });

    const response = await handler(relayRequest("/e/", { method: "POST" }));

    expect(response.status).toBe(502);
    expect(logger.error).toHaveBeenCalledExactlyOnceWith(
      "analytics.proxy.failed",
      { errorName: "TimeoutError", method: "POST", status: 502 },
    );
  });

  // The browser posts to the constant; the route only answers at its folder.
  it("is served by a route at the path the browser posts to", () => {
    const route = path.resolve(
      import.meta.dirname,
      "../../app",
      `.${ANALYTICS_PROXY_PATH}`,
      "[...path]/route.ts",
    );

    expect(existsSync(route)).toBe(true);
  });
});
