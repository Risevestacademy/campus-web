import { z } from "zod";

import type { components } from "@/core/api/client";
import type { Simplify } from "@/core/api/schemas";

// What a walk needs of an entry: whose world to ask, and where to walk. The
// title, window and pass state are campus-api's and world's to act on.
export type RoomEntry = Simplify<
  Pick<components["schemas"]["RoomLinkEntryDto"], "cohortId" | "spaceKey">
>;

const roomEntrySchema = z.toZod<RoomEntry>()(
  z.object({
    cohortId: z.string().min(1).max(64),
    spaceKey: z.string().min(1).max(64),
  }),
);

export function parseRoomEntry(value: unknown): RoomEntry | undefined {
  const parsed = roomEntrySchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}
