import { requireRouteAccess, SessionUnavailable } from "@/features/auth";
import { ActiveCampus } from "@/features/campus";
import { CampusZoomControls } from "@/features/campus-world";

import { viewerOf } from "../cohort-context";
import { CohortShell } from "../cohort-shell";
import { requireCohortId } from "../require-cohort-id";

export default async function ActiveCampusLayout({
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
    <CohortShell cohortId={id} session={access.session}>
      <ActiveCampus
        cohortId={id}
        viewer={viewerOf(access.session)}
        zoomControls={<CampusZoomControls />}
      >
        {children}
      </ActiveCampus>
    </CohortShell>
  );
}
