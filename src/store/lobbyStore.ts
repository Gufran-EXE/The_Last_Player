import { create } from 'zustand'
import type { NoticeChannel, NoticeKind } from '@/data/lobby'
import {
  createSlots,
  findYou,
  firstOpenSlot,
  formatFictionClock,
  occupySlot,
  updateOccupant,
  type Slot,
} from '@/game/systems/lobbyModel'
import { PING_CENTER, stepLoss, stepPing } from '@/game/systems/lobbySim'
import type { Rng } from '@/utils/rng'

export type LobbyPhase = 'connecting' | 'connected' | 'starting'

export interface Notice {
  id: number
  channel: NoticeChannel
  kind: NoticeKind
  text: string
  /** Chat author. */
  author?: string
  /** In-fiction clock, e.g. "02:46:12". */
  stamp: string
}

const MAX_NOTICES = 200
const MAX_PING_HISTORY = 40
let nextNoticeId = 1

export interface LobbyState {
  phase: LobbyPhase
  slots: Slot[]
  selected: number | null
  notices: Notice[]
  elapsedSec: number
  ping: number
  loss: number
  pingHistory: number[]
  countdown: number | null
  chatSent: number
  draftHandle: string

  reset: (handle: string) => void
  setPhase: (phase: LobbyPhase) => void
  /** Put the player in the lowest free slot. Returns the slot index or -1. */
  join: (name: string) => number
  renameYou: (name: string) => void
  setReady: (ready: boolean) => void
  select: (index: number | null) => void
  notify: (channel: NoticeChannel, kind: NoticeKind, text: string, author?: string) => void
  tick: (rng: Rng) => void
  setCountdown: (value: number | null) => void
  setDraftHandle: (value: string) => void
  countChatSent: () => number
}

function initial(handle: string) {
  return {
    phase: 'connecting' as LobbyPhase,
    slots: createSlots(),
    selected: null,
    notices: [] as Notice[],
    elapsedSec: 0,
    ping: PING_CENTER,
    loss: 0,
    pingHistory: [PING_CENTER],
    countdown: null,
    chatSent: 0,
    draftHandle: handle,
  }
}

/** Lobby session state. Never persisted: it is rebuilt every time the lobby opens. */
export const useLobbyStore = create<LobbyState>()((set, get) => ({
  ...initial(''),

  reset: (handle) => set(initial(handle)),
  setPhase: (phase) => set({ phase }),

  join: (name) => {
    const index = firstOpenSlot(get().slots)
    if (index === -1) return -1
    set((s) => ({ slots: occupySlot(s.slots, index, { name, isYou: true, ready: false }) }))
    return index
  },

  renameYou: (name) =>
    set((s) => {
      const index = findYou(s.slots)
      return index === -1 ? s : { slots: updateOccupant(s.slots, index, { name }) }
    }),

  setReady: (ready) =>
    set((s) => {
      const index = findYou(s.slots)
      return index === -1 ? s : { slots: updateOccupant(s.slots, index, { ready }) }
    }),

  select: (selected) => set({ selected }),

  notify: (channel, kind, text, author) =>
    set((s) => {
      const notice: Notice = {
        id: nextNoticeId++,
        channel,
        kind,
        text,
        stamp: formatFictionClock(s.elapsedSec),
        ...(author !== undefined && { author }),
      }
      const notices = [...s.notices, notice]
      return { notices: notices.length > MAX_NOTICES ? notices.slice(-MAX_NOTICES) : notices }
    }),

  tick: (rng) =>
    set((s) => {
      const ping = stepPing(s.ping, rng)
      const history = [...s.pingHistory, ping]
      return {
        elapsedSec: s.elapsedSec + 1,
        ping,
        loss: stepLoss(rng),
        pingHistory: history.length > MAX_PING_HISTORY ? history.slice(-MAX_PING_HISTORY) : history,
      }
    }),

  setCountdown: (countdown) => set({ countdown }),
  setDraftHandle: (draftHandle) => set({ draftHandle }),

  countChatSent: () => {
    const chatSent = get().chatSent + 1
    set({ chatSent })
    return chatSent
  },
}))
