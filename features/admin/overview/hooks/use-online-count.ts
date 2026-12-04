import { useQuery } from "@tanstack/react-query";

import { publicEnvironment } from "@/config/environment/public";
import { readWorldOnlineCountUrl } from "@/core/realtime/configuration";

import { readOnlineCount } from "../services/online-count";

// World allows each account 30 of these a minute.
const HALF_MINUTE = 30_000;

function addressOf(cohortId: string): string | undefined {
  try {
    return readWorldOnlineCountUrl(publicEnvironment, cohortId);
  } catch {
    return undefined;
  }
}

// Who is online, refreshed every half minute. Undefined while it loads or
// when world cannot say.
export function useOnlineCount(cohortId: string): number | undefined {
  const url = addressOf(cohortId);
  const { data } = useQuery({
    queryKey: ["admin", "online", cohortId],
    queryFn: ({ signal }) => readOnlineCount(url!, signal),
    enabled: url !== undefined,
    refetchInterval: HALF_MINUTE,
    staleTime: HALF_MINUTE,
    retry: false,
  });

  return data?.kind === "loaded" ? data.online : undefined;
}
