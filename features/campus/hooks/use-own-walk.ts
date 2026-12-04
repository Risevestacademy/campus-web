import { useStore } from "zustand";

import { presenceFor } from "@/core/presence";
import { movementFor } from "@/core/realtime";

export function useOwnWalk(cohortId: string) {
  const walking = useStore(presenceFor(cohortId), (state) => state.walking);

  return {
    walking,
    stop: () => movementFor(cohortId).sendStopWalking(),
  };
}
