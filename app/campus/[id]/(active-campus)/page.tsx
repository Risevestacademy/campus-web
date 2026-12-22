import type { Metadata } from "next";

import { GO_TO_SPACE_PARAMETER } from "@/core/navigation";
import { CohortGate } from "@/features/auth";
import {
  CampusWorld,
  parseWalkTargetSpace,
  WalkOnArrival,
} from "@/features/campus-world";
import {
  firstSearchParameters,
  type SearchParams,
} from "@/shared/lib/search-params";

import { requireCohortId } from "../require-cohort-id";

export const metadata: Metadata = { title: "Campus" };

export default async function ActiveCampusPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [id, query] = await Promise.all([
    requireCohortId(params),
    searchParams,
  ]);
  const spaceKey = parseWalkTargetSpace(
    firstSearchParameters(query)[GO_TO_SPACE_PARAMETER],
  );

  return (
    <CohortGate cohortId={id}>
      <CampusWorld cohortId={id} />
      {spaceKey ? <WalkOnArrival cohortId={id} spaceKey={spaceKey} /> : null}
    </CohortGate>
  );
}
