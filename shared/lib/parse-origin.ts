import * as z from "zod";

const LOOPBACK_HOSTNAMES = ["localhost", "127.0.0.1", "[::1]"];
const RAILWAY_PRIVATE_SUFFIX = ".railway.internal";

export function parseBareOrigin(value: string): URL | undefined {
  let url: URL;

  try {
    url = new URL(value);
  } catch {
    return undefined;
  }

  const isBareOrigin =
    !url.username &&
    !url.password &&
    url.pathname === "/" &&
    !url.search &&
    !url.hash;

  return isBareOrigin ? url : undefined;
}

export function isLoopbackHost(url: URL): boolean {
  return LOOPBACK_HOSTNAMES.includes(url.hostname);
}

export function isLoopbackHttp(url: URL): boolean {
  return url.protocol === "http:" && isLoopbackHost(url);
}

// URL keeps a trailing dot, and "host.railway.internal." resolves the same.
export function isRailwayPrivate(url: URL): boolean {
  return url.hostname.replace(/\.$/, "").endsWith(RAILWAY_PRIVATE_SUFFIX);
}

export interface OriginRule {
  readonly name: string;
  readonly invalid: string;
  readonly isAllowed: (url: URL) => boolean;
}

// Blank reads as unset, so an empty Railway variable behaves like a missing one.
function originSchema({ invalid, isAllowed }: OriginRule) {
  return z
    .string()
    .trim()
    .optional()
    .transform((value, context) => {
      if (!value) return undefined;
      const url = parseBareOrigin(value);
      if (url && isAllowed(url)) return url;
      context.addIssue({ code: "custom", message: invalid });
      return z.NEVER;
    });
}

export function readOptionalOrigin(
  value: string | undefined,
  rule: OriginRule,
): URL | undefined {
  const parsed = originSchema(rule).safeParse(value);
  if (!parsed.success) throw new Error(rule.invalid);
  return parsed.data;
}

export function readRequiredOrigin(
  value: string | undefined,
  rule: OriginRule,
): URL {
  const url = readOptionalOrigin(value, rule);
  if (!url) throw new Error(`${rule.name} is required.`);
  return url;
}
