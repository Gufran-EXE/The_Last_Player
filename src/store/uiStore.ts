import { create } from 'zustand'

/** Transient UI state (not persisted): pause menu, journal visibility. */
export interface UiState {
  paused: boolean
  journalOpen: boolean
  pause: () => void
  resume: () => void
  togglePause: () => void
  setJournalOpen: (open: boolean) => void
  reset: () => void
}

export const useUiStore = create<UiState>()((set) => ({
  paused: false,
  journalOpen: false,
  pause: () => set({ paused: true }),
  resume: () => set({ paused: false }),
  togglePause: () => set((s) => ({ paused: !s.paused })),
  setJournalOpen: (journalOpen) => set({ journalOpen }),
  reset: () => set({ paused: false, journalOpen: false }),
}))
