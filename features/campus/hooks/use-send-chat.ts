import type { ChatAttachment } from "@/core/realtime";

import { sayLine, type SendOutcome } from "../services/chat/send-line";

export function useSendChat(cohortId: string) {
  function send(text: string, attachment?: ChatAttachment): SendOutcome {
    return sayLine(cohortId, text, attachment);
  }

  return { send };
}
