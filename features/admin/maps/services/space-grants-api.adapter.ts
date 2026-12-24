import type { ApiClient } from "@/core/api/client";

import { recordProblem } from "../../record-problem";
import { parseSpaceGrants } from "../schemas/space-grants.schema";
import type {
  EndGrantOutcome,
  GrantTarget,
  SpaceGrantOutcome,
  SpaceGrantsRead,
} from "../types/maps.types";

export async function listSpaceGrants(
  api: ApiClient,
  spaceId: string,
): Promise<SpaceGrantsRead> {
  try {
    const { data, response } = await api.GET("/v1/spaces/{id}/memberships", {
      params: { path: { id: spaceId } },
    });
    const grants = response.ok ? parseSpaceGrants(data) : undefined;
    return grants ? { kind: "loaded", grants } : { kind: "unavailable" };
  } catch {
    return { kind: "unavailable" };
  }
}

// The request names the one subject and nothing else.
function bodyOf(target: GrantTarget) {
  switch (target.type) {
    case "user":
      return { userId: target.userId };
    case "cohort_track":
      return { cohortTrackId: target.cohortTrackId };
    case "mentorship_group":
      return { mentorshipGroupId: target.mentorshipGroupId };
    case "cohort_role":
      return { cohortRole: target.cohortRole };
  }
}

export async function grantSpaceAccess(
  api: ApiClient,
  spaceId: string,
  target: GrantTarget,
): Promise<SpaceGrantOutcome> {
  try {
    const { response } = await api.POST("/v1/spaces/{id}/memberships", {
      params: { path: { id: spaceId } },
      body: bodyOf(target),
    });
    return response.ok
      ? { kind: "granted" }
      : {
          kind: "problem",
          problem: recordProblem(response.status, { 409: "conflict" }),
        };
  } catch {
    return { kind: "problem", problem: "unavailable" };
  }
}

export async function endSpaceGrant(
  api: ApiClient,
  spaceId: string,
  grantId: string,
): Promise<EndGrantOutcome> {
  try {
    const { response } = await api.DELETE(
      "/v1/spaces/{id}/memberships/{membershipId}",
      { params: { path: { id: spaceId, membershipId: grantId } } },
    );
    return response.ok
      ? { kind: "ended" }
      : {
          kind: "problem",
          problem: recordProblem(response.status, { 409: "already-ended" }),
        };
  } catch {
    return { kind: "problem", problem: "unavailable" };
  }
}
