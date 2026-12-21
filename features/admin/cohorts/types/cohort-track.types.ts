import type { components } from "@/core/api/client";
import type { Simplify } from "@/core/api/schemas";

import type { RecordProblem } from "../../record-problem";
import type { TrackSummary } from "../../tracks/types/track.types";

type Schemas = components["schemas"];

export type CohortTrackAssociation = Simplify<
  Pick<Schemas["CohortTrackResponseDto"], "id"> & { track: TrackSummary }
>;

export interface CohortTrackCollection {
  cohort: Pick<Schemas["CohortDetailResponseDto"], "id" | "name" | "code">;
  tracks: CohortTrackAssociation[];
}

export type CohortTrackRead =
  | ({ kind: "loaded" } & CohortTrackCollection)
  | { kind: "missing" }
  | { kind: "unavailable" };

export type CohortTrackAttachmentProblem = RecordProblem | "already-attached";
export type CohortTrackDetachmentProblem = RecordProblem | "in-use";

export type CohortTrackAttachment =
  | { kind: "attached" }
  | { kind: "problem"; problem: CohortTrackAttachmentProblem };

export type CohortTrackDetachment =
  | { kind: "detached" }
  | { kind: "problem"; problem: CohortTrackDetachmentProblem };
