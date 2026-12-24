import Link from "next/link";

import { avatarToneOf, initialOf } from "@/shared/lib/avatar";
import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import { buttonVariants } from "@/shared/ui/button";

import { describeAge, reportedNameOf } from "../feedback-format";
import { feedbackAdministrationHref } from "../feedback-href";
import type { FeedbackFilter, FeedbackPage } from "../types/feedback.types";
import { FeedbackStatusLabel } from "./feedback-status-label";

export function ReportsTable({
  cohortId,
  filter,
  page,
  now,
}: {
  cohortId: string;
  filter: FeedbackFilter;
  page: FeedbackPage;
  now: number;
}) {
  return (
    <div className="border-border dark:border-shell-line overflow-x-auto rounded-3xl border p-3">
      <table className="w-full min-w-208 border-separate border-spacing-0 text-left text-sm">
        <caption className="sr-only">Reports</caption>
        <thead>
          <tr className="text-foreground-secondary text-xs tracking-wider uppercase">
            <th
              scope="col"
              className="dark:bg-shell-hover min-w-44 rounded-l-[0.5rem] bg-[#EFFAFF] px-4 py-3 font-medium"
            >
              Report
            </th>
            <th
              scope="col"
              className="dark:bg-shell-hover min-w-40 bg-[#EFFAFF] px-4 py-3 font-medium"
            >
              Reported
            </th>
            <th
              scope="col"
              className="dark:bg-shell-hover min-w-32 bg-[#EFFAFF] px-4 py-3 font-medium"
            >
              Where
            </th>
            <th
              scope="col"
              className="dark:bg-shell-hover bg-[#EFFAFF] px-4 py-3 font-medium"
            >
              Status
            </th>
            <th
              scope="col"
              className="dark:bg-shell-hover bg-[#EFFAFF] px-4 py-3 font-medium"
            >
              Received
            </th>
            <th
              scope="col"
              className="dark:bg-shell-hover rounded-r-[0.5rem] bg-[#EFFAFF] px-4 py-3"
            >
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {page.items.map((report) => {
            const reportedName = reportedNameOf(report);

            return (
              <tr key={report.id} className="group/row">
                <td className="border-border dark:border-shell-line border-b px-4 py-4 font-medium [overflow-wrap:anywhere] group-last/row:border-b-0">
                  {report.title}
                </td>
                <td className="border-border dark:border-shell-line border-b px-4 py-4 group-last/row:border-b-0">
                  {reportedName ? (
                    <span className="flex items-center gap-3">
                      <Avatar size="default">
                        <AvatarFallback
                          className={avatarToneOf(
                            report.reportedUser?.id ?? reportedName,
                          )}
                        >
                          {initialOf(reportedName)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="font-medium [overflow-wrap:anywhere]">
                        {reportedName}
                      </span>
                    </span>
                  ) : (
                    <span className="text-foreground-secondary">Not named</span>
                  )}
                </td>
                <td className="border-border text-foreground-secondary dark:border-shell-line border-b px-4 py-4 [overflow-wrap:anywhere] group-last/row:border-b-0">
                  {report.about ?? "—"}
                </td>
                <td className="border-border dark:border-shell-line border-b px-4 py-4 group-last/row:border-b-0">
                  <FeedbackStatusLabel status={report.status} />
                </td>
                <td className="border-border text-foreground-secondary dark:border-shell-line border-b px-4 py-4 group-last/row:border-b-0">
                  {describeAge(report.createdAt, now)}
                </td>
                <td className="border-border dark:border-shell-line border-b px-4 py-4 text-right group-last/row:border-b-0">
                  <Link
                    href={feedbackAdministrationHref(cohortId, {
                      tab: "reports",
                      filter,
                      page: page.page,
                      itemId: report.id,
                    })}
                    aria-label={`Review ${report.title}`}
                    className={buttonVariants({
                      variant: "outline",
                      size: "sm",
                    })}
                  >
                    Review
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
