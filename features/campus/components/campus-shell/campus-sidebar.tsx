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
import {
  SHELL_PANEL_CONTENT_TRANSITION,
  SHELL_PANEL_WIDTH_STYLE,
} from "./shell-panel-motion";
import { SIDEBAR_WIDTH } from "./sidebar-width";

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
    <div
      data-slot="campus-sidebar"
      style={SHELL_PANEL_WIDTH_STYLE}
      className={cn(
        "bg-shell-panel border-shell-line shrink-0 overflow-hidden rounded-xl border",
        isOpen ? "w-(--shell-panel-width)" : "w-0",
      )}
    >
      <div
        style={{ width: SIDEBAR_WIDTH }}
        className={cn(
          "flex h-full flex-col",
          SHELL_PANEL_CONTENT_TRANSITION,
          !isOpen && "pointer-events-none opacity-0 motion-safe:-translate-x-3",
        )}
      >
        {sidebarMode === "admin" && administrationPanel
          ? administrationPanel
          : panels[activePanel]}
      </div>
    </div>
  );
}
