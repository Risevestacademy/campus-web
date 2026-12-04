"use client";

import { cn } from "cn";
import { motion, useReducedMotionConfig } from "motion/react";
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
import { SIDEBAR_WIDTH } from "./sidebar-width";

const SIDEBAR_TRANSITION = {
  type: "spring",
  stiffness: 420,
  damping: 42,
} as const;
const SIDEBAR_CONTENT_TRANSITION = {
  duration: 0.2,
  ease: "easeInOut",
} as const;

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
  const reduceMotion = Boolean(useReducedMotionConfig());
  const activePanel = useActivePanel(initialPanel);
  const sidebarMode = useSidebarMode(
    initialMode,
    administrationPanel !== undefined,
  );

  return (
    <motion.div
      data-slot="campus-sidebar"
      initial={false}
      animate={{ width: isOpen ? SIDEBAR_WIDTH : 0 }}
      transition={reduceMotion ? { duration: 0 } : SIDEBAR_TRANSITION}
      className="bg-shell-panel border-shell-line shrink-0 overflow-hidden rounded-xl border"
    >
      <motion.div
        initial={false}
        animate={{ opacity: isOpen ? 1 : 0 }}
        transition={SIDEBAR_CONTENT_TRANSITION}
        style={{ width: SIDEBAR_WIDTH }}
        className={cn("flex h-full flex-col", !isOpen && "pointer-events-none")}
      >
        {sidebarMode === "admin" && administrationPanel
          ? administrationPanel
          : panels[activePanel]}
      </motion.div>
    </motion.div>
  );
}
