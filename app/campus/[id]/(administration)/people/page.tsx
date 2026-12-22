import type { Metadata } from "next";

import { PeopleAdministration, parsePeopleQuery } from "@/features/admin";
import { requireRouteAccess, SessionUnavailable } from "@/features/auth";
import type { SearchParams } from "@/shared/lib/search-params";

import { requireCohortId } from "../../require-cohort-id";

export const metadata: Metadata = { title: "People" };

interface PeoplePageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}

export default async function PeoplePage({
  params,
  searchParams,
}: PeoplePageProps) {
  const id = await requireCohortId(params);
  const [access, query] = await Promise.all([
    requireRouteAccess({ kind: "system-admin" }),
    searchParams,
  ]);

  if (access.kind === "unavailable") {
    return <SessionUnavailable retryHref={access.retryHref} />;
  }

  return (
    <PeopleAdministration
      cohortId={id}
      query={parsePeopleQuery(query)}
      viewer={{
        id: access.session.user.id,
        systemRole: access.session.user.systemRole,
      }}
    />
  );
}
