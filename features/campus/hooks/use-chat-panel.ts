import { useStore } from "zustand";

import {
  chatPanelStore,
  type ChatTab,
  draftOf,
  readThroughOf,
} from "../store/chat-panel-store";

export function useChatOpen(): boolean {
  return useStore(chatPanelStore, (state) => state.open);
}

export function useChatTab(): ChatTab {
  return useStore(chatPanelStore, (state) => state.tab);
}

export function useChatDraft(cohortId: string): string {
  return useStore(chatPanelStore, (state) => draftOf(state, cohortId));
}

export function useChatReadThrough(cohortId: string): string | null {
  return useStore(chatPanelStore, (state) => readThroughOf(state, cohortId));
}

export function useGoneFileIds(): readonly string[] {
  return useStore(chatPanelStore, (state) => state.goneFileIds);
}
