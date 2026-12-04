import { parseOnlineCount } from "../schemas/overview-figures.schema";

// World answers this itself, with the session cookie, so it is read from the
// browser and not through campus-api.
export async function readOnlineCount(
  url: string,
  signal?: AbortSignal,
): Promise<number | undefined> {
  try {
    const response = await fetch(url, { credentials: "include", signal });
    return response.ok ? parseOnlineCount(await response.json()) : undefined;
  } catch {
    return undefined;
  }
}
