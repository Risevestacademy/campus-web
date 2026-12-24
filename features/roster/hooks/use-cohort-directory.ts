import { useCohortProfiles } from "@/core/cohort-profiles";

// The cached directory is not handed out while it is being refetched, while a
// refetch waits for the network, or after a refetch failed: whoever left
// meanwhile would still be listed Offline.
export function useCohortDirectory(cohortId: string) {
  const query = useCohortProfiles(cohortId);

  return query.status === "success" && query.fetchStatus === "idle"
    ? query.data
    : undefined;
}
