import { useQuery } from "@tanstack/react-query";

import { browserApi } from "@/core/api/client/browser";
import { loadedReadOptions } from "@/shared/lib/loaded-read-options";

import { readMemberProfile } from "../services/member-profile-api.adapter";

export function memberProfileKey(userId: string) {
  return ["profile", "member", userId] as const;
}

// As the member's own profile: a loaded card is fresh for five minutes, and a
// failed read is not kept, so opening the card again tries again.
export function useMemberProfile(userId: string) {
  const query = useQuery({
    queryKey: memberProfileKey(userId),
    queryFn: () => readMemberProfile(browserApi, userId),
    ...loadedReadOptions(),
  });

  return query.data;
}
