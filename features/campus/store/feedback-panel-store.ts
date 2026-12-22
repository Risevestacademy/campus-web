"use client";

import { createStore } from "zustand/vanilla";

export const feedbackPanelStore = createStore<Readonly<{ open: boolean }>>(
  () => ({ open: false }),
);

export function openFeedbackPanel(): void {
  feedbackPanelStore.setState({ open: true });
}

export function closeFeedbackPanel(): void {
  feedbackPanelStore.setState({ open: false });
}
