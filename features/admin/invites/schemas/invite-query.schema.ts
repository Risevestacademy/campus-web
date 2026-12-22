import { z } from "zod";

import {
  FIRST_PAGE,
  firstSearchParameters,
  pageNumberSchema,
  type SearchParams,
} from "@/shared/lib/search-params";

import type { InvitesQuery, InviteTab } from "../types/invite.types";

export const INVITE_TABS = [
  "pending",
  "accepted",
  "expired",
  "revoked",
] as const satisfies readonly InviteTab[];

const querySchema = z.object({
  status: z.enum(INVITE_TABS).catch("pending"),
  page: pageNumberSchema.catch(FIRST_PAGE),
});

export function parseInvitesQuery(params: SearchParams): InvitesQuery {
  const { status, page } = querySchema.parse(firstSearchParameters(params));
  return { tab: status, page };
}
