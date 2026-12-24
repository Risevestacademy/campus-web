"use client";

import { cn } from "cn";
import type { ReactNode } from "react";

import {
  useActivePanel,
  useSidebarMode,
  useSidebarVisible,
} from "../../hooks/use-sidebar-state";
import type {
  SidebarMode,
  SidebarPanelId,
} from "../../store/sidebar-preferences";
import { ShellPanel } from "./shell-panel";

type CampusSidebarProps = {
  administrationPanel?: ReactNode;
  initialMode?: SidebarMode;
  initialPanel?: SidebarPanelId;
  panels: Record<SidebarPanelId, ReactNode>;
};

export function CampusSidebar({
  administrationPanel,
  initialMode,
  initialPanel,
  panels,
}: CampusSidebarProps) {
  const isOpen = useSidebarVisible();
  const activePanel = useActivePanel(initialPanel);
  const sidebarMode = useSidebarMode(
    initialMode,
    administrationPanel !== undefined,
  );

  return (
    <ShellPanel data-slot="campus-sidebar" open={isOpen}>
      {/* Closing is clipped by the zero-wide column, so only opening is seen. */}
      <div
        inert={!isOpen}
        className={cn(
          "flex h-full w-(--shell-panel-width) flex-col transition-[opacity,translate] duration-(--duration-base) ease-out",
          !isOpen && "opacity-0 motion-safe:-translate-x-3",
        )}
      >
        {sidebarMode === "admin" && administrationPanel
          ? administrationPanel
          : panels[activePanel]}
      </div>
    </ShellPanel>
  );
}
