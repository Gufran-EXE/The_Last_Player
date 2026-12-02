import { create } from 'zustand'
import type { ChatLine, ChatScript } from '@/data/chatScripts'

/**
 * The in-game chat. The store only holds state; hooks/useChatRunner.ts plays scripts line by line,
 * applies choices and records decisions.
 */

export type ChatTone = 'entity' | 'system' | 'player'

export interface ChatMessage {
  id: number
  from: string
  text: string
  tone: ChatTone
}

export interface ActiveScript {
  script: ChatScript
  pending: ChatLine[]
  showingChoices: boolean
  answered: boolean
  /** Remaining ms on a timed choice, or null. */
  deadlineMs: number | null
  picked: number | null
}

export interface ChatState {
  messages: ChatMessage[]
  queue: string[]
  active: ActiveScript | null

  enqueue: (id: string) => void
  begin: (script: ChatScript) => void
  say: (message: Omit<ChatMessage, 'id'>) => void
  setActive: (active: ActiveScript | null) => void
  pick: (index: number) => void
  drop: (id: string) => void
  reset: () => void
}

let messageId = 1
const MAX_MESSAGES = 60

export const useChatStore = create<ChatState>()((set, get) => ({
  messages: [],
  queue: [],
  active: null,

  enqueue: (id) => {
    const s = get()
    if (s.queue.includes(id) || s.active?.script.id === id) return
    set({ queue: [...s.queue, id] })
  },
  begin: (script) =>
    set((s) => ({
      queue: s.queue.filter((id) => id !== script.id),
      active: { script, pending: [...script.lines], showingChoices: false, answered: false, deadlineMs: null, picked: null },
    })),
  say: (message) => set((s) => ({ messages: [...s.messages.slice(-(MAX_MESSAGES - 1)), { ...message, id: messageId++ }] })),
  setActive: (active) => set({ active }),
  pick: (index) =>
    set((s) => (s.active?.showingChoices && s.active.picked === null ? { active: { ...s.active, picked: index } } : s)),
  drop: (id) => set((s) => ({ queue: s.queue.filter((q) => q !== id) })),
  reset: () => set({ messages: [], queue: [], active: null }),
}))
