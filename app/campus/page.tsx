import { cn } from "cn";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Image from "next/image";
import Link from "next/link";

import logoMark from "@/assets/icon-inverse.svg";
import { calendarHref } from "@/core/navigation";
import { AdministrationCatalogue } from "@/features/admin";
import {
  AccountMenu,
  isSystemAdministrator,
  requireRouteAccess,
  SessionUnavailable,
} from "@/features/auth";
import {
  CALENDAR_OUTCOME_PARAMETER,
  CalendarOutcomeNotice,
  CONNECT_RETURN_COOKIE,
  parseConnectOutcome,
  parseConnectReturn,
} from "@/features/calendar";
import { CohortChooser } from "@/features/campus";
import { avatarToneOf, initialOf } from "@/shared/lib/avatar";
import { firstSearchParameter } from "@/shared/lib/search-params";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";

export const metadata: Metadata = { title: "Your campuses" };

interface CampusPageProps {
  searchParams: Promise<{
    calendar?: string | string[];
    view?: string | string[];
    page?: string | string[];
  }>;
}

export default async function CampusPage({ searchParams }: CampusPageProps) {
  const { calendar, view, page } = await searchParams;
  // Google sends the member here after connecting a calendar. They go on to
  // the calendar of the cohort they connected from, or of their only cohort,
  // which says how it went. With neither, they are told here.
  const outcome = parseConnectOutcome(firstSearchParameter(calendar));
  const returningTo = outcome
    ? parseConnectReturn((await cookies()).get(CONNECT_RETURN_COOKIE)?.value)
    : undefined;
  const access = await requireRouteAccess({
    kind: "campus-index",
    returningTo,
    destination: outcome
      ? (cohortId) =>
          `${calendarHref(cohortId)}?${new URLSearchParams({
            [CALENDAR_OUTCOME_PARAMETER]: outcome,
          })}`
      : undefined,
  });

  if (access.kind === "unavailable") {
    return <SessionUnavailable retryHref={access.retryHref} />;
  }

  const cohortSelection = isSystemAdministrator(
    access.session.user.systemRole,
  ) ? (
    <AdministrationCatalogue
      view={firstSearchParameter(view)}
      page={firstSearchParameter(page)}
    />
  ) : (
    <CohortChooser viewer={access.session} />
  );

  return (
    <div data-surface-role="background" className="bg-background space-y-8">
      <header className="flex h-16 items-end justify-between px-10">
        <Link href={"/"} className="flex items-center gap-3">
          <figure className="bg-primary grid size-12 place-items-center rounded-xl">
            <Image
              src={logoMark}
              alt=""
              width={30}
              height={46}
              className="size-10 object-contain"
            />
          </figure>
          <h1 className="text-xl font-medium">Campus by Rise</h1>
        </Link>
        <AccountMenu side="bottom">
          <Avatar size="lg">
            {access.session.user.avatarUrl ? (
              <AvatarImage src={access.session.user.avatarUrl} alt="" />
            ) : null}
            <AvatarFallback
              className={cn(
                "font-medium",
                avatarToneOf(access.session.user.id),
              )}
            >
              {initialOf(
                access.session.user.displayName || access.session.user.email,
              )}
            </AvatarFallback>
          </Avatar>
        </AccountMenu>
      </header>

      {outcome ? <CalendarOutcomeNotice outcome={outcome} /> : null}
      <div className="px-10">{cohortSelection}</div>
    </div>
  );
}
