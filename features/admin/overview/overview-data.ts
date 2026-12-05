import type { ReactNode } from "react";

export type OverviewStatId = "online" | "invites" | "attendance" | "review";

export interface OverviewStat {
  id: OverviewStatId;
  label: string;
  value: ReactNode;
  caption: ReactNode;
}
