import { cn } from "cn";
import type { CSSProperties, HTMLAttributes } from "react";

import { SIDEBAR_WIDTH } from "./sidebar-width";

const PANEL_WIDTH = {
  "--shell-panel-width": `${SIDEBAR_WIDTH}px`,
} as CSSProperties;

type ShellPanelProps = HTMLAttributes<HTMLElement> & {
  as?: "aside" | "div";
  open?: boolean;
};

// The sidebar and chat columns snap to their width: animating width relayouts
// the shell and resizes the map's canvas on every frame. Content inside keeps
// the full width (`w-(--shell-panel-width)`) and does its own motion.
export function ShellPanel({
  as: Element = "div",
  open = true,
  className,
  style,
  ...props
}: ShellPanelProps) {
  return (
    <Element
      {...props}
      style={{ ...PANEL_WIDTH, ...style }}
      className={cn(
        "bg-shell-panel border-shell-line shrink-0 overflow-hidden rounded-xl border",
        open ? "w-(--shell-panel-width)" : "w-0",
        className,
      )}
    />
  );
}
