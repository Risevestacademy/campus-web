import { expect, test } from "@playwright/test";

const ASSET_LINKS_PATH = "/.well-known/assetlinks.json";
const PRODUCTION_PACKAGE = "com.rise.campus";
// The debug keystore shipped in the React Native and Expo templates. Anyone can
// sign an APK with it, so trusting it lets any app claim production links.
const PUBLIC_DEBUG_FINGERPRINT =
  "FA:C6:17:45:DC:09:03:78:6F:B9:ED:E6:2A:96:2B:39:9F:73:48:F0:BB:6F:89:9B:83:32:66:75:91:03:3B:9C";

type AssetLinkStatement = {
  target: { package_name: string; sha256_cert_fingerprints: string[] };
};

test("serves asset links as JSON without a redirect", async ({ request }) => {
  const response = await request.get(ASSET_LINKS_PATH, { maxRedirects: 0 });

  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("application/json");
});

test("does not trust the public debug key for the production package", async ({
  request,
}) => {
  const statements: AssetLinkStatement[] = await (
    await request.get(ASSET_LINKS_PATH)
  ).json();
  const production = statements.find(
    (statement) => statement.target.package_name === PRODUCTION_PACKAGE,
  );

  expect(production?.target.sha256_cert_fingerprints).not.toContain(
    PUBLIC_DEBUG_FINGERPRINT,
  );
});
