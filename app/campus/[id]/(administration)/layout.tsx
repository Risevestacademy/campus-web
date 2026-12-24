import { requireRouteAccess, SessionUnavailable } from "@/features/auth";
import { PresenceDock } from "@/features/campus";

import { viewerOf } from "../cohort-context";
import { CohortShell } from "../cohort-shell";
import { requireCohortId } from "../require-cohort-id";

export default async function AdministrationLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const id = await requireCohortId(params);
  const access = await requireRouteAccess({ kind: "system-admin" });

  if (access.kind === "unavailable") {
    return <SessionUnavailable retryHref={access.retryHref} />;
  }

  return (
    <CohortShell
      cohortId={id}
      session={access.session}
      initialSidebarMode="admin"
    >
      <div className="bg-shell-panel dark:border-shell-line min-w-0 flex-1 overflow-y-auto rounded-xl border">
        {children}
      </div>
      <PresenceDock cohortId={id} viewer={viewerOf(access.session)} />
    </CohortShell>
  );
}
