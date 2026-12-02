import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { gameEvents } from '@/game/events/EventManager'
import { getSanityTier, SANITY_MAX } from '@/game/systems/sanity'
import { clamp } from '@/utils/math'
import { persistOptions } from './persist'

export interface SanityState {
  value: number
  adjust: (delta: number) => void
  set: (value: number) => void
  reset: () => void
}

export const useSanityStore = create<SanityState>()(
  persist(
    (set, get) => {
      const apply = (next: number) => {
        const before = getSanityTier(get().value)
        const value = clamp(next, 0, SANITY_MAX)
        set({ value })
        const after = getSanityTier(value)
        if (after !== before) gameEvents.emit('sanity:tier', { tier: after })
      }
      return {
        value: SANITY_MAX,
        adjust: (delta) => apply(get().value + delta),
        set: (value) => apply(value),
        reset: () => apply(SANITY_MAX),
      }
    },
    persistOptions<SanityState, { value: number }>('sanity', {
      partialize: (s) => ({ value: s.value }),
    }),
  ),
)
