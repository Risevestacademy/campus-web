import type { Metadata } from "next";

import { FeedbackAdministration, parseFeedbackQuery } from "@/features/admin";
import { requireRouteAccess, SessionUnavailable } from "@/features/auth";
import type { SearchParams } from "@/shared/lib/search-params";

import { requireCohortId } from "../../require-cohort-id";

export const metadata: Metadata = { title: "Feedback" };

interface FeedbackPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}

export default async function FeedbackPage({
  params,
  searchParams,
}: FeedbackPageProps) {
  const id = await requireCohortId(params);
  const [access, query] = await Promise.all([
    requireRouteAccess({ kind: "system-admin" }),
    searchParams,
  ]);

  if (access.kind === "unavailable") {
    return <SessionUnavailable retryHref={access.retryHref} />;
  }

  return (
    <FeedbackAdministration cohortId={id} query={parseFeedbackQuery(query)} />
  );
}
