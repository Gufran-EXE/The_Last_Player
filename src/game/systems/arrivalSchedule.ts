import type { SoundId } from '@/audio/sounds'
import type { NoticeChannel, NoticeKind } from '@/data/lobby'

/**
 * The PLAYER_13 arrival, directed as a fixed timeline of steps. Pure data, no timers and no React:
 * `hooks/useArrivalEvent.ts` plays it back, and the tests check its order and pacing.
 */

/** Ordered stages of the event. The UI reads the current stage to decide what to show. */
export const ARRIVAL_STAGES = [
  'none',
  'dim',
  'flicker',
  'incoming',
  'count',
  'slot',
  'overflow',
  'frozen',
  'aftermath',
  'present',
] as const

export type ArrivalStage = (typeof ARRIVAL_STAGES)[number]

export function stageAtLeast(current: ArrivalStage, target: ArrivalStage): boolean {
  return ARRIVAL_STAGES.indexOf(current) >= ARRIVAL_STAGES.indexOf(target)
}

/** True while the scripted sequence is playing (not before, not after). */
export function isArrivalRunning(stage: ArrivalStage): boolean {
  return stage !== 'none' && stage !== 'present'
}

export type ArrivalAction =
  | { type: 'stage'; stage: ArrivalStage }
  | { type: 'fade'; id: SoundId; volume: number; ms: number }
  | { type: 'play'; id: SoundId; volume?: number; rate?: number; fadeInMs?: number }
  | { type: 'stop'; id: SoundId; fadeMs: number }
  | { type: 'notice'; channel: NoticeChannel; kind: NoticeKind; text: string; author?: string }
  | { type: 'count'; value: string | null }
  | { type: 'slot'; state: 'incoming' | 'connected' }
  | { type: 'glitch'; ms: number }
  | { type: 'banner'; text: string | null }
  | { type: 'seen' }

export interface ArrivalStep {
  at: number
  action: ArrivalAction
}

export const ENTITY_NAME = 'PLAYER_13'
export const JOIN_MESSAGE = 'PLAYER_13 HAS JOINED THE SERVER.'
/** Seconds of quiet after joining before the event starts. Long enough to look around first. */
export const ARRIVAL_DELAY_MS = 32_000
export const FREEZE_MS = 2_000

const FREEZE_AT = 10_800

/** The scene, beat by beat. Times are ms from the moment the event starts. */
const STEPS: ArrivalStep[] = [
  // 1. The room goes quiet. New background messages stop.
  { at: 0, action: { type: 'stage', stage: 'dim' } },
  { at: 0, action: { type: 'fade', id: 'amb.lobby', volume: 0.2, ms: 4_000 } },

  // 2. The server status starts to flicker.
  { at: 3_000, action: { type: 'stage', stage: 'flicker' } },
  { at: 3_000, action: { type: 'play', id: 'fx.static', volume: 0.18 } },

  // 3. Something knocks.
  { at: 5_200, action: { type: 'stage', stage: 'incoming' } },
  { at: 5_200, action: { type: 'notice', channel: 'system', kind: 'warn', text: 'INCOMING CONNECTION' } },
  { at: 5_200, action: { type: 'play', id: 'ui.warn', volume: 0.7 } },
  { at: 5_200, action: { type: 'glitch', ms: 120 } },
  { at: 6_000, action: { type: 'notice', channel: 'activity', kind: 'warn', text: 'Inbound handshake from UNKNOWN' } },

  // 4. The player count stops making sense.
  { at: 6_800, action: { type: 'stage', stage: 'count' } },
  { at: 6_800, action: { type: 'count', value: '7' } },
  { at: 7_250, action: { type: 'count', value: '12' } },
  { at: 7_650, action: { type: 'count', value: '0' } },
  { at: 7_650, action: { type: 'glitch', ms: 90 } },
  { at: 8_050, action: { type: 'count', value: '12' } },

  // 5. A thirteenth slot that should not exist.
  { at: 8_600, action: { type: 'stage', stage: 'slot' } },
  { at: 8_600, action: { type: 'slot', state: 'incoming' } },
  { at: 8_600, action: { type: 'count', value: null } },
  { at: 8_600, action: { type: 'glitch', ms: 140 } },
  { at: 8_600, action: { type: 'notice', channel: 'activity', kind: 'warn', text: 'Slot table resized: 12 -> 13' } },

  // 6. 13/12.
  { at: 9_800, action: { type: 'stage', stage: 'overflow' } },
  { at: 9_800, action: { type: 'slot', state: 'connected' } },
  { at: 9_800, action: { type: 'notice', channel: 'system', kind: 'error', text: 'ERR_SLOT_OVERFLOW (13/12)' } },
  { at: 9_800, action: { type: 'play', id: 'ui.deny', volume: 0.6 } },

  // 7. Everything stops for two seconds. So does the sound.
  { at: FREEZE_AT, action: { type: 'stage', stage: 'frozen' } },
  { at: FREEZE_AT, action: { type: 'stop', id: 'amb.lobby', fadeMs: 20 } },
  { at: FREEZE_AT, action: { type: 'stop', id: 'amb.distant', fadeMs: 20 } },

  // 8. A low, wrong sound as it lets go.
  { at: FREEZE_AT + FREEZE_MS, action: { type: 'stage', stage: 'aftermath' } },
  { at: FREEZE_AT + FREEZE_MS, action: { type: 'play', id: 'ent.arrive' } },
  { at: FREEZE_AT + FREEZE_MS, action: { type: 'glitch', ms: 160 } },

  // 9. The announcement.
  { at: 14_000, action: { type: 'banner', text: JOIN_MESSAGE } },
  { at: 14_000, action: { type: 'notice', channel: 'system', kind: 'error', text: JOIN_MESSAGE } },
  { at: 14_000, action: { type: 'notice', channel: 'chat', kind: 'entity', text: '* PLAYER_13 joined the game.' } },
  { at: 14_000, action: { type: 'play', id: 'ui.ping13' } },
  { at: 14_000, action: { type: 'seen' } },

  // The room comes back, a little slower than before.
  { at: 15_500, action: { type: 'play', id: 'amb.lobby', volume: 0.75, rate: 0.94, fadeInMs: 5_000 } },
  { at: 20_500, action: { type: 'banner', text: null } },

  // It says hello. Nothing more yet.
  { at: 18_500, action: { type: 'notice', channel: 'chat', kind: 'entity', text: 'hey.', author: ENTITY_NAME } },
  { at: 18_500, action: { type: 'play', id: 'ui.ping13', volume: 0.7 } },
  { at: 20_800, action: { type: 'notice', channel: 'chat', kind: 'entity', text: "you're early.", author: ENTITY_NAME } },
  { at: 20_800, action: { type: 'play', id: 'ui.ping13', volume: 0.7 } },

  { at: 21_500, action: { type: 'stage', stage: 'present' } },
]

