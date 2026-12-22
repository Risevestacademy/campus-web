import { requireRouteAccess, SessionUnavailable } from "@/features/auth";
import { PresenceDock } from "@/features/campus";

import { viewerOf } from "../cohort-context";
import { CohortShell } from "../cohort-shell";
import { requireCohortId } from "../require-cohort-id";

// The calendar sits in the shell like the administration pages do: its panel
// in the sidebar and the week in the main area, with no map or meeting behind.
export default async function CalendarLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const id = await requireCohortId(params);
  const access = await requireRouteAccess({ kind: "cohort", cohortId: id });

  if (access.kind === "unavailable") {
    return <SessionUnavailable retryHref={access.retryHref} />;
  }

  return (
    <CohortShell
      cohortId={id}
      session={access.session}
      initialPanel="calendar"
      initialSidebarMode="campus"
    >
      <div className="bg-shell-panel border-shell-line min-w-0 flex-1 overflow-y-auto rounded-xl border">
        {children}
      </div>
      <PresenceDock cohortId={id} viewer={viewerOf(access.session)} />
    </CohortShell>
  );
}
