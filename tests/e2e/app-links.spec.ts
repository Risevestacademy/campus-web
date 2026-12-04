import { expect, test } from "@playwright/test";

const ASSET_LINKS_PATH = "/.well-known/assetlinks.json";

test("serves asset links as JSON without a redirect", async ({ request }) => {
  const response = await request.get(ASSET_LINKS_PATH, { maxRedirects: 0 });

  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("application/json");
});
