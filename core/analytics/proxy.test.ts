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
  it("sends PostHog only the capture headers and the edge's member address", async () => {
    const { handler, sent } = proxyWith();

    await handler(
      relayRequest("/e/", {
        method: "POST",
        body: "payload",
        headers: {
          accept: "*/*",
          authorization: "Bearer campus-access",
          "content-encoding": "gzip",
          "content-type": "text/plain",
          cookie: "campus_session=secret; campus_refresh=secret",
          origin: "https://campus.example",
          referer: "https://campus.example/campus/c-1",
          "user-agent": "Browser/1.0",
          "x-forwarded-for": "6.6.6.6",
          "x-real-ip": "203.0.113.7",
        },
      }),
    );

    expect(Object.fromEntries(sent[0]!.headers)).toEqual({
      accept: "*/*",
      "content-encoding": "gzip",
      "content-type": "text/plain",
      "user-agent": "Browser/1.0",
      "x-forwarded-for": "203.0.113.7",
    });
    expect(await sent[0]!.text()).toBe("payload");
  });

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

  it("answers with PostHog's status and only its caching and type headers", async () => {
    const { handler } = proxyWith(() =>
      Promise.resolve(
        new Response("{}", {
          status: 200,
          headers: {
            "cache-control": "public, max-age=300",
            "content-type": "application/json",
            "set-cookie": "ph_session=1; Path=/",
          },
        }),
      ),
    );

    const response = await handler(relayRequest("/array/phc_project/config"));

    expect(response.status).toBe(200);
    expect(Object.fromEntries(response.headers)).toEqual({
      "cache-control": "public, max-age=300",
      "content-type": "application/json",
    });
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
