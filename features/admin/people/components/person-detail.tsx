import { CaretLeftIcon } from "@phosphor-icons/react/dist/ssr/CaretLeft";
import { EnvelopeSimpleIcon } from "@phosphor-icons/react/dist/ssr/EnvelopeSimple";
import { cn } from "cn";
import Link from "next/link";

import { COHORT_ROLE_LABELS } from "@/core/api/schemas";
import { avatarToneOf, initialOf } from "@/shared/lib/avatar";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
import { buttonVariants } from "@/shared/ui/button";

import { LocalClassTime } from "../../local-time";
import { RoleBadge } from "../../role-badge";
import { personFirstName, personName } from "../people-format";
import { peopleHref } from "../people-href";
import {
  attendanceStats,
  classMinutes,
  minutesInClass,
  recentRuns,
} from "../services/person-attendance-view.service";
import type { Person } from "../types/people.types";
import type {
  AttendanceRun,
  PersonAttendanceRead,
} from "../types/person-attendance.types";
import { PersonStatus } from "./person-status";

const PANEL = "border-border rounded-3xl border p-6 dark:border-shell-line";

const OUTCOMES: Readonly<
  Record<AttendanceRun["status"], { label: string; className: string }>
> = {
  absent: {
    label: "Absent",
    className: "text-error-700 dark:text-error-300",
  },
  partial: {
    label: "Partial",
    className: "text-lemon-800 dark:text-lemon-300",
  },
  present: {
    label: "Present",
    className: "text-success-700 dark:text-success-300",
  },
};

export function PersonDetail({
  cohortId,
  cohortName,
  person,
  attendance,
}: {
  cohortId: string;
  cohortName: string;
  person: Person;
  attendance: PersonAttendanceRead;
}) {
  const name = personName(person);
  const firstName = personFirstName(person);
  const stats = attendanceStats(attendance);
  const runs = attendance.kind === "loaded" ? recentRuns(attendance) : [];

  return (
    <section
      aria-labelledby="person-heading"
      className="grid content-start gap-6 p-10"
    >
      <header className="grid gap-2">
        <Link
          href={peopleHref(cohortId)}
          className="text-primary dark:text-cobalt-300 inline-flex w-fit items-center gap-1 text-sm font-medium"
        >
          <CaretLeftIcon aria-hidden size={14} />
          People
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1
              id="person-heading"
              className="font-display text-3xl font-semibold [overflow-wrap:anywhere]"
            >
              {name}
            </h1>
            <p className="text-foreground-secondary mt-1">
              {[
                person.role ? COHORT_ROLE_LABELS[person.role] : undefined,
                person.trackName,
                cohortName,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <a
            href={`mailto:${person.email}`}
            className={buttonVariants({ variant: "outline" })}
          >
            <EnvelopeSimpleIcon aria-hidden size={18} />
            Email {firstName}
          </a>
        </div>
      </header>

      <div className={cn(PANEL, "flex flex-wrap items-center gap-5")}>
        <Avatar className="size-20">
          {person.avatarUrl ? (
            <AvatarImage src={person.avatarUrl} alt="" />
          ) : null}
          <AvatarFallback className={cn(avatarToneOf(person.id), "text-3xl")}>
            {initialOf(name)}
          </AvatarFallback>
        </Avatar>
        <div className="grid gap-2">
          <p className="flex flex-wrap items-center gap-3">
            <span className="[overflow-wrap:anywhere]">{person.email}</span>
            <RoleBadge person={person} />
          </p>
          <PersonStatus
            cohortId={cohortId}
            userId={person.id}
            className="text-foreground-secondary"
          />
        </div>
      </div>

      <dl className="grid gap-4 sm:grid-cols-3">
        {stats.map(({ label, value, unit, note }) => (
          <div key={label} className={PANEL}>
            <dt className="text-foreground-secondary">{label}</dt>
            <dd className="mt-3">
              <span className="text-4xl font-semibold">{value}</span>
              {unit ? (
                <span className="text-foreground-secondary ml-2">{unit}</span>
              ) : null}
              <p className="text-foreground-secondary mt-3 text-sm">{note}</p>
            </dd>
          </div>
        ))}
      </dl>

      <div className={PANEL}>
        <h2 className="text-xl font-semibold">Attendance history</h2>
        {attendance.kind === "unavailable" ? (
          <p className="text-foreground-secondary mt-4">
            We couldn&apos;t load this person&apos;s attendance. Try again.
          </p>
        ) : attendance.classes === 0 ? (
          <p className="text-foreground-secondary mt-4">
            No class has been tallied for {firstName} yet. A class is tallied
            once it has ended.
          </p>
        ) : runs.length === 0 ? (
          <p className="text-foreground-secondary mt-4">
            The classes behind these figures couldn&apos;t be listed.
          </p>
        ) : (
          <ul className="mt-4 grid">
            {runs.map((run) => {
              const outcome = OUTCOMES[run.status];

              return (
                <li
                  key={run.id}
                  className="border-border dark:border-shell-line flex items-center justify-between gap-4 border-b py-4 last:border-b-0"
                >
                  <div className="flex gap-6">
                    <p className="w-28 shrink-0">
                      <LocalClassTime
                        startsAt={run.startsAt}
                        endsAt={run.endsAt}
                      />
                    </p>
                    <p>
                      {run.title}
                      <span className="text-foreground-secondary block text-sm">
                        Time in class {minutesInClass(run)} of{" "}
                        {classMinutes(run)} min
                      </span>
                    </p>
                  </div>
                  <span className={cn("font-medium", outcome.className)}>
                    {outcome.label}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
