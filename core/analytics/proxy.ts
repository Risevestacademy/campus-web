import "server-only";

import {
  CLIENT_ADDRESS_HEADER,
  readClientAddress,
} from "@/core/api/client/client-address";
import type { Logger } from "@/core/observability";

import type { AnalyticsConfiguration } from "./configuration";
import { errorName } from "./error-name";
import { ANALYTICS_PROXY_PATH } from "./proxy-path";

// What PostHog needs to read a capture; never cookies or credentials.
const REQUEST_HEADERS = [
  "accept",
  "content-encoding",
  "content-type",
  "user-agent",
];
// fetch has already decoded the body, so content-encoding stays behind.
const RESPONSE_HEADERS = [
  "cache-control",
  "content-type",
  "etag",
  "expires",
  "last-modified",
];
const ASSET_ROOTS = new Set(["array", "static"]);
// Every path the SDK calls with this configuration: plain segments under a
// capture, config or script root. Recordings (/s/) and surveys (/api/) are
// off; turning one on means adding its root here.
const RELAY_PATH = /^\/(array|e|flags|i|static)(?:\/[\w.-]+)*\/?$/;
const UPSTREAM_TIMEOUT_MS = 10_000;

interface StreamingRequestInit extends RequestInit {
  duplex: "half";
}

export interface AnalyticsProxyOptions {
  configuration: () => AnalyticsConfiguration | undefined;
  fetch?: (request: Request) => Promise<Response>;
  logger: Logger;
  timeoutMs?: number;
}

function copyHeaders(source: Headers, names: readonly string[]): Headers {
  const headers = new Headers();

  for (const name of names) {
    const value = source.get(name);

    if (value) {
      headers.set(name, value);
    }
  }

  return headers;
}

// The path only chooses a listed path on one of two pinned origins, so no
// request can reach another host or another PostHog route.
function upstreamUrl(
  request: Request,
  configuration: AnalyticsConfiguration,
): URL | undefined {
  const incoming = new URL(request.url);
  const path = incoming.pathname.slice(ANALYTICS_PROXY_PATH.length);
  const root = RELAY_PATH.exec(path)?.[1];

  if (!root) {
    return undefined;
  }

  const isAsset = ASSET_ROOTS.has(root);
  const upstream = new URL(
    isAsset ? configuration.assetsHost : configuration.host,
  );

  // Next answers /relay/e/ with a 308 to /relay/e before this runs, and
  // PostHog's API paths end in "/", so the slash goes back on.
  upstream.pathname = isAsset || path.endsWith("/") ? path : `${path}/`;
  upstream.search = incoming.search;
  return upstream;
}

function upstreamHeaders(request: Request): Headers {
  const headers = copyHeaders(request.headers, REQUEST_HEADERS);
  const clientAddress = readClientAddress(request.headers);

  // PostHog reads the member's location from it; a client-sent one is dropped.
  if (clientAddress) {
    headers.set(CLIENT_ADDRESS_HEADER, clientAddress);
  }

  return headers;
}

// Bounds the wait for PostHog's answer to begin. The body that follows is not
// cut short, so a slow download of a script still completes.
function answerDeadline(timeoutMs: number) {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(new DOMException("No answer in time.", "TimeoutError"));
  }, timeoutMs);

  return { clear: () => clearTimeout(timer), signal: controller.signal };
}

export function createAnalyticsProxy(options: AnalyticsProxyOptions) {
  const fetchUpstream = options.fetch ?? ((request: Request) => fetch(request));
  const timeoutMs = options.timeoutMs ?? UPSTREAM_TIMEOUT_MS;

  return async function handleAnalyticsRequest(
    request: Request,
  ): Promise<Response> {
    const configuration = options.configuration();

    if (!configuration) {
      return new Response(null, { status: 404 });
    }

    const url = upstreamUrl(request, configuration);

    if (!url) {
      options.logger.warn("analytics.proxy.refused", {
        method: request.method,
        status: 404,
      });
      return new Response(null, { status: 404 });
    }

    const deadline = answerDeadline(timeoutMs);

    try {
      const init: StreamingRequestInit = {
        body: request.method === "POST" ? request.body : undefined,
        duplex: "half",
        headers: upstreamHeaders(request),
        method: request.method,
        // A redirect is answered as it is: following one could fetch a host
        // that is not pinned.
        redirect: "manual",
        signal: AbortSignal.any([request.signal, deadline.signal]),
      };
      const response = await fetchUpstream(new Request(url, init)).finally(
        deadline.clear,
      );

      return new Response(response.body, {
        headers: copyHeaders(response.headers, RESPONSE_HEADERS),
        status: response.status,
      });
    } catch (error) {
      options.logger.error("analytics.proxy.failed", {
        errorName: errorName(error),
        method: request.method,
        status: 502,
      });
      return new Response(null, { status: 502 });
    }
  };
}
