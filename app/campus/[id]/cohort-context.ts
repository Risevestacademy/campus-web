import type { Session } from "@/features/auth";

// The member's place in this cohort. An administrator may hold none.
export function cohortContextOf(session: Session, cohortId: string) {
  const place = session.memberships.find(
    (membership) => membership.cohortId === cohortId,
  );
  return place && { name: place.cohort.name, role: place.role };
}

// What the shell shows of the member. A pick, so the rest of the session
// (email, memberships) never reaches the browser.
export function viewerOf({ user }: Session) {
  return {
    id: user.id,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
  };
}
