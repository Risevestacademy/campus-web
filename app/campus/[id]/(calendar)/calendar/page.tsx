import type { Metadata } from "next";

import { CALENDAR_OUTCOME_PARAMETER } from "@/core/navigation";
import { CohortGate } from "@/features/auth";
import {
  CalendarOutcomeNotice,
  CalendarPage,
  parseConnectOutcome,
} from "@/features/calendar";
import {
  firstSearchParameters,
  type SearchParams,
} from "@/shared/lib/search-params";

import { requireCohortId } from "../../require-cohort-id";

export const metadata: Metadata = { title: "Calendar" };

export default async function CohortCalendarPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const id = await requireCohortId(params);
  const query = firstSearchParameters(await searchParams);
  const outcome = parseConnectOutcome(query[CALENDAR_OUTCOME_PARAMETER]);

  return (
    <CohortGate cohortId={id}>
      {outcome ? <CalendarOutcomeNotice outcome={outcome} /> : null}
      <CalendarPage cohortId={id} />
    </CohortGate>
  );
}
