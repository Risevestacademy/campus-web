import type { Metadata } from "next";

import { InvitesAdministration, parseInvitesQuery } from "@/features/admin";
import { requireRouteAccess, SessionUnavailable } from "@/features/auth";
import type { SearchParams } from "@/shared/lib/search-params";

import { requireCohortId } from "../../require-cohort-id";

export const metadata: Metadata = { title: "Invites" };

interface InvitesPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}

export default async function InvitesPage({
  params,
  searchParams,
}: InvitesPageProps) {
  const id = await requireCohortId(params);
  const [access, query] = await Promise.all([
    requireRouteAccess({ kind: "system-admin" }),
    searchParams,
  ]);

  if (access.kind === "unavailable") {
    return <SessionUnavailable retryHref={access.retryHref} />;
  }

  return (
    <InvitesAdministration cohortId={id} query={parseInvitesQuery(query)} />
  );
}
