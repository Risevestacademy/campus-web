import type { ApiClient } from "@/core/api/client";

import { parseRoomEntry, type RoomEntry } from "../schemas/room-entry.schema";

export type RoomEntryRead =
  | ({ kind: "entered" } & RoomEntry)
  // Revoked, never set up, or not the caller's: campus-api says the same.
  | { kind: "unusable" }
  | { kind: "unavailable" };

// Entering gives the caller a pass into the space while its event is open, so
// it comes before the walk.
export async function enterRoom(
  api: ApiClient,
  code: string,
): Promise<RoomEntryRead> {
  try {
    const { data, response } = await api.POST("/v1/room-links/{code}/enter", {
      params: { path: { code } },
    });
    if (response.status === 400 || response.status === 404) {
      return { kind: "unusable" };
    }

    const entry = response.ok ? parseRoomEntry(data) : undefined;
    return entry ? { kind: "entered", ...entry } : { kind: "unavailable" };
  } catch {
    return { kind: "unavailable" };
  }
}
