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

interface StreamingRequestInit extends RequestInit {
  duplex: "half";
}

export interface AnalyticsProxyOptions {
  configuration: () => AnalyticsConfiguration | undefined;
  fetch?: (request: Request) => Promise<Response>;
  logger: Logger;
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

// The path only chooses a path on one of two pinned origins, so no request can
// reach another host.
function upstreamUrl(
  request: Request,
  configuration: AnalyticsConfiguration,
): URL {
  const incoming = new URL(request.url);
  const path = incoming.pathname.slice(ANALYTICS_PROXY_PATH.length);
  const isAsset = ASSET_ROOTS.has(path.split("/")[1] ?? "");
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

export function createAnalyticsProxy(options: AnalyticsProxyOptions) {
  const fetchUpstream = options.fetch ?? ((request: Request) => fetch(request));

  return async function handleAnalyticsRequest(
    request: Request,
  ): Promise<Response> {
    const configuration = options.configuration();

    if (!configuration) {
      return new Response(null, { status: 404 });
    }

    try {
      const init: StreamingRequestInit = {
        body: request.method === "POST" ? request.body : undefined,
        duplex: "half",
        headers: upstreamHeaders(request),
        method: request.method,
        signal: request.signal,
      };
      const response = await fetchUpstream(
        new Request(upstreamUrl(request, configuration), init),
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
