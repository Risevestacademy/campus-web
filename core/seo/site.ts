import { publicEnvironment } from "@/config/environment/public";
import {
  isLoopbackHttp,
  isRailwayPrivate,
  type OriginRule,
  readOptionalOrigin,
} from "@/shared/lib/parse-origin";

type SiteEnvironment = Readonly<Record<string, string | undefined>>;

export const SITE_NAME = "Campus by Rise";
export const SITE_DESCRIPTION =
  "A persistent digital campus for learning, collaboration, and community at Rise.";

const SITE_ORIGIN: OriginRule = {
  name: "NEXT_PUBLIC_SITE_URL",
  invalid:
    "NEXT_PUBLIC_SITE_URL must be a public HTTPS or loopback HTTP origin.",
  isAllowed: (url) =>
    (url.protocol === "https:" && !isRailwayPrivate(url)) ||
    isLoopbackHttp(url),
};

// Unset means this deployment is not the public site, so search engines are
// kept out. A malformed value throws: silently treating it as unset would
// deindex production.
export function parseSiteOrigin(environment: SiteEnvironment): URL | undefined {
  return readOptionalOrigin(environment.NEXT_PUBLIC_SITE_URL, SITE_ORIGIN);
}

export function readSiteOrigin(): URL | undefined {
  return parseSiteOrigin(publicEnvironment);
}
