import type { paths } from "./generated/schema";

// Every route campus-api publishes, and whether the browser proxy forwards it.
const PUBLISHED_ROUTES = {
  "/v1": true,
  "/v1/health": true,
  "/v1/auth/google": true,
  "/v1/auth/google/callback": true,
  "/v1/auth/google/token": true,
  "/v1/auth/me": true,
  "/v1/auth/refresh": true,
  "/v1/auth/logout": true,
  "/v1/invites": true,
  "/v1/invites/import": true,
  "/v1/invites/{id}/revoke": true,
  "/v1/invites/{id}/resend": true,
  "/v1/invites/preview": true,
  "/v1/invites/validate-user-invite": true,
  "/v1/invites/flag": true,
  "/v1/invites/decision": true,
  "/v1/tracks": true,
  "/v1/tracks/{id}": true,
  "/v1/cohorts": true,
  "/v1/cohorts/{id}": true,
  "/v1/cohorts/{id}/members": true,
  "/v1/cohorts/{id}/tracks": true,
  "/v1/cohorts/{id}/tracks/{trackId}": true,
  "/v1/cohorts/{cohortId}/members/{userId}": true,
  "/v1/cohorts/{cohortId}/members/{userId}/dismiss": true,
  "/v1/cohorts/{cohortId}/members/{userId}/withdraw": true,
  "/v1/cohorts/{cohortId}/members/{userId}/defer": true,
  "/v1/cohorts/{cohortId}/members/{userId}/graduate": true,
  "/v1/cohorts/{cohortId}/members/{userId}/remove": true,
  "/v1/cohorts/{cohortId}/members/{userId}/track": true,
  "/v1/cohorts/{cohortId}/mentorship-groups": true,
  "/v1/cohorts/{cohortId}/mentorship-groups/{groupId}": true,
  "/v1/cohorts/{cohortId}/mentorship-groups/{groupId}/mentor": true,
  "/v1/cohorts/{cohortId}/mentorship-groups/{groupId}/students": true,
  "/v1/cohorts/{cohortId}/mentorship-groups/{groupId}/students/{cohortMemberId}": true,
  "/v1/cohorts/{id}/profiles": true,
  "/v1/spaces/{id}": true,
  "/v1/spaces/{id}/memberships": true,
  "/v1/spaces/{id}/memberships/{membershipId}": true,
  "/v1/users": true,
  "/v1/users/{id}/system-role": true,
  "/v1/users/{id}/suspend": true,
  "/v1/users/{id}/reinstate": true,
  "/v1/users/me": true,
  "/v1/users/{id}/profile": true,
  "/v1/users/me/avatar": true,
  "/v1/uploads": true,
  "/v1/uploads/limits": true,
  "/v1/audit-log": true,
  "/v1/maps/sync": true,
  "/v1/maps/{id}/publish": true,
  "/v1/feedback": true,
  "/v1/feedback/{id}": true,
  "/v1/dashboard": true,
  // The calendar page reads a member's events and disconnects. Connecting is
  // a full-page navigation: the connect route answers 302 to Google, and the
  // callback answers 302 back into the web app, so the proxy only passes the
  // redirects and the session cookie through.
  "/v1/calendar": true,
  "/v1/calendar/connect": true,
  "/v1/calendar/connect/callback": true,
  "/v1/calendar/events": true,
  // Published, but no browser code calls them yet, so the proxy does not
  // forward them. Server code reaches them directly (a room link's page
  // enters through its code on the server). Forward one when a browser needs it.
  "/v1/maps": false,
  "/v1/attendance/classes/{instanceId}": false,
  "/v1/attendance/{attendanceId}": false,
  "/v1/cohorts/{cohortId}/attendance/classes": false,
  "/v1/cohorts/{cohortId}/attendance/students": false,
  "/v1/cohorts/{cohortId}/attendance/students/{userId}": false,
  "/v1/cohorts/{cohortId}/spaces/{spaceId}/recording": false,
  "/v1/media/{id}/url": true,
  "/v1/cohorts/{cohortId}/spaces/{spaceId}/call/attachments": true,
  "/v1/notices/{id}/comments": false,
  "/v1/notifications": false,
  "/v1/notifications/read-all": false,
  "/v1/notifications/{id}/read": false,
  "/v1/cohorts/{cohortId}/desks": false,
  "/v1/cohorts/{cohortId}/desks/{key}/claim": false,
  "/v1/cohorts/{cohortId}/desks/{key}/release": false,
  "/v1/cohorts/{cohortId}/spaces/{spaceId}/links": false,
  "/v1/notices": false,
  "/v1/notices/{id}": false,
  "/v1/notices/{id}/pin": false,
  "/v1/room-links/{code}": false,
  "/v1/room-links/{code}/enter": false,
  "/v1/spaces": false,
  "/v1/users/me/analytics-consent": false,
  // LiveKit calls campus-api directly; no browser sends it.
  "/v1/calls/webhook": false,
  // Google calls campus-api directly; no browser sends it.
  "/v1/calendar/notifications": false,
  // An external scheduler calls it; no browser sends it.
  "/v1/admin/retention/sweep": false,
} as const satisfies Record<keyof paths, boolean>;

type ForwardedRoute = {
  [
    Route in keyof typeof PUBLISHED_ROUTES
  ]: (typeof PUBLISHED_ROUTES)[Route] extends true ? Route : never;
}[keyof typeof PUBLISHED_ROUTES];

const PARAMETER_SEGMENT = /^\{[A-Za-z]+\}$/;
const DOT_SEGMENTS = new Set([".", ".."]);
const PARAMETER = Symbol("parameter");

type TemplateSegment = string | typeof PARAMETER;

interface CompiledTemplate<Template extends string> {
  segments: readonly TemplateSegment[];
  template: Template;
}

export const FORWARDED_ROUTE_TEMPLATES = Object.entries(PUBLISHED_ROUTES)
  .filter(([, forwarded]) => forwarded)
  .map(([template]) => template) as readonly ForwardedRoute[];

function compileTemplate<Template extends string>(
  template: Template,
): CompiledTemplate<Template> {
  const segments = template
    .split("/")
    .slice(1)
    .map((segment) => (PARAMETER_SEGMENT.test(segment) ? PARAMETER : segment));
  return { segments, template };
}

function isParameterValue(segment: string): boolean {
  return segment !== "" && !DOT_SEGMENTS.has(segment);
}

function matchesSegment(
  templateSegment: TemplateSegment,
  segment: string,
): boolean {
  return templateSegment === PARAMETER
    ? isParameterValue(segment)
    : templateSegment === segment;
}

function matchesSegments(
  templateSegments: readonly TemplateSegment[],
  path: readonly string[],
): boolean {
  return (
    templateSegments.length === path.length &&
    templateSegments.every((templateSegment, index) => {
      const segment = path[index];
      return segment !== undefined && matchesSegment(templateSegment, segment);
    })
  );
}

export function createRouteMatcher<Template extends string>(
  templates: readonly Template[],
): (path: readonly string[]) => Template | undefined {
  const compiledTemplates = templates.map(compileTemplate);

  return (path) =>
    compiledTemplates.find(({ segments }) => matchesSegments(segments, path))
      ?.template;
}

export const findForwardedRoute = createRouteMatcher(FORWARDED_ROUTE_TEMPLATES);
