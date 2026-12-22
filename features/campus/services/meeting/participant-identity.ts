import type { Participant } from "@/core/presence";
import { avatarToneOf, initialOf } from "@/shared/lib/avatar";
import { nameOf } from "@/shared/lib/person-name";

import type { MeetingParticipant } from "../../types/active-campus.types";

export function meetingParticipantOf({
  userId,
  displayName,
}: Participant): MeetingParticipant {
  const name = nameOf(displayName);
  return {
    id: userId,
    initial: initialOf(name),
    name,
    avatarClassName: avatarToneOf(userId),
  };
}
