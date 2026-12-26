import { expect, type Page } from "@playwright/test";

import { enterCampus } from "./support/campus-entry";
import { membership, sessions, signIn, test } from "./support/fake-api-fixture";
import { installSanityMapStub } from "./support/sanity-stub";

const PHONE_WIDTHS = [320, 375, 390] as const;
const usesFakeApi = !process.env.PLAYWRIGHT_BASE_URL;

function themeControls(page: Page) {
  return page
    .getByRole("button", { name: /^Switch to (dark|light) mode$/ })
    .filter({ visible: true });
}

// A fixed control sits on whatever scrolls under it; one in the page's flow
// takes its own space and cannot cover content or a focused element.
async function expectInFlow(page: Page) {
  await expect(themeControls(page)).toHaveCount(1);
  await expect(themeControls(page)).not.toHaveCSS("position", "fixed");
}

for (const width of PHONE_WIDTHS) {
  test.describe(`at ${width}px wide`, () => {
    test.use({ viewport: { width, height: 640 } });

    test("the landing page keeps the theme control in its menu", async ({
      page,
    }) => {
      await page.goto("/");
      await expect(themeControls(page)).toHaveCount(0);

      await page.getByRole("button", { name: "Open menu" }).click();
      await expectInFlow(page);

      await themeControls(page).click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    });

    test("an auth page shows the theme control in its own row", async ({
      page,
    }) => {
      await page.goto("/sign-in");
      await expectInFlow(page);

      const control = await themeControls(page).boundingBox();
      const heading = await page.getByRole("heading").first().boundingBox();
      expect(control!.y + control!.height).toBeLessThanOrEqual(heading!.y);
    });

    test.describe("signed in", () => {
      test.skip(!usesFakeApi, "Signed-in routes need the local fake auth API.");

      test.beforeEach(async ({ context, baseURL, fakeApi, page }) => {
        await signIn(context, baseURL);
        await fakeApi.scriptSession(
          sessions.invitedMember(
            membership("c-1", "Cohort 1"),
            membership("c-2", "Cohort 2"),
          ),
        );
        await installSanityMapStub(page);
      });

      test("a route with no host puts the theme control after its content", async ({
        page,
      }) => {
        await page.goto("/campus");
        await expectInFlow(page);

        const control = await themeControls(page).boundingBox();
        const content = await page
          .locator('div[data-surface-role="background"]')
          .first()
          .boundingBox();
        expect(control!.y).toBeGreaterThanOrEqual(content!.y + content!.height);
      });

      test("campus leaves the theme to its rail", async ({ page }) => {
        await enterCampus(page, "/campus/c-1");

        await expect(themeControls(page)).toHaveCount(0);
        await expect(
          page
            .getByRole("navigation", { name: "Campus" })
            .getByRole("button", { name: "Settings" }),
        ).toBeVisible();
      });
    });
  });
}

test.describe("on a desktop", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  for (const path of ["/", "/sign-in"]) {
    test(`${path} keeps the floating theme control`, async ({ page }) => {
      await page.goto(path);

      await expect(themeControls(page)).toHaveCount(1);
      await expect(themeControls(page)).toHaveCSS("position", "fixed");
    });
  }
});
