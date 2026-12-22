import type { ComponentProps, ReactNode } from "react";

import { AdminSidebar } from "@/features/admin";
import {
  isSystemAdministrator,
  LogOutAction,
  type Session,
} from "@/features/auth";
import { CalendarPanel } from "@/features/calendar";
import {
  CampusShell,
  PresenceSessionGate,
  SidebarCollapseButton,
} from "@/features/campus";
import { FeedbackPopup } from "@/features/feedback";
import { OwnProfileAction } from "@/features/profile";

import { OverviewPanelWithProfiles } from "./campus-overview-panel";
import { cohortContextOf, viewerOf } from "./cohort-context";

type ShellOptions = Pick<
  ComponentProps<typeof CampusShell>,
  "initialPanel" | "initialSidebarMode"
>;

// Every cohort page sits in this shell; features may not import each other,
// so the route fills its slots here, once.
export function CohortShell({
  cohortId,
  session,
  children,
  ...options
}: ShellOptions & {
  cohortId: string;
  session: Session;
  children: ReactNode;
}) {
  return (
    <PresenceSessionGate cohortId={cohortId}>
      <CampusShell
        administrationPanel={
          isSystemAdministrator(session.user.systemRole) ? (
            <AdminSidebar
              cohortId={cohortId}
              collapseButton={<SidebarCollapseButton />}
            />
          ) : undefined
        }
        CalendarPanel={CalendarPanel}
        FeedbackPopup={FeedbackPopup}
        LogOutAction={LogOutAction}
        OwnProfileAction={OwnProfileAction}
        OverviewPanel={OverviewPanelWithProfiles}
        cohort={cohortContextOf(session, cohortId)}
        cohortId={cohortId}
        viewer={viewerOf(session)}
        {...options}
      >
        {children}
      </CampusShell>
    </PresenceSessionGate>
  );
}
