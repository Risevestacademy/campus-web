"use client";

import { useOnlineCount } from "../hooks/use-online-count";

export function OnlineNowValue({ cohortId }: { cohortId: string }) {
  const online = useOnlineCount(cohortId);

  return <>{online.kind === "loaded" ? online.online : "—"}</>;
}

// Under the count: how many are enrolled, or why there is no count.
export function OnlineNowCaption({
  cohortId,
  enrolled,
}: {
  cohortId: string;
  enrolled: number | undefined;
}) {
  const online = useOnlineCount(cohortId);

  if (online.kind === "unavailable")
    return <>Couldn&apos;t load who is online</>;
  return (
    <>{enrolled === undefined ? "in this cohort" : `of ${enrolled} enrolled`}</>
  );
}
