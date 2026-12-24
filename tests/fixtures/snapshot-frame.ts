import type { SnapshotMessage } from "@/core/realtime";

const MAP = { id: "campus", version: "v1", width: 60, height: 40 };

// A snapshot with only what a test names; a new snapshot field is added here.
export function snapshotFrame(
  frame: Partial<Omit<SnapshotMessage, "type">> = {},
): SnapshotMessage {
  return { type: "snapshot", map: MAP, players: [], spaces: [], ...frame };
}
