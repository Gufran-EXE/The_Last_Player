import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { gameEvents } from '@/game/events/EventManager'
import type {
  ActId,
  Axes,
  Checkpoint,
  DecisionRecord,
  EndingId,
  FlagValue,
  ZoneId,
} from '@/types/game'
import { DEFAULT_HANDLE } from '@/utils/handle'
import { newSeed } from '@/utils/rng'
import { persistOptions } from './persist'

export interface RunStats {
  playMs: number
  catches: number
  deaths: number
}

/** Everything that describes a single run. Reset by `startNewGame`. */
export interface RunData {
  seed: number
  handle: string
  act: ActId
  zone: ZoneId
  checkpoint: Checkpoint | null
  flags: Record<string, FlagValue>
  decisions: Record<string, DecisionRecord>
  axes: Axes
  firedBeats: string[]
  consumedInteractables: string[]
  solvedPuzzles: string[]
  stats: RunStats
}

/** Meta data that survives new runs. */
export interface MetaData {
  endingsSeen: EndingId[]
  contentWarningAccepted: boolean
}

export type GameData = RunData & MetaData

export interface GameState extends GameData {
  acceptContentWarning: () => void
  setHandle: (handle: string) => void
  setAct: (act: ActId) => void
  setZone: (zone: ZoneId) => void
  setFlag: (key: string, value: FlagValue) => void
  recordDecision: (id: string, choice: string) => void
  adjustAxis: (axis: keyof Axes, delta: number) => void
  markBeatFired: (id: string) => void
  markInteractableConsumed: (id: string) => void
  markPuzzleSolved: (id: string) => void
  setCheckpoint: (checkpoint: Checkpoint) => void
  addPlayTime: (ms: number) => void
  recordCatch: () => void
  recordEnding: (ending: EndingId) => void
  /** Reset the run but keep meta data (endings seen, content warning). */
  startNewGame: () => void
  hasProgress: () => boolean
}

export function createInitialRun(): RunData {
  return {
    seed: newSeed(),
    handle: DEFAULT_HANDLE,
    act: 0,
    zone: 'hollow',
    checkpoint: null,
    flags: {},
    decisions: {},
    axes: { trust: 0, empathy: 0, curiosity: 0, fear: 0 },
    firedBeats: [],
    consumedInteractables: [],
    solvedPuzzles: [],
    stats: { playMs: 0, catches: 0, deaths: 0 },
  }
}

const addUnique = (list: string[], id: string): string[] => (list.includes(id) ? list : [...list, id])

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      ...createInitialRun(),
      endingsSeen: [],
      contentWarningAccepted: false,

      acceptContentWarning: () => set({ contentWarningAccepted: true }),
      setHandle: (handle) => set({ handle }),
      setAct: (act) => {
        if (get().act === act) return
        set({ act })
        gameEvents.emit('act:changed', { act })
      },
      setZone: (zone) => set({ zone }),
      setFlag: (key, value) => set((s) => ({ flags: { ...s.flags, [key]: value } })),
      recordDecision: (id, choice) => {
        if (get().decisions[id]) return
        set((s) => ({ decisions: { ...s.decisions, [id]: { choice, act: s.act } } }))
        gameEvents.emit('decision:made', { id, choice })
      },
      adjustAxis: (axis, delta) => set((s) => ({ axes: { ...s.axes, [axis]: s.axes[axis] + delta } })),
      markBeatFired: (id) => {
        if (get().firedBeats.includes(id)) return
        set((s) => ({ firedBeats: addUnique(s.firedBeats, id) }))
        gameEvents.emit('beat:fired', { id })
      },
      markInteractableConsumed: (id) =>
        set((s) => ({ consumedInteractables: addUnique(s.consumedInteractables, id) })),
      markPuzzleSolved: (id) => {
        if (get().solvedPuzzles.includes(id)) return
        set((s) => ({ solvedPuzzles: addUnique(s.solvedPuzzles, id) }))
        gameEvents.emit('puzzle:solved', { id })
      },
      setCheckpoint: (checkpoint) => {
        set({ checkpoint })
        gameEvents.emit('checkpoint:saved', { id: checkpoint.id })
      },
      addPlayTime: (ms) => set((s) => ({ stats: { ...s.stats, playMs: s.stats.playMs + ms } })),
      recordCatch: () =>
        set((s) => ({ stats: { ...s.stats, catches: s.stats.catches + 1, deaths: s.stats.deaths + 1 } })),
      recordEnding: (ending) =>
        set((s) => ({
          endingsSeen: s.endingsSeen.includes(ending) ? s.endingsSeen : [...s.endingsSeen, ending],
        })),
      startNewGame: () => set(createInitialRun()),
      hasProgress: () => get().act > 0 || get().checkpoint !== null,
    }),
    persistOptions<GameState, GameData>('game', {
      partialize: (s) => ({
        seed: s.seed,
        handle: s.handle,
        act: s.act,
        zone: s.zone,
        checkpoint: s.checkpoint,
        flags: s.flags,
        decisions: s.decisions,
        axes: s.axes,
        firedBeats: s.firedBeats,
        consumedInteractables: s.consumedInteractables,
        solvedPuzzles: s.solvedPuzzles,
        stats: s.stats,
        endingsSeen: s.endingsSeen,
        contentWarningAccepted: s.contentWarningAccepted,
      }),
    }),
  ),
)
