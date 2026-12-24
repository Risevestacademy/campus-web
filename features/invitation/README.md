# Invitation

Owns what an invitee sees and does between opening the emailed Invite Link
and entering Campus: the public Invite Preview, the signed-in confirmation,
the accept, the decline, and flagging a mistake on the invite. `auth` decides who may reach each route; this feature decides
what renders there. Invitation administration will belong to `admin`.

## Interface

```tsx
import {
  INVITE_TOKEN_COOKIE_SCOPE,
  InvitationOffer,
  InviteConfirmation,
  MissingInviteLinkNotice,
  readInviteToken,
} from "@/features/invitation";

// /invitation, after the proxy moved ?token=… into a cookie (no session; the
// token is the proof)
const token = await readInviteToken();
<InvitationOffer api={await getServerApi()} token={token} />;

// /invitation without a token, signed out: say how to continue
<MissingInviteLinkNotice />;

// /preview, inside InvitationGate
<InviteConfirmation api={await getServerApi()} />;
```

The root `proxy.ts` imports `moveInviteTokenToCookie` from `proxy.ts` (no
React, no `server-only`). It answers `/invitation?token=…` with a 303 to the
clean `/invitation` and an HttpOnly `campus_invite_token` cookie scoped to
`/invitation` for 30 minutes, so the page, PostHog, browser history and
`Referer` never see the token.

`app/api/[...path]/route.ts` passes `INVITE_TOKEN_COOKIE_SCOPE` to the API
proxy as a cookie spent by sign-in. Once the Google callback starts a session,
the proxy expires the token, and campus-api's redirect back to `/invitation`
renders `ResumeInvitation`, which sends the session on to `/preview`.

The offer and the confirmation are async Server Components that take the
route's server `ApiClient`; the missing-link notice is a client component.
Pass the default `getServerApi()`, not `authentication: "none"`: only it
forwards the visitor's address, which campus-api rate-limits on.

## Modules

| Module                                   | Owns                                                                                                                              | Seam                             |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| `services/invite.service.ts`             | preview, validate, decision, and flag calls; one outcome mapping                                                                  | `ApiClient`                      |
| `services/invite-token-proxy.service.ts` | token-to-cookie redirect for the root proxy                                                                                       | `NextRequest`                    |
| `services/invite-token.service.ts`       | reads the token cookie for the page                                                                                               | `cookies()`                      |
| `schemas/invite.schema.ts`               | strips responses to the fields screens render                                                                                     | none                             |
| `schemas/invite-token.schema.ts`         | token bounds, checked on the way in and on every read                                                                             | none                             |
| `schemas/invite-flag.schema.ts`          | the flag message, trimmed and bounded as campus-api checks it                                                                     | `FormData`                       |
| `types/invite.types.ts`                  | the rendered picks of the generated DTOs, and `InviteProblem`                                                                     | none                             |
| `hooks/use-invite-decision.ts`           | the accept and decline mutation, analytics, full-load navigation                                                                  | `browserApi`                     |
| `hooks/use-flag-invite.ts`               | the flag mutation and where each answer leads                                                                                     | `browserApi`, `@/core/mutations` |
| `hooks/use-missing-invite-link-shown.ts` | counts each missing-link notice shown                                                                                             | none                             |
| `components/`                            | offer, confirmation, actions, flag and decline dialogs, details, one notice per problem, Google sign-in link, missing-link notice | none                             |

Reads run in Server Components and call the service directly: nothing
refetches them, so a query layer would add only a loading state. The accept
and decline run in the browser through `/api`, because only the proxy sets and
clears auth cookies;
the flag goes the same way, since the browser holds the session.

## Contributing

### Adding an outcome

1. Add the problem to `InviteProblem` in `types/invite.types.ts`.
2. Map its status or error code once in `invite.service.ts`.
3. Give it a notice in `invite-problem-notice.tsx`.
4. Add the answer to `tests/evals/invitation.eval.test.tsx`.

### Rules

- An answer (accept or decline) never retries: a lost response is
  indistinguishable from a second answer. Both share one mutation, so only one
  runs at a time, and every answer control stays disabled after success.
- `already-accepted` links to Google, never `/sign-in` (sign-in would loop
  back to `/preview`).
- The token never reaches client JavaScript or a rendered URL: the proxy moves
  it into the cookie before render, and the page sends no Referer.
- The token cookie lives until the first of: a sign-in that starts a session,
  a new or unusable invite link, or 30 minutes. A failed sign-in keeps it so
  the invitee can retry. Set, delete, and expire it only through
  `INVITE_TOKEN_COOKIE_SCOPE`; any other path leaves it in the browser.
- Invite reads keep only the fields screens render; the public preview never
  holds the invitee's email. Widen a schema in `invite.schema.ts` and in
  `tests/evals/data-privacy.eval.test.ts` together.
- A successful accept captures `auth.verification_completed` once.
- Decline asks to confirm first, captures `invitation.declined` once, then
  full-loads `/sign-in?error=invite_declined` (`INVITE_DECLINED_PATH`). A
  provisional session has just been cleared, so sign-in explains the decline;
  a full-access member keeps their session and sign-in sends them on to
  `/campus`.
- "Flag an Issue" sends one note per invite, with the `inviteId` on screen,
  and never retries: campus-api emails the admin on the first, and a second is
  a 409. On the flag route a plain `CONFLICT` means already flagged, so it
  counts as sent. A flag is not an answer: Go to Campus stays available, and
  `flaggedAt` from validate-user-invite shows the flag as sent on a later
  visit. A failed send keeps the dialog and the message.
- A signed-out visit to `/invitation` without a token shows the missing-link
  notice, never refresh, and captures `invitation.missing_link_shown` once.
- Use `GLOSSARY.md` terms (Invite Link, Invite Preview, Invitation).
- Comment only a non-obvious why.

### Known gaps

- A flag reaches the admin by email only: the admin Invites page does not yet
  read `flaggedAt` or `flagMessage`, or filter with
  `GET /v1/invites?flagged=true`. To be covered in a future pass.
- The token still reaches host access logs on the first request, until
  campus-api changes the link shape.

## Tests

```bash
pnpm vitest run --project unit features/invitation "app/(auth)/(side)/invitation"
pnpm eval:invitation
pnpm eval:privacy
pnpm build && pnpm playwright test tests/e2e/invitation.spec.ts
```

`eval:invitation` walks every backend answer on the preview, validate,
decision, and flag routes and fails on a mismatched screen or a second accept,
decline, or flag per click.
