import { publicEnvironment } from "../../config/environment/public";

const DEFAULT_POSTHOG_HOST = "https://eu.i.posthog.com";
const POSTHOG_CLOUD_HOST = /^https:\/\/(eu|us)\.i\.posthog\.com\/?$/;

export type AnalyticsConfiguration = Readonly<{
  // Where PostHog serves the SDK's scripts and remote config.
  assetsHost: string;
  host: string;
  projectToken: string;
  // PostHog's app, for links such as the toolbar; unknown for other hosts.
  uiHost: string | undefined;
}>;

function cloudHostsOf(host: string) {
  const region = POSTHOG_CLOUD_HOST.exec(host)?.[1];

  return region
    ? {
        assetsHost: `https://${region}-assets.i.posthog.com`,
        uiHost: `https://${region}.posthog.com`,
      }
    : { assetsHost: host, uiHost: undefined };
}

export function readAnalyticsConfiguration():
  AnalyticsConfiguration | undefined {
  const projectToken = publicEnvironment.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;

  if (!projectToken) {
    return undefined;
  }

  const host =
    publicEnvironment.NEXT_PUBLIC_POSTHOG_HOST || DEFAULT_POSTHOG_HOST;

  return { host, projectToken, ...cloudHostsOf(host) };
}
