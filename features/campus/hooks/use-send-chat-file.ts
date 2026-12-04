import { useSyncExternalStore } from "react";
import { useStore } from "zustand";

import { presenceFor } from "@/core/presence";

import {
  cancelFileSend,
  getFileSend,
  sendChatFile,
  setFileProblem,
  subscribeToFileSends,
} from "../store/chat-file-send-store";

// The composer's view of the file being sent, which outlives it.
export function useSendChatFile(cohortId: string) {
  const spaceId = useStore(
    presenceFor(cohortId),
    (presence) => presence.spaceId,
  );
  const { activity, problem } = useSyncExternalStore(
    subscribeToFileSends,
    () => getFileSend(cohortId),
    () => getFileSend(cohortId),
  );

  return {
    activity,
    // Files go where a call is held; the corridors hold none.
    canAttach: spaceId !== null,
    cancel: () => cancelFileSend(cohortId),
    clearProblem: () => setFileProblem(cohortId),
    problem,
    refuse: (message: string) => setFileProblem(cohortId, message),
    sendFile: (file: File) => sendChatFile(cohortId, file),
  };
}
