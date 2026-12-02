import { create } from 'zustand'
import type { PuzzleId } from '@/data/puzzles'
import type { EntityState, ZoneId } from '@/types/game'

/**
 * Transient in-game UI state: overlays, HUD readouts (published at about 4 Hz by the 3D loop),
 * the current interaction target and short notices. Never persisted.
 */

export type Overlay =
  | { type: 'read'; clueId: string }
  | { type: 'puzzle'; id: PuzzleId }
  | { type: 'journal' }
  | { type: 'console' }

export interface PlayNotice {
  id: number
  text: string
  at: number
}

export interface HudSnapshot {
  stamina: number
  battery: number
  flashlightOn: boolean
  crouched: boolean
  hidden: boolean
  breath: number
  /** 0 when PLAYER_13 is far or unseen, 1 when it is on top of you. */
  threat: number
}

export interface PlayState {
  overlay: Overlay | null
  target: string | null
  lockedHint: { text: string; at: number } | null
  notices: PlayNotice[]
  hud: HudSnapshot
  entityState: EntityState
  caughtSeq: number
  actCard: { zone: ZoneId; seq: number } | null
  pointerLocked: boolean

  openOverlay: (overlay: Overlay) => void
  closeOverlay: () => void
  setTarget: (id: string | null) => void
  showLocked: (text: string) => void
  notify: (text: string) => void
  setHud: (hud: HudSnapshot) => void
  setEntityState: (state: EntityState) => void
  signalCaught: () => void
  showActCard: (zone: ZoneId) => void
  setPointerLocked: (locked: boolean) => void
  reset: () => void
}

let noticeId = 1
const now = () => (typeof performance !== 'undefined' ? performance.now() : 0)

const initial = () => ({
  overlay: null,
  target: null,
  lockedHint: null,
  notices: [] as PlayNotice[],
  hud: { stamina: 100, battery: 100, flashlightOn: true, crouched: false, hidden: false, breath: 0, threat: 0 },
  entityState: 'Dormant' as EntityState,
  caughtSeq: 0,
  actCard: null,
  pointerLocked: false,
})

export const usePlayStore = create<PlayState>()((set) => ({
  ...initial(),
  openOverlay: (overlay) => set({ overlay, target: null }),
  closeOverlay: () => set({ overlay: null }),
  setTarget: (target) => set((s) => (s.target === target ? s : { target })),
  showLocked: (text) => set({ lockedHint: { text, at: now() } }),
  notify: (text) =>
    set((s) => ({ notices: [...s.notices.slice(-3), { id: noticeId++, text, at: now() }] })),
  setHud: (hud) => set({ hud }),
  setEntityState: (entityState) => set((s) => (s.entityState === entityState ? s : { entityState })),
  signalCaught: () => set((s) => ({ caughtSeq: s.caughtSeq + 1 })),
  showActCard: (zone) => set((s) => ({ actCard: { zone, seq: (s.actCard?.seq ?? 0) + 1 } })),
  setPointerLocked: (pointerLocked) => set({ pointerLocked }),
  reset: () => set(initial()),
}))
