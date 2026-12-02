import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { gameEvents } from '@/game/events/EventManager'
import { persistOptions } from './persist'

export interface InventoryData {
  items: string[]
  batteries: number
}

export interface InventoryState extends InventoryData {
  addItem: (id: string) => void
  removeItem: (id: string) => void
  hasItem: (id: string) => boolean
  addBatteries: (count: number) => void
  reset: () => void
}

const initial = (): InventoryData => ({ items: [], batteries: 0 })

export const useInventoryStore = create<InventoryState>()(
  persist(
    (set, get) => ({
      ...initial(),
      addItem: (id) => {
        if (get().items.includes(id)) return
        set((s) => ({ items: [...s.items, id] }))
        gameEvents.emit('item:added', { id })
      },
      removeItem: (id) => set((s) => ({ items: s.items.filter((item) => item !== id) })),
      hasItem: (id) => get().items.includes(id),
      addBatteries: (count) => set((s) => ({ batteries: Math.max(0, s.batteries + count) })),
      reset: () => set(initial()),
    }),
    persistOptions<InventoryState, InventoryData>('inventory', {
      partialize: (s) => ({ items: s.items, batteries: s.batteries }),
    }),
  ),
)
