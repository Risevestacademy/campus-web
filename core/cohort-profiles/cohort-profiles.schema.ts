import { z } from "zod";

import type { components } from "@/core/api/client";
import type { Simplify } from "@/core/api/schemas";

export type CohortProfile = Simplify<
  Pick<components["schemas"]["CohortProfileDto"], "id" | "displayName">
>;

const cohortProfileSchema = z.toZod<CohortProfile>()(
  z.object({
    id: z.string().min(1),
    displayName: z.string().nullable(),
  }),
);

// Each profile also carries a sprite; readers use only the id and name.
export function parseCohortProfiles(
  body: unknown,
): CohortProfile[] | undefined {
  return z.array(cohortProfileSchema).safeParse(body).data;
}
