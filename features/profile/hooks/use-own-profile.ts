import { useQuery } from "@tanstack/react-query";

import { browserApi } from "@/core/api/client/browser";
import { loadedReadOptions } from "@/shared/lib/loaded-read-options";

import { readOwnProfile } from "../services/own-profile-api.adapter";

export const OWN_PROFILE_KEY = ["profile", "own"] as const;

// A loaded profile is fresh for five minutes, so opening the account menu
// again does not ask; a failed read is not kept, so the next open tries again.
export function useOwnProfile() {
  const query = useQuery({
    queryKey: OWN_PROFILE_KEY,
    queryFn: () => readOwnProfile(browserApi),
    ...loadedReadOptions(),
  });

  return query.data;
}
