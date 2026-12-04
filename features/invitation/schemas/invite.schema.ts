import { z } from "zod";

import type { components } from "@/core/api/client";
import {
  cohortRoleSchema,
  type Simplify,
  systemRoleSchema,
} from "@/core/api/schemas";

import type { InvitePreview, PendingInvite } from "../types/invite.types";

const namedSchema = z.object({ name: z.string() });
const optionalNameSchema = z.string().nullish();

const invitePreviewSchema = z.toZod<InvitePreview>()(
  z.object({
    cohort: namedSchema.nullable(),
    track: namedSchema.nullable(),
    cohortRole: cohortRoleSchema.nullish(),
    systemRole: systemRoleSchema,
    invitedBy: z.object({
      firstName: optionalNameSchema,
      lastName: optionalNameSchema,
    }),
  }),
);

const pendingInviteSchema = z.toZod<PendingInvite>()(
  z.object({
    id: z.string().min(1),
    cohort: namedSchema.nullable(),
    track: namedSchema.nullable(),
    cohortRole: cohortRoleSchema.nullish(),
    systemRole: systemRoleSchema,
    flaggedAt: z.string().nullish(),
    user: z.object({
      email: z.string().min(1),
      displayName: optionalNameSchema,
      firstName: optionalNameSchema,
      lastName: optionalNameSchema,
    }),
  }),
);

const flaggedSchema = z.toZod<
  Simplify<Pick<components["schemas"]["InviteFlagResponseDto"], "flaggedAt">>
>()(z.object({ flaggedAt: z.string().min(1) }));

type InviteDecisionDto = components["schemas"]["InviteDecisionResponseDto"];

const acceptedSchema = z.toZod<{
  status: Extract<InviteDecisionDto["status"], "accepted">;
  membership?: Simplify<
    Pick<components["schemas"]["MembershipGrantedDto"], "cohortId">
  > | null;
}>()(
  z.object({
    status: z.literal("accepted"),
    membership: z.object({ cohortId: z.string().min(1) }).nullish(),
  }),
);

const declinedSchema = z.toZod<{
  status: Extract<InviteDecisionDto["status"], "declined">;
}>()(z.object({ status: z.literal("declined") }));

export function parseInvitePreview(value: unknown): InvitePreview | undefined {
  return invitePreviewSchema.safeParse(value).data;
}

export function parsePendingInvite(value: unknown): PendingInvite | undefined {
  return pendingInviteSchema.safeParse(value).data;
}

// The accepted cohort, or null for an invite that grants no cohort place.
export function parseAcceptedCohort(value: unknown): string | null | undefined {
  const parsed = acceptedSchema.safeParse(value);
  if (!parsed.success) return undefined;
  return parsed.data.membership?.cohortId ?? null;
}

// Only that the invite closed is read.
export function parseDeclined(value: unknown): "declined" | undefined {
  return declinedSchema.safeParse(value).data?.status;
}

// When the flag was recorded; only its presence is read.
export function parseFlaggedAt(value: unknown): string | undefined {
  return flaggedSchema.safeParse(value).data?.flaggedAt;
}
