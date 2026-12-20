import { z } from "zod";

import type { components } from "@/core/api/client";
import type { Simplify } from "@/core/api/schemas";
import { parseForm } from "@/shared/lib/forms";

import { trackSummarySchema } from "../../tracks/schemas/track.schema";
import type { TrackSummary } from "../../tracks/types/track.types";
import type {
  CohortTrackAssociation,
  CohortTrackCollection,
} from "../types/cohort-track.types";

type CohortTrackDetail = Simplify<
  Pick<
    components["schemas"]["CohortDetailResponseDto"],
    "id" | "name" | "code"
  > & { tracks: CohortTrackAssociation[] }
>;

const cohortTrackCollectionSchema = z.toZod<CohortTrackDetail>()(
  z.object({
    id: z.string().min(1),
    name: z.string(),
    code: z.string(),
    tracks: z.array(
      z.object({ id: z.string().min(1), track: trackSummarySchema }),
    ),
  }),
);

export function parseCohortTrackCollection(
  body: unknown,
): CohortTrackCollection | undefined {
  const parsed = cohortTrackCollectionSchema.safeParse(body);
  if (!parsed.success) return undefined;

  const { tracks, ...cohort } = parsed.data;
  return { cohort, tracks };
}

const trackChoiceSchema = z.object({ trackId: z.string().min(1) });

export function readTrackChoice(
  form: FormData,
  tracks: readonly TrackSummary[],
): TrackSummary | undefined {
  const read = parseForm(trackChoiceSchema, form);
  if (read.kind !== "valid") return undefined;
  return tracks.find((track) => track.id === read.data.trackId);
}
