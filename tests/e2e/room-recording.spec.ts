import { expect } from "@playwright/test";

import { serverFrames } from "../fixtures/world-frames";
import { enterCampus } from "./support/campus-entry";
import { membership, sessions, signIn, test } from "./support/fake-api-fixture";
import { E2E_MAP, installSanityMapStub } from "./support/sanity-stub";

test.skip(
  Boolean(process.env.PLAYWRIGHT_BASE_URL),
  "Needs the local fake auth API started by playwright.config.ts.",
);

const CAMPUS = "/campus/c-3";
const COHORT_ID = "11111111-1111-4111-8111-111111111111";
const SPACE_ID = "7c2f0a64-93d1-4a52-a5d7-0b6c9f4c2e11";
const RECORDING = `/v1/cohorts/c-3/spaces/${SPACE_ID}/recording`;

test.beforeEach(async ({ baseURL, context, fakeApi, page, world }) => {
  world.replaceHandler((route) => {
    route.send(JSON.stringify(serverFrames.welcome));
    route.send(JSON.stringify({ ...serverFrames.snapshot, map: E2E_MAP }));
    // A room space whose call world lets this member record.
    route.send(
      JSON.stringify({
        type: "call",
        call: {
          url: "wss://media.e2e.test",
          room: `space:${COHORT_ID}:${SPACE_ID}`,
          token: "media-token",
          hearing: "room",
          audibleRadius: 6,
          subscribeRadius: 6,
          mayRecord: true,
        },
      }),
    );
  });
  await installSanityMapStub(page);
  await signIn(context, baseURL);
  await fakeApi.scriptSession(sessions.member(membership("c-3", "Cohort 3")));
});

test("staff start recording their space through the proxy, and a refused start says why", async ({
  fakeApi,
  page,
}) => {
  await fakeApi.scriptRoutes({
    [`POST ${RECORDING}`]: {
      status: 409,
      body: {
        error: {
          code: "CONFLICT",
          message: "There is no call in this space to record",
        },
      },
    },
  });
  await enterCampus(page, CAMPUS);

  await page.getByRole("button", { name: "Record this space" }).click();

  await expect(
    page.getByRole("alert").filter({ hasText: "Recording couldn't start." }),
  ).toBeVisible();
  expect(await fakeApi.requestsTo("POST", RECORDING)).toHaveLength(1);
});
