import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { browserApi } from "@/core/api/client/browser";
import { useOutcomeMutation } from "@/core/mutations";
import { toast } from "@/shared/ui/toast";

import { saveOwnProfile } from "../services/own-profile-api.adapter";
import type { OwnProfileRead, ProfilePatch } from "../types";
import { OWN_PROFILE_KEY } from "./use-own-profile";

export function useSaveOwnProfile({ onSaved }: { onSaved: () => void }) {
  const queryClient = useQueryClient();
  const router = useRouter();

  const { mutate, isPending, outcome, reset } = useOutcomeMutation({
    mutationFn: (changes: ProfilePatch) => saveOwnProfile(browserApi, changes),
    onOutcome: (saved) => {
      if (saved.kind !== "saved") return;

      const read: OwnProfileRead = { kind: "loaded", profile: saved.profile };
      queryClient.setQueryData(OWN_PROFILE_KEY, read);
      toast.add({ title: "Profile saved", type: "success" });
      // The rail and dock draw the member from the session the route
      // layout read, so a new name shows once the layout reads it again.
      router.refresh();
      onSaved();
    },
  });

  return {
    save: mutate,
    reset,
    isPending,
    problem: outcome?.kind === "problem" ? outcome.problem : undefined,
  };
}
