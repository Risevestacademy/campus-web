import { skipToken, useQuery } from "@tanstack/react-query";

import { publicEnvironment } from "@/config/environment/public";
import { readWorldOnlineCountUrl } from "@/core/realtime/configuration";

import { readOnlineCount } from "../services/online-count.adapter";
import type { OnlineNow } from "../types/overview.types";

// World allows each account 30 of these a minute. A tab polls once every half
// minute, and not at all while it is hidden, so a few open tabs stay under it.
const HALF_MINUTE = 30_000;

function addressOf(cohortId: string): string | undefined {
  try {
    return readWorldOnlineCountUrl(publicEnvironment, cohortId);
  } catch {
    return undefined;
  }
}

// Who is online, refreshed every half minute until world refuses the account.
export function useOnlineCount(cohortId: string): OnlineNow {
  const url = addressOf(cohortId);
  const { data } = useQuery({
    queryKey: ["admin", "online", cohortId],
    queryFn: url ? ({ signal }) => readOnlineCount(url, signal) : skipToken,
    refetchInterval: (query) =>
      query.state.data?.kind === "unavailable" && query.state.data.refused
        ? false
        : HALF_MINUTE,
    staleTime: HALF_MINUTE,
    retry: false,
  });

  if (url === undefined) return { kind: "unavailable" };
  if (data === undefined) return { kind: "loading" };
  return data.kind === "loaded"
    ? { kind: "loaded", online: data.online }
    : { kind: "unavailable" };
}
