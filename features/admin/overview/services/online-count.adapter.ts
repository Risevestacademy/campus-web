import { parseOnlineCount } from "../schemas/overview-figures.schema";
import type { OnlineCountRead } from "../types/overview.types";

const REFUSED = { kind: "unavailable", refused: true } as const;
const FAILED = { kind: "unavailable", refused: false } as const;

// World answers this itself, with the session cookie, so it is read from the
// browser and not through campus-api.
export async function readOnlineCount(
  url: string,
  signal?: AbortSignal,
): Promise<OnlineCountRead> {
  try {
    const response = await fetch(url, { credentials: "include", signal });
    // Signed out, or not an admin: asking again changes nothing.
    if (response.status === 401 || response.status === 403) return REFUSED;
    const online = response.ok
      ? parseOnlineCount(await response.json())
      : undefined;
    return online === undefined ? FAILED : { kind: "loaded", online };
  } catch {
    return FAILED;
  }
}
