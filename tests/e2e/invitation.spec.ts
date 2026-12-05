import { expect, type Page } from "@playwright/test";

import { joinButton, preJoinUrl } from "./support/campus-entry";
import {
  INVITE_ID,
  invites,
  membership,
  sessions,
  signIn,
  test,
} from "./support/fake-api-fixture";
import { installSanityMapStub } from "./support/sanity-stub";

test.skip(
  Boolean(process.env.PLAYWRIGHT_BASE_URL),
  "Needs the local fake auth API started by playwright.config.ts.",
);

const TOKEN = "zHrjwba-bzFiiuyT5wb1OiuUQUdS619_DNNd0C6sFg0";
const INVITE_LINK = `/invitation?token=${TOKEN}`;
const COHORT_3 = membership("c-3", "Cohort 3");

test.beforeEach(async ({ page }) => {
  await installSanityMapStub(page);
});

function googleLink(page: Page) {
  return page.getByRole("link", { name: "Continue with Google" });
}

function goToCampus(page: Page) {
  return page.getByRole("button", { name: "Go to Campus" });
}

// Scoped to <main>: Next's route announcer is a live region outside it.
function notice(page: Page) {
  return page.getByRole("main").getByRole("alert");
}

test.describe("invite link", () => {
  test("previews the invitation without a session and hands off to Google", async ({
    page,
    fakeApi,
  }) => {
    await fakeApi.scriptInvitePreview(invites.preview("Cohort 3"));

    await page.goto(INVITE_LINK);

    await expect(
      page.getByRole("heading", {
        name: "You're invited to join Backend Engineering Cohort 3",
      }),
    ).toBeVisible();
    await expect(page.getByRole("listitem")).toHaveText([
      "Invited by • Ejemen Iboi",
      "Role • Student",
      "Cohort 3",
    ]);
    // Only a real Next build drops JSX whitespace this way; unit renders do not.
    await expect(page.getByRole("main")).toContainText(
      "This invitation gives you a Student seat in this cohort;",
    );
    await expect(googleLink(page)).toHaveAttribute(
      "href",
      "/api/v1/auth/google",
    );
    expect(await fakeApi.sessionReads()).toEqual([]);
    const posts = await fakeApi.previewPosts();
    expect(posts.map(({ body }) => JSON.parse(body))).toEqual([
      { token: TOKEN },
    ]);
  });

  test("moves the token out of the address bar into an HttpOnly cookie", async ({
    page,
    context,
    fakeApi,
  }) => {
    await fakeApi.scriptInvitePreview(invites.preview("Cohort 3"));

    await page.goto(INVITE_LINK);

    await expect(page).toHaveURL("/invitation");
    await expect(
      page.getByRole("heading", {
        name: "You're invited to join Backend Engineering Cohort 3",
      }),
    ).toBeVisible();
    const cookies = await context.cookies();
    expect(
      cookies.find(({ name }) => name === "campus_invite_token"),
    ).toMatchObject({ value: TOKEN, httpOnly: true, path: "/invitation" });
  });

  test("forgets the token once Google sign-in returns, and resumes on /preview", async ({
    page,
    context,
    fakeApi,
  }) => {
    await fakeApi.scriptInvitePreview(invites.preview("Cohort 3"));
    await fakeApi.scriptSession(sessions.provisional());
    await page.goto(INVITE_LINK);

    await page.goto("/api/v1/auth/google/callback?code=google-code");

    await expect(page).toHaveURL("/preview");
    const cookies = await context.cookies();
    expect(
      cookies.find(({ name }) => name === "campus_invite_token"),
    ).toBeUndefined();
  });

  test("tells the browser never to send the token on as a Referer", async ({
    page,
    fakeApi,
  }) => {
    await fakeApi.scriptInvitePreview(invites.preview());

    await page.goto(INVITE_LINK);

    await expect(page.locator('meta[name="referrer"]')).toHaveAttribute(
      "content",
      "no-referrer",
    );
  });
});

