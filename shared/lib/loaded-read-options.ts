const FIVE_MINUTES = 5 * 60_000;

// A loaded read stays fresh for `freshForMs`, so reopening a panel does not
// ask again; an unavailable one is not kept, so the next mount asks again. No
// retry: each reader shows its own notice.
export function loadedReadOptions(freshForMs = FIVE_MINUTES) {
  return {
    staleTime: (query: { state: { data?: { kind: string } } }) =>
      query.state.data?.kind === "loaded" ? freshForMs : 0,
    retry: false,
  } as const;
}
