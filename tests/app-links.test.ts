import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";
import { z } from "zod";

// The debug keystore shipped in the React Native and Expo templates. Anyone can
// sign an APK with it, so trusting it lets any app claim this site's links.
const PUBLIC_DEBUG_FINGERPRINT =
  "FA:C6:17:45:DC:09:03:78:6F:B9:ED:E6:2A:96:2B:39:9F:73:48:F0:BB:6F:89:9B:83:32:66:75:91:03:3B:9C";

const assetLinksSchema = z.array(
  z.object({
    target: z.object({
      package_name: z.string(),
      sha256_cert_fingerprints: z.array(z.string()),
    }),
  }),
);

const statements = assetLinksSchema.parse(
  JSON.parse(
    readFileSync(
      join(process.cwd(), "public/.well-known/assetlinks.json"),
      "utf8",
    ),
  ),
);

describe("assetlinks.json", () => {
  it.each(
    statements.map(({ target }) => [
      target.package_name,
      target.sha256_cert_fingerprints,
    ]),
  )("%s does not trust the public debug key", (_, fingerprints) => {
    expect(fingerprints.map((print) => print.toUpperCase())).not.toContain(
      PUBLIC_DEBUG_FINGERPRINT,
    );
  });
});