test.describe("accepting an invitation", () => {
  test("accepts the invite shown, upgrades the session, and loads the cohort's pre-join screen", async ({
    page,
    context,
    baseURL,
    fakeApi,
  }) => {
    await signIn(context, baseURL);
    await fakeApi.scriptSession(sessions.provisional());
    await fakeApi.scriptDecision(
      [invites.accepted("c-3")],
      sessions.member(COHORT_3),
    );
    await page.goto("/preview");

    await goToCampus(page).click();

    await expect(page).toHaveURL(preJoinUrl("/campus/c-3"));
    await expect(joinButton(page)).toBeVisible();
    const posts = await fakeApi.decisionPosts();
    expect(posts.map(({ body }) => JSON.parse(body))).toEqual([
      { decision: "accept", inviteId: INVITE_ID },
    ]);
    const cookies = await context.cookies();
    expect(cookies.find(({ name }) => name === "campus_session")).toMatchObject(
      { value: "full-access-session", httpOnly: true },
    );
    expect(cookies.find(({ name }) => name === "campus_refresh")).toMatchObject(
      { path: "/api/v1/auth", httpOnly: true },
    );
  });

  test("offers a fresh Google sign-in for an invite already accepted, without looping", async ({
    page,
    context,
    baseURL,
    fakeApi,
  }) => {
    await signIn(context, baseURL);
    await fakeApi.scriptSession(sessions.provisional());
    await fakeApi.scriptPendingInvite(
      invites.failure(409, "INVITE_ALREADY_ACCEPTED"),
    );

    await page.goto("/invitation");

    await expect(page).toHaveURL("/preview");
    await expect(notice(page)).toContainText(
      "You've already accepted this invitation",
    );
    await expect(googleLink(page)).toHaveAttribute(
      "href",
      "/api/v1/auth/google",
    );
    expect(await fakeApi.pendingInviteReads()).toHaveLength(1);
  });
});

test.describe("declining an invitation", () => {
  const DECLINED_SIGN_IN = "/sign-in?error=invite_declined";

  function declineButton(page: Page) {
    return page
      .getByRole("dialog")
      .getByRole("button", { name: "Decline invitation" });
  }

  async function openDeclineDialog(page: Page) {
    await page.getByRole("button", { name: "Decline invitation" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
  }

  test("declines the invite shown, ends the provisional session, and explains it on sign-in", async ({
    page,
    context,
    baseURL,
    fakeApi,
  }) => {
    await signIn(context, baseURL);
    await fakeApi.scriptSession(sessions.provisional());
    await fakeApi.scriptDecision([invites.declined()]);
    await page.goto("/preview");

    await openDeclineDialog(page);
    await declineButton(page).click();

    await expect(page).toHaveURL(DECLINED_SIGN_IN);
    await expect(notice(page)).toContainText("You declined your invitation.");
    const posts = await fakeApi.decisionPosts();
    expect(posts.map(({ body }) => JSON.parse(body))).toEqual([
      { decision: "decline", inviteId: INVITE_ID },
    ]);
    const cookies = await context.cookies();
    expect(
      cookies.find(({ name }) => name === "campus_session"),
    ).toBeUndefined();
  });

  test("keeps a member's session and sends them back to their cohort", async ({
    page,
    context,
    baseURL,
    fakeApi,
  }) => {
    await signIn(context, baseURL);
    await fakeApi.scriptSession(sessions.invitedMember(COHORT_3));
    await fakeApi.scriptDecision([invites.declined()]);
    await page.goto("/preview");

    await openDeclineDialog(page);
    await declineButton(page).click();

    await expect(page).toHaveURL("/campus/c-3/join");
    await expect(joinButton(page)).toBeVisible();
    const cookies = await context.cookies();
    expect(cookies.find(({ name }) => name === "campus_session")).toMatchObject(
      { value: "session-token" },
    );
  });

  test("explains a failed decline and keeps the invitee on the invitation", async ({
    page,
    context,
    baseURL,
    fakeApi,
  }) => {
    await signIn(context, baseURL);
    await fakeApi.scriptSession(sessions.provisional());
    await fakeApi.scriptDecision([invites.failure(503, "INTERNAL_ERROR")]);
    await page.goto("/preview");

    await openDeclineDialog(page);
    await declineButton(page).click();

    await expect(
      page.getByText("We couldn't decline your invitation"),
    ).toBeVisible();
    await expect(page).toHaveURL("/preview");
    await expect(declineButton(page)).toBeEnabled();
    expect(await fakeApi.decisionPosts()).toHaveLength(1);
  });

  test("declines once when the confirm is double-clicked", async ({
    page,
    context,
    baseURL,
    fakeApi,
  }) => {
    await signIn(context, baseURL);
    await fakeApi.scriptSession(sessions.provisional());
    await fakeApi.scriptDecision([invites.declined()]);
    await page.goto("/preview");

    await openDeclineDialog(page);
    await declineButton(page).dblclick();

    await expect(page).toHaveURL(DECLINED_SIGN_IN);
    expect(await fakeApi.decisionPosts()).toHaveLength(1);
  });
});
