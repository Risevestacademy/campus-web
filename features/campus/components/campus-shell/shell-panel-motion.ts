import type { CSSProperties } from "react";

import { SIDEBAR_WIDTH } from "./sidebar-width";

// The sidebar and chat columns snap to their width: animating width relayouts
// the shell and resizes the map's canvas on every frame. Only the content
// moves, in CSS (opacity and translate run off the main thread the map keeps
// busy), and only when it opens: closing is clipped by the zero-wide column.
export const SHELL_PANEL_WIDTH_STYLE = {
  "--shell-panel-width": `${SIDEBAR_WIDTH}px`,
} as CSSProperties;

export const SHELL_PANEL_CONTENT_TRANSITION =
  "transition-[opacity,translate] duration-(--duration-base) ease-out";

export const SHELL_PANEL_CONTENT_ENTRANCE =
  "animate-in fade-in-0 duration-(--duration-base) ease-out";
