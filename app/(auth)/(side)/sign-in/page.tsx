import type { Metadata } from "next";

import {
  authErrorMessage,
  ForgetPreviousMember,
  parseReturnTo,
  redirectSignedInVisitor,
  SignInPanel,
} from "@/features/auth";
import {
  firstSearchParameters,
  type SearchParams,
} from "@/shared/lib/search-params";

export const metadata: Metadata = { title: "Sign in" };

interface SignInPageProps {
  searchParams: Promise<SearchParams>;
}

function createGoogleAuthHref(returnTo: string | undefined): string {
  if (!returnTo) return "/api/v1/auth/google";

  const search = new URLSearchParams({ returnTo });
  return `/api/v1/auth/google?${search.toString()}`;
}

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const { returnTo, error } = firstSearchParameters(await searchParams);
  await redirectSignedInVisitor(returnTo);

  const errorMessage = authErrorMessage(error);
  const googleAuthHref = createGoogleAuthHref(parseReturnTo(returnTo));

  return (
    <>
      <ForgetPreviousMember />
      <SignInPanel
        errorMessage={errorMessage}
        googleAuthHref={googleAuthHref}
      />
    </>
  );
}
