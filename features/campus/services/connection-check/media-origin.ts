import {
  isLoopbackHost,
  isRailwayPrivate,
  type OriginRule,
  parseBareOrigin,
  readOptionalOrigin,
} from "@/shared/lib/parse-origin";

type MediaEnvironment = Readonly<Record<string, string | undefined>>;

const MEDIA_ORIGIN: OriginRule = {
  name: "NEXT_PUBLIC_MEDIA_URL",
  invalid: "NEXT_PUBLIC_MEDIA_URL must be a public WSS or loopback WS origin.",
  isAllowed: (url) =>
    !isRailwayPrivate(url) &&
    (url.protocol === "wss:" ||
      (url.protocol === "ws:" && isLoopbackHost(url))),
};

// Unset means this deployment has no media server: the check stays hidden.
export function readMediaOrigin(
  environment: MediaEnvironment,
): string | undefined {
  return readOptionalOrigin(environment.NEXT_PUBLIC_MEDIA_URL, MEDIA_ORIGIN)
    ?.origin;
}

export function pinMediaUrl(
  url: string,
  mediaOrigin: string,
): string | undefined {
  const origin = parseBareOrigin(url)?.origin;

  return origin === mediaOrigin ? origin : undefined;
}