/** Sorted by time. Steps that share a time keep their written order. */
export const ARRIVAL_SCHEDULE: readonly ArrivalStep[] = [...STEPS].sort((a, b) => a.at - b.at)

export const ARRIVAL_TOTAL_MS = ARRIVAL_SCHEDULE[ARRIVAL_SCHEDULE.length - 1]?.at ?? 0

/** First time a step of the given kind happens (for tests and pacing checks). */
export function firstAt(predicate: (action: ArrivalAction) => boolean): number {
  return ARRIVAL_SCHEDULE.find((step) => predicate(step.action))?.at ?? Number.NaN
}

/** The three lines of the kick attempt, in order. */
export const KICK_LINES = {
  removing: 'REMOVING PLAYER...',
  error: 'ERROR: PLAYER CANNOT BE REMOVED.',
  host: 'YOU CANNOT REMOVE THE HOST.',
} as const

export type KickAction =
  | { type: 'kick'; stage: 'removing' | 'error' | 'host' | 'done' }
  | { type: 'notice'; kind: NoticeKind; text: string }
  | { type: 'play'; id: SoundId; volume?: number }
  | { type: 'glitch'; ms: number }
  | { type: 'revealHost' }

/** The kick attempt. It never removes anyone. */
export const KICK_SCHEDULE: readonly { at: number; action: KickAction }[] = [
  { at: 0, action: { type: 'kick', stage: 'removing' } },
  { at: 0, action: { type: 'notice', kind: 'info', text: `kick ${ENTITY_NAME}: ${KICK_LINES.removing}` } },
  { at: 1_800, action: { type: 'kick', stage: 'error' } },
  { at: 1_800, action: { type: 'notice', kind: 'error', text: KICK_LINES.error } },
  { at: 1_800, action: { type: 'play', id: 'ui.deny', volume: 0.8 } },
  { at: 1_800, action: { type: 'glitch', ms: 100 } },
  { at: 3_400, action: { type: 'kick', stage: 'host' } },
  { at: 3_400, action: { type: 'notice', kind: 'error', text: KICK_LINES.host } },
  { at: 3_400, action: { type: 'play', id: 'ui.ping13' } },
  { at: 3_400, action: { type: 'glitch', ms: 80 } },
  { at: 3_400, action: { type: 'revealHost' } },
  { at: 4_200, action: { type: 'kick', stage: 'done' } },
]

export interface ArrivalOptions {
  reduceMotion: boolean
  reduceFlashing: boolean
}

/** Steps to play for the player's settings. Slice glitches are dropped when either reduce option is on. */
export function filterForSettings<T extends { action: { type: string } }>(steps: readonly T[], opts: ArrivalOptions): T[] {
  const glitchOk = !opts.reduceMotion && !opts.reduceFlashing
  return steps.filter((step) => glitchOk || step.action.type !== 'glitch')
}
