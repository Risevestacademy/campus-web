import type { Metadata } from "next";

import { CohortGate, normalizeCohortReturnTo } from "@/features/auth";
import {
  CampusJoinButton,
  ConnectionCheck,
  PreJoinPresenceTab,
  VisualsDisplay,
} from "@/features/campus";
import { CampusMapPreparationGate } from "@/features/campus-world";
import {
  firstSearchParameters,
  type SearchParams,
} from "@/shared/lib/search-params";

import { requireCohortId } from "../require-cohort-id";

export const metadata: Metadata = { title: "Join campus" };

interface JoinPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}

export default async function JoinPage({
  params,
  searchParams,
}: JoinPageProps) {
  const [id, query] = await Promise.all([
    requireCohortId(params),
    searchParams,
  ]);
  const { returnTo } = firstSearchParameters(query);
  const destination = normalizeCohortReturnTo(id, returnTo);

  return (
    <CohortGate cohortId={id}>
      <PreJoinPresenceTab destination={destination}>
        <CampusMapPreparationGate>
          <main className="grid min-h-dvh content-center gap-6 py-6">
            <VisualsDisplay />

            <ConnectionCheck />

            <CampusJoinButton destination={destination} />
          </main>
        </CampusMapPreparationGate>
      </PreJoinPresenceTab>
    </CohortGate>
  );
}
