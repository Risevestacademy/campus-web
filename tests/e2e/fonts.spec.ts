import { expect, type Page, test } from "@playwright/test";

import { blockPostHog, rejectAnalyticsUpFront } from "./support/analytics";

const EXTENDED = / Extended$/;
// The metric-matched Arial that stands in while a font loads.
const FALLBACK = / Fallback$/;

type Face = { family: string; status: string };

function fontFaces(page: Page): Promise<Face[]> {
  return page.evaluate(() =>
    [...document.fonts].map((face) => ({
      family: face.family.replaceAll('"', ""),
      status: face.status,
    })),
  );
}

function statusesOf(faces: Face[], subset: "latin" | "extended"): string[] {
  return faces
    .filter((face) => !FALLBACK.test(face.family))
    .filter((face) => EXTENDED.test(face.family) === (subset === "extended"))
    .map((face) => face.status);
}

test("loads Latin up front and the other subsets only for their characters", async ({
  page,
}) => {
  await blockPostHog(page.context());
  await rejectAnalyticsUpFront(page.context());
  await page.goto("/");

  await expect
    .poll(async () => statusesOf(await fontFaces(page), "latin"))
    .toEqual(["loaded", "loaded"]);
  expect(statusesOf(await fontFaces(page), "extended")).toEqual([
    "unloaded",
    "unloaded",
    "unloaded",
  ]);

  // The naira sign and ṣ are Latin Extended; ọ is in the Vietnamese subset.
  await page.evaluate(() => {
    for (const family of [
      "--font-bricolage-grotesque",
      "--font-instrument-sans",
    ]) {
      const line = document.createElement("p");
      line.style.fontFamily = `var(${family})`;
      line.textContent = "₦5,000 for Ṣọla";
      document.body.append(line);
    }
  });

  // WebKit reports a face as failed for a moment before it loads.
  await expect
    .poll(async () => statusesOf(await fontFaces(page), "extended"))
    .toEqual(["loaded", "loaded", "loaded"]);
});
