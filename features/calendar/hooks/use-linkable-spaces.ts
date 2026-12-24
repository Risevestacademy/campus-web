import { useQuery } from "@tanstack/react-query";

import { browserApi } from "@/core/api/client/browser";
import { loadedReadOptions } from "@/shared/lib/loaded-read-options";

import { readLinkableSpaces } from "../services/room-link-api.adapter";

// The spaces an admin may choose for a link, read only once the dialog is
// open. A failed read is not kept, so reopening asks again.
export function useLinkableSpaces(enabled: boolean) {
  return useQuery({
    queryKey: ["calendar", "linkable-spaces"],
    queryFn: ({ signal }) => readLinkableSpaces(browserApi, signal),
    enabled,
    ...loadedReadOptions(),
  });
}
