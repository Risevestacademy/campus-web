import { useRouter } from "next/navigation";

import { type Outcome, useOutcomeMutation } from "@/core/mutations";

interface AdminMutationOutcome<TProblem extends string> extends Outcome {
  problem?: TProblem;
}

interface AdminMutationOptions<
  TVariables,
  TProblem extends string,
  TOutcome extends AdminMutationOutcome<TProblem>,
> {
  mutationFn: (variables: TVariables) => Promise<TOutcome>;
  // The outcome is the one the request returned, so a caller reads what it
  // needs from it instead of keeping a copy on the side.
  onSucceeded: (variables: TVariables, outcome: TOutcome) => void;
  // A function lets an outcome opt out, for one that must leave the page as it
  // is, such as a popup still holding work the user has to retry.
  refreshAfterSuccess?: boolean | ((outcome: TOutcome) => boolean);
}

export function useAdminMutation<
  TVariables,
  TProblem extends string,
  TOutcome extends AdminMutationOutcome<TProblem> =
    AdminMutationOutcome<TProblem>,
>({
  mutationFn,
  onSucceeded,
  refreshAfterSuccess = true,
}: AdminMutationOptions<TVariables, TProblem, TOutcome>) {
  const router = useRouter();

  const { outcome, ...controls } = useOutcomeMutation({
    mutationFn,
    onOutcome: (settled: TOutcome, variables: TVariables) => {
      if (settled.problem) return;

      onSucceeded(variables, settled);
      const refresh =
        typeof refreshAfterSuccess === "function"
          ? refreshAfterSuccess(settled)
          : refreshAfterSuccess;
      if (refresh) router.refresh();
    },
  });

  return { ...controls, problem: outcome?.problem };
}
