import { useMutation } from "@tanstack/react-query";
import { useRef } from "react";

import { ANALYTICS_EVENTS } from "@/core/analytics";
import { captureBrowserAnalyticsEvent } from "@/core/analytics/client";
import { browserApi } from "@/core/api/client/browser";
import { INVITE_DECLINED_PATH, SIGN_IN_PATH } from "@/core/navigation";
import { replaceDocument } from "@/shared/lib/document-navigation";
import { toast } from "@/shared/ui/toast";

import { acceptInvite, declineInvite } from "../services/invite.service";
import type {
  ExplainedInviteProblem,
  InviteAcceptance,
  InviteDecision,
  InviteDeclining,
} from "../types/invite.types";

type InviteAnswer = InviteAcceptance | InviteDeclining;

const SEND_ANSWER = { accept: acceptInvite, decline: declineInvite } as const;

const UNAVAILABLE_TITLE: Readonly<Record<InviteDecision, string>> = {
  accept: "We couldn't accept your invitation",
  decline: "We couldn't decline your invitation",
};

function enterCampus(destination: string) {
  captureBrowserAnalyticsEvent(ANALYTICS_EVENTS.AUTH_VERIFICATION_COMPLETED, {
    verification_type: "invite",
  });
  replaceDocument(destination);
}

function leaveInvitation() {
  captureBrowserAnalyticsEvent(ANALYTICS_EVENTS.INVITATION_DECLINED, {});
  replaceDocument(INVITE_DECLINED_PATH);
}

function explainUnavailable(decision: InviteDecision) {
  toast.add({
    title: UNAVAILABLE_TITLE[decision],
    description: "Nothing has changed. Check your connection and try again.",
    type: "error",
  });
}

// A full load after answering: the proxy has just swapped or cleared the
// provisional cookie, and the server must read the new session.
function settle(outcome: InviteAnswer, decision: InviteDecision) {
  if (outcome.kind === "accepted") enterCampus(outcome.destination);
  else if (outcome.kind === "declined") leaveInvitation();
  else if (outcome.problem === "signed-out") replaceDocument(SIGN_IN_PATH);
  else if (outcome.problem === "unavailable") explainUnavailable(decision);
}

function explainedProblem(
  outcome: InviteAnswer | undefined,
): ExplainedInviteProblem | undefined {
  if (outcome?.kind !== "problem") return undefined;
  const { problem } = outcome;
  return problem === "signed-out" || problem === "unavailable"
    ? undefined
    : problem;
}

function isAnswered(outcome: InviteAnswer | undefined) {
  return outcome !== undefined && outcome.kind !== "problem";
}

export function useInviteDecision(inviteId: string) {
  // Set on the click itself: the disabled state lands a render later, after a
  // double-click's second press. An answer the backend took keeps it set.
  const answerSent = useRef(false);

  // Never retried: a lost response is indistinguishable from an answer, and a
  // second answer to a settled invite is a 409, not a recovery.
  const mutation = useMutation({
    mutationFn: (answer: InviteDecision): Promise<InviteAnswer> =>
      SEND_ANSWER[answer](browserApi, inviteId),
    retry: false,
    onSuccess: settle,
    onSettled: (outcome) => {
      answerSent.current = isAnswered(outcome);
    },
  });

  function answer(choice: InviteDecision) {
    if (answerSent.current) return;
    answerSent.current = true;
    mutation.mutate(choice);
  }

  return {
    accept: () => answer("accept"),
    decline: () => answer("decline"),
    // Stays set while the browser loads the next page.
    answering:
      mutation.isPending || isAnswered(mutation.data)
        ? mutation.variables
        : undefined,
    problem: explainedProblem(mutation.data),
  };
}
