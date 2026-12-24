// Relative, with .ts: `pnpm api:types` runs this file in plain Node.
import {
  isLoopbackHttp,
  isRailwayPrivate,
  type OriginRule,
  readRequiredOrigin,
} from "../../../shared/lib/parse-origin.ts";

type ApiEnvironment = Readonly<Record<string, string | undefined>>;

const API_ORIGIN: OriginRule = {
  name: "API_BASE_URL",
  invalid:
    "API_BASE_URL must be an HTTPS, loopback HTTP, or Railway private HTTP origin.",
  isAllowed: (url) =>
    url.protocol === "https:" ||
    isLoopbackHttp(url) ||
    (url.protocol === "http:" && isRailwayPrivate(url)),
};

export function readApiBaseUrl(
  environment: ApiEnvironment = process.env,
): string {
  return readRequiredOrigin(environment.API_BASE_URL, API_ORIGIN).origin;
}

export function readOpenApiUrl(
  environment: ApiEnvironment = process.env,
): string {
  return new URL("/docs-json", readApiBaseUrl(environment)).href;
}
