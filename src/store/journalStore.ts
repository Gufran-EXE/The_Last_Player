import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { gameEvents } from '@/game/events/EventManager'
import { persistOptions } from './persist'

export interface CollectedClue {
  read: boolean
  /** Collection order (1-based). Used for sorting; never a real-world timestamp. */
  order: number
}

export interface JournalData {
  collected: Record<string, CollectedClue>
  links: [string, string][]
  deductions: string[]
}

export interface JournalState extends JournalData {
  collectClue: (id: string) => void
  markRead: (id: string) => void
  hasClue: (id: string) => boolean
  addLink: (a: string, b: string) => void
  addDeduction: (id: string) => void
  reset: () => void
}

const initial = (): JournalData => ({ collected: {}, links: [], deductions: [] })

export const useJournalStore = create<JournalState>()(
  persist(
    (set, get) => ({
      ...initial(),
      collectClue: (id) => {
        if (get().collected[id]) return
        set((s) => ({
          collected: { ...s.collected, [id]: { read: false, order: Object.keys(s.collected).length + 1 } },
        }))
        gameEvents.emit('clue:collected', { id })
      },
      markRead: (id) =>
        set((s) => {
          const clue = s.collected[id]
          if (!clue || clue.read) return s
          return { collected: { ...s.collected, [id]: { ...clue, read: true } } }
        }),
      hasClue: (id) => id in get().collected,
      addLink: (a, b) =>
        set((s) => {
          const exists = s.links.some(([x, y]) => (x === a && y === b) || (x === b && y === a))
          return exists ? s : { links: [...s.links, [a, b]] }
        }),
      addDeduction: (id) =>
        set((s) => (s.deductions.includes(id) ? s : { deductions: [...s.deductions, id] })),
      reset: () => set(initial()),
    }),
    persistOptions<JournalState, JournalData>('journal', {
      partialize: (s) => ({ collected: s.collected, links: s.links, deductions: s.deductions }),
    }),
  ),
)
