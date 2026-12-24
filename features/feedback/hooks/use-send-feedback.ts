import { useQueryClient } from "@tanstack/react-query";

import { browserApi } from "@/core/api/client/browser";
import { COHORT_PROFILES_KEY } from "@/core/cohort-profiles";
import { useOutcomeMutation } from "@/core/mutations";

import {
  type FeedbackSendInput,
  sendFeedback,
} from "../services/feedback-api.adapter";

export function useSendFeedback({
  onSent,
}: {
  onSent: (input: FeedbackSendInput) => void;
}) {
  const queryClient = useQueryClient();

  const { mutate, isPending, outcome, reset } = useOutcomeMutation({
    mutationFn: (input: FeedbackSendInput) => sendFeedback(browserApi, input),
    onOutcome: (sent, input) => {
      if (sent.kind === "sent") {
        onSent(input);
      } else if (sent.problem === "unknown-person") {
        // The person may have left; read the list again so they are gone.
        void queryClient.invalidateQueries({ queryKey: COHORT_PROFILES_KEY });
      }
    },
  });

  return {
    send: mutate,
    reset,
    isPending,
    problem: outcome?.kind === "problem" ? outcome.problem : undefined,
  };
}
