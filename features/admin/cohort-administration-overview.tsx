import "server-only";

import { CalendarBlankIcon } from "@phosphor-icons/react/dist/ssr/CalendarBlank";
import { CaretDownIcon } from "@phosphor-icons/react/dist/ssr/CaretDown";
import { MapTrifoldIcon } from "@phosphor-icons/react/dist/ssr/MapTrifold";
import { cn } from "cn";
import type { Route } from "next";
import Link from "next/link";

import { getServerApi } from "@/core/api/client/server";
import { Button, buttonVariants } from "@/shared/ui/button";

import {
  attentionItems,
  describeAge,
  feedbackAdministrationHref,
  isMissingData,
  loadOpenFeedback,
  openCounts,
} from "./feedback";
import { OnlineNowValue } from "./overview/components/online-now-value";
import {
  type AttentionItem,
  NeedsAttentionCard,
} from "./overview/needs-attention-card";
import type { OverviewStat } from "./overview/overview-data";
import { OverviewGreeting } from "./overview/overview-greeting";
import { OverviewStatCards } from "./overview/overview-stat-cards";
import { ProgrammeTracksLink } from "./overview/programme-tracks-link";
import {
  readDashboard,
  readWeekAttendance,
} from "./overview/services/overview-api.adapter";
import { weekOf } from "./overview/services/overview-week";
import type { WeekAttendanceRead } from "./overview/types/overview.types";

function firstNameOf(
  displayName: string | null | undefined,
): string | undefined {
  return displayName?.trim().split(/\s+/)[0] || undefined;
}

function countText(count: number | undefined): string {
  return count === undefined ? "—" : String(count);
}

function attendanceStat(attendance: WeekAttendanceRead): OverviewStat {
  const base = { id: "attendance", label: "Attendance" } as const;

  if (attendance.kind === "unavailable") {
    return { ...base, value: "—", caption: "Couldn't load this week" };
  }
  if (attendance.percentage === undefined) {
    return { ...base, value: "—", caption: "No classes finished this week" };
  }

  const classes = attendance.classes === 1 ? "class" : "classes";
  return {
    ...base,
    value: `${attendance.percentage}%`,
    caption: `avg this week · ${attendance.classes} ${classes}`,
  };
}

export async function CohortAdministrationOverview({
  cohortId,
  adminName,
}: {
  cohortId: string;
  adminName?: string | null;
}) {
  const api = await getServerApi();
  const week = weekOf(new Date());
  const [open, dashboard, attendance] = await Promise.all([
    loadOpenFeedback(api),
    readDashboard(api, cohortId),
    readWeekAttendance(api, cohortId, week),
  ]);
  const counts = openCounts(open);
  const reviewStat: OverviewStat = {
    id: "review",
    label: "Needs review",
    value: countText(counts.all),
    caption: `Reports: ${countText(counts.reports)} · Feedback: ${countText(counts.feedback)}`,
  };
  const onlineStat: OverviewStat = {
    id: "online",
    label: "Online now",
    value: <OnlineNowValue cohortId={cohortId} />,
    caption:
      dashboard.kind === "unavailable"
        ? "in this cohort"
        : `of ${dashboard.enrolled} enrolled`,
  };
  const invitesStat: OverviewStat = {
    id: "invites",
    label: "Pending invites",
    value:
      dashboard.kind === "unavailable" ? "—" : String(dashboard.pendingInvites),
    caption:
      dashboard.kind === "unavailable"
        ? "Couldn't load invites"
        : "waiting for an answer",
  };
  const attention: AttentionItem[] = attentionItems(open).map((item) => ({
    id: item.id,
    type: item.type,
    title: item.title,
    age: describeAge(item.createdAt, open.now),
    href: feedbackAdministrationHref(cohortId, {
      tab: item.type === "report" ? "reports" : "feedback",
      itemId: item.id,
    }),
  }));

  return (
    <section
      aria-labelledby="administration-overview-heading"
      className="grid gap-6 p-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="grid gap-1.5">
          <h1
            id="administration-overview-heading"
            className="font-display text-3xl font-semibold"
          >
            <OverviewGreeting firstName={firstNameOf(adminName)} />
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant="outline" size="sm">
            <CalendarBlankIcon aria-hidden />
            {week.label}
            <CaretDownIcon aria-hidden />
          </Button>
          <Link
            href={`/campus/${encodeURIComponent(cohortId)}` as Route}
            className={cn(buttonVariants({ size: "sm" }))}
          >
            <MapTrifoldIcon aria-hidden />
            Open campus
          </Link>
        </div>
      </header>

      <OverviewStatCards
        stats={[
          onlineStat,
          invitesStat,
          attendanceStat(attendance),
          reviewStat,
        ]}
      />

      <NeedsAttentionCard
        items={attention}
        emptyMessage={
          isMissingData(open)
            ? "We couldn't load feedback right now."
            : "Nothing needs attention right now."
        }
      />

      <ProgrammeTracksLink cohortId={cohortId} />
    </section>
  );
}
