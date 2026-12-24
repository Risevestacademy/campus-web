// Where the browser sends analytics; app/relay/[...path]/route.ts serves it.
// A blocker-neutral name: blockers match /analytics, /tracking, /posthog.
export const ANALYTICS_PROXY_PATH = "/relay";
