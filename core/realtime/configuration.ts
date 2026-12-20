// Relative, with .ts: `pnpm world:types` runs this file in plain Node.
import {
  isLoopbackHttp,
  isRailwayPrivate,
  type OriginRule,
  readRequiredOrigin,
} from "../../shared/lib/parse-origin.ts";

type WorldEnvironment = Readonly<Record<string, string | undefined>>;

const WORLD_ORIGIN: OriginRule = {
  name: "NEXT_PUBLIC_WORLD_URL",
  invalid:
    "NEXT_PUBLIC_WORLD_URL must be a public HTTPS or loopback HTTP origin.",
  // The browser opens the socket, so a Railway private host is unreachable.
  isAllowed: (url) =>
    !isRailwayPrivate(url) &&
    (url.protocol === "https:" || isLoopbackHttp(url)),
};

export function readWorldOrigin(environment: WorldEnvironment): string {
  return readRequiredOrigin(environment.NEXT_PUBLIC_WORLD_URL, WORLD_ORIGIN)
    .origin;
}

export function readWorldSchemaUrl(environment: WorldEnvironment): string {
  return new URL("/schema.json", readWorldOrigin(environment)).href;
}

export function readWorldSocketUrl(
  environment: WorldEnvironment,
  cohortId: string,
): string {
  const url = new URL("/socket", readWorldOrigin(environment));
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  url.searchParams.set("cohortId", cohortId);
  return url.href;
}

// World's count of who is online in one cohort, for an admin's dashboard.
export function readWorldOnlineCountUrl(
  environment: WorldEnvironment,
  cohortId: string,
): string {
  const url = new URL("/admin/online", readWorldOrigin(environment));
  url.searchParams.set("cohortId", cohortId);
  return url.href;
}
