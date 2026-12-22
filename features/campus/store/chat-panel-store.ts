"use client";

import { createStore } from "zustand/vanilla";
import { shallow } from "zustand/vanilla/shallow";

export const CHAT_TABS = ["chat", "people", "resources"] as const;
export type ChatTab = (typeof CHAT_TABS)[number];

// Not saved. Whether it is open and which tab shows are reset when the panel
// leaves the screen, so it opens closed on every visit. Opening it never changes
// the member's saved sidebar choice, so the sidebar returns by itself once chat
// closes. The draft (what the member typed and has not sent) and the newest line
// read are kept per cohort, so one cohort's words never show in another and
// nothing typed is lost by leaving. Like everything said in chat they stay in
// memory and never reach storage.
type ChatPanelState = Readonly<{
  // Files that answered 410 when opened: the call ended and let them go.
  goneFileIds: readonly string[];
  // By cohort id.
  drafts: Readonly<Record<string, string>>;
  open: boolean;
  // By cohort id: the newest line seen with the Chat tab showing.
  readThroughIds: Readonly<Record<string, string | null>>;
  tab: ChatTab;
}>;

const INITIAL_STATE: ChatPanelState = {
  goneFileIds: [],
  drafts: {},
  open: false,
  readThroughIds: {},
  tab: "chat",
};

export const chatPanelStore = createStore<ChatPanelState>(() => INITIAL_STATE);

// A change that alters nothing keeps the same state, so nobody is told.
function update(change: Partial<ChatPanelState>): void {
  chatPanelStore.setState((state) => {
    const next = { ...state, ...change };
    return shallow(next, state) ? state : next;
  });
}

export function draftOf(state: ChatPanelState, cohortId: string): string {
  return state.drafts[cohortId] ?? "";
}

export function readThroughOf(
  state: ChatPanelState,
  cohortId: string,
): string | null {
  return state.readThroughIds[cohortId] ?? null;
}

export function getChatDraft(cohortId: string): string {
  return draftOf(chatPanelStore.getState(), cohortId);
}

export function getChatReadThrough(cohortId: string): string | null {
  return readThroughOf(chatPanelStore.getState(), cohortId);
}

export function setChatDraft(cohortId: string, draft: string): void {
  if (draft === getChatDraft(cohortId)) return;

  const { drafts } = chatPanelStore.getState();
  update({ drafts: { ...drafts, [cohortId]: draft } });
}

export function markChatReadThrough(
  cohortId: string,
  readThroughId: string | null,
): void {
  if (readThroughId === getChatReadThrough(cohortId)) return;

  const { readThroughIds } = chatPanelStore.getState();
  update({ readThroughIds: { ...readThroughIds, [cohortId]: readThroughId } });
}

export function markFileGone(mediaId: string): void {
  const { goneFileIds } = chatPanelStore.getState();
  if (goneFileIds.includes(mediaId)) return;
  update({ goneFileIds: [...goneFileIds, mediaId] });
}

export function openChat(): void {
  update({ open: true });
}

export function closeChat(): void {
  update({ open: false });
}

export function toggleChat(): void {
  update({ open: !chatPanelStore.getState().open });
}

// Leaving the Active Campus (another page, another cohort) closes the panel:
// the store outlives the page, and another page has no way to close it.
export function resetChat(): void {
  update({ open: false, tab: "chat" });
}

export function setChatTab(tab: ChatTab): void {
  update({ tab });
}
