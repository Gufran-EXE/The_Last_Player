import { create } from 'zustand'
import type { ArrivalStage } from '@/game/systems/arrivalSchedule'

export type IntruderSlotState = 'hidden' | 'incoming' | 'connected'
export type KickStage = 'idle' | 'removing' | 'error' | 'host' | 'done'

/**
 * PLAYER_13's presence in the lobby. Separate from the lobby store so the twelve-slot rules stay
 * simple. Not persisted: the `player13Seen` flag in the game store decides the returning-player case.
 */
export interface IntruderState {
  stage: ArrivalStage
  /** True once the scripted sequence has been started for this lobby visit. */
  started: boolean
  slot: IntruderSlotState
  /** Shown instead of the real player count while the count is "wrong". */
  countOverride: string | null
  banner: string | null
  /** Bumped to request a short slice glitch of `ms` milliseconds. */
  glitch: { seq: number; ms: number }
  kick: KickStage
  kickAttempts: number
  /** Revealed by the first failed kick. */
  hostRevealed: boolean
  /** The profile reveals slowly only the first time it is opened. */
  profileSeen: boolean

  reset: () => void
  /** Start the scripted arrival. Returns false if it already ran or PLAYER_13 is already here. */
  begin: () => boolean
  /** Returning players: PLAYER_13 is simply already here. */
  placeNow: () => void
  setStage: (stage: ArrivalStage) => void
  setSlot: (slot: IntruderSlotState) => void
  setCountOverride: (value: string | null) => void
  setBanner: (text: string | null) => void
  glitchFor: (ms: number) => void
  setKick: (stage: KickStage) => void
  countKick: () => number
  revealHost: () => void
  markProfileSeen: () => void
}

const initial = () => ({
  stage: 'none' as ArrivalStage,
  started: false,
  slot: 'hidden' as IntruderSlotState,
  countOverride: null,
  banner: null,
  glitch: { seq: 0, ms: 0 },
  kick: 'idle' as KickStage,
  kickAttempts: 0,
  hostRevealed: false,
  profileSeen: false,
})

export const useIntruderStore = create<IntruderState>()((set, get) => ({
  ...initial(),

  reset: () => set(initial()),

  begin: () => {
    const s = get()
    if (s.started || s.stage !== 'none') return false
    set({ started: true, stage: 'dim' })
    return true
  },

  placeNow: () => set({ stage: 'present', slot: 'connected', countOverride: null }),
  setStage: (stage) => set({ stage }),
  setSlot: (slot) => set({ slot }),
  setCountOverride: (countOverride) => set({ countOverride }),
  setBanner: (banner) => set({ banner }),
  glitchFor: (ms) => set((s) => ({ glitch: { seq: s.glitch.seq + 1, ms } })),
  setKick: (kick) => set({ kick }),
  countKick: () => {
    const kickAttempts = get().kickAttempts + 1
    set({ kickAttempts })
    return kickAttempts
  },
  revealHost: () => set({ hostRevealed: true }),
  markProfileSeen: () => set({ profileSeen: true }),
}))
