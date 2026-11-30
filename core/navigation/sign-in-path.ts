import type { Route } from "next";

export const SIGN_IN_PATH: Route = "/sign-in";

// auth's sign-in page explains the code; invitation sends a decliner there.
export const INVITE_DECLINED_PATH =
  `${SIGN_IN_PATH}?error=invite_declined` as Route;
