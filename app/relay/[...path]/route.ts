import { readAnalyticsConfiguration } from "@/core/analytics/configuration";
import { createAnalyticsProxy } from "@/core/analytics/proxy";
import { createJsonLogger } from "@/core/observability";

const handleAnalyticsRequest = createAnalyticsProxy({
  configuration: readAnalyticsConfiguration,
  logger: createJsonLogger(),
});

export { handleAnalyticsRequest as GET, handleAnalyticsRequest as POST };
