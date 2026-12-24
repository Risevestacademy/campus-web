import { useMutation } from "@tanstack/react-query";
import { useRef } from "react";

import { SIGN_IN_PATH } from "@/core/navigation";
import { replaceDocument } from "@/shared/lib/document-navigation";

// `kind` is never read here, but without a required member TypeScript rejects
// success outcomes such as `{ kind: "updated" }` as sharing no properties.
export interface Outcome {
  kind: string;
  problem?: string;
}

interface OutcomeMutationOptions<TVariables, TOutcome extends Outcome> {
  mutationFn: (variables: TVariables) => Promise<TOutcome>;
  // Every outcome but "signed-out", which always leaves for sign-in.
  onOutcome?: (outcome: TOutcome, variables: TVariables) => void;
}

export function useOutcomeMutation<TVariables, TOutcome extends Outcome>({
  mutationFn,
  onOutcome,
}: OutcomeMutationOptions<TVariables, TOutcome>) {
  const inFlight = useRef(false);

  const mutation = useMutation({
    mutationFn,
    // A retried request whose first response was lost can repeat the change
    // (a second record, a second message) or answer 409 for the first one.
    retry: false,
    onSuccess: (outcome, variables) => {
      if (outcome.problem === "signed-out") replaceDocument(SIGN_IN_PATH);
      else onOutcome?.(outcome, variables);
    },
    onSettled: () => {
      inFlight.current = false;
    },
  });

  // Set on the press itself: the disabled state lands a render later, after a
  // double-click's second press.
  function mutate(variables: TVariables) {
    if (inFlight.current) return;
    inFlight.current = true;
    mutation.reset();
    mutation.mutate(variables);
  }

  return {
    mutate,
    isPending: mutation.isPending,
    outcome: mutation.data,
    reset: mutation.reset,
  };
}
