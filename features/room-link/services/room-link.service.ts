import "server-only";

import { getServerApi } from "@/core/api/client/server";

import {
  requestRoomLinkEntry,
  type RoomLinkEntryRead,
} from "./room-link-api.adapter";

// Entering checks the caller's place in the link's cohort, so it goes out
// with their session through the default server client.
export async function enterRoomLink(code: string): Promise<RoomLinkEntryRead> {
  return requestRoomLinkEntry(await getServerApi(), code);
}
