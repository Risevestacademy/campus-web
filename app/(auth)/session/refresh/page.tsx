import type { Metadata } from "next";

import { normalizeReturnTo, RefreshSession } from "@/features/auth";
import {
  firstSearchParameters,
  type SearchParams,
} from "@/shared/lib/search-params";

import { Providers } from "../../../providers";

export const metadata: Metadata = { title: "Refreshing your session" };

interface SessionRefreshPageProps {
  searchParams: Promise<SearchParams>;
}

export default async function SessionRefreshPage({
  searchParams,
}: SessionRefreshPageProps) {
  const { returnTo } = firstSearchParameters(await searchParams);

  return (
    <Providers>
      <RefreshSession returnTo={normalizeReturnTo(returnTo)} />
    </Providers>
  );
}
