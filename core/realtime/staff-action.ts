import type { Player } from "./generated/world-protocol";
import type { StaffActionMessage } from "./server-message.schema";

/**
 * Where World put you when staff removed you from a space. Null for a mute,
 * for an action on somebody else (the staff member hears it too), or when
 * World named no tile.
 */
export function ownRemovalPosition(
  message: Pick<StaffActionMessage, "action" | "userId" | "player">,
  selfId: string | null,
): Player | null {
  if (message.action !== "removed" || message.userId !== selfId) return null;
  return message.player;
}
