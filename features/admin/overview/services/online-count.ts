import { parseOnlineCount } from "../schemas/overview-figures.schema";
import type { OnlineCountRead } from "../types/overview.types";

// World answers this itself, with the session cookie, so it is read from the
// browser and not through campus-api.
export async function readOnlineCount(
  url: string,
  signal?: AbortSignal,
): Promise<OnlineCountRead> {
  try {
    const response = await fetch(url, { credentials: "include", signal });
    const online = response.ok
      ? parseOnlineCount(await response.json())
      : undefined;
    return online === undefined
      ? { kind: "unavailable" }
      : { kind: "loaded", online };
  } catch {
    return { kind: "unavailable" };
  }
}
