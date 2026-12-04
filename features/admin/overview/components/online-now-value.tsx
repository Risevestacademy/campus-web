"use client";

import { useOnlineCount } from "../hooks/use-online-count";

export function OnlineNowValue({ cohortId }: { cohortId: string }) {
  const online = useOnlineCount(cohortId);

  return <>{online === undefined ? "—" : online}</>;
}
