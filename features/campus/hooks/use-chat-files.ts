import { useMemo } from "react";

import { selectChatFiles } from "../services/chat/chat-files";
import { useChatMessages } from "./use-chat-messages";

export function useChatFiles(cohortId: string) {
  const { messages } = useChatMessages(cohortId);

  return useMemo(() => selectChatFiles(messages), [messages]);
}
