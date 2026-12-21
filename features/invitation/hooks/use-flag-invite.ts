import { browserApi } from "@/core/api/client/browser";
import { useOutcomeMutation } from "@/core/mutations";

import { flagInvite } from "../services/invite.service";
import type {
  ExplainedInviteProblem,
  InviteFlagging,
} from "../types/invite.types";

interface FlagInviteOptions {
  inviteId: string;
  onFlagged: () => void;
  // The invite can no longer be answered; the page explains why.
  onSettled: (problem: ExplainedInviteProblem) => void;
}

export function useFlagInvite({
  inviteId,
  onFlagged,
  onSettled,
}: FlagInviteOptions) {
  const { mutate, isPending, outcome, reset } = useOutcomeMutation({
    mutationFn: (message: string) =>
      flagInvite(browserApi, { message, inviteId }),
    onOutcome: (flagging: InviteFlagging) => {
      if (flagging.kind === "flagged") onFlagged();
      // "signed-out" never reaches here; naming it narrows the type.
      else if (
        flagging.problem !== "signed-out" &&
        flagging.problem !== "unavailable"
      ) {
        onSettled(flagging.problem);
      }
    },
  });

  return {
    send: mutate,
    isPending,
    // Nothing was recorded; the message stays in the field to send again.
    failed: outcome?.kind === "problem" && outcome.problem === "unavailable",
    reset,
  };
}
