import type { SoundId } from '@/audio/sounds'
import { BOOT_CONTENT, BOOT_SEED, BOOT_TIMING, type BootTiming } from '@/data/boot'
import { corruptText } from '@/utils/corrupt'
import { clamp } from '@/utils/math'
import { createRng, type Rng } from '@/utils/rng'

/**
 * The opening cinematic as pure data plus a pure "what is on screen at time t" function.
 * The component only runs a clock and renders `deriveBootView`; nothing here touches React or audio.
 */

export type BootPhase =
  | 'black'
  | 'power'
  | 'cursor'
  | 'typing'
  | 'freeze'
  | 'warning'
  | 'blackout'
  | 'logo'
  | 'outro'
  | 'done'

export interface TypedText {
  text: string
  startAt: number
  /** Absolute time (ms) at which character i becomes visible. */
  charTimes: number[]
  endAt: number
}

export interface StaticBurst {
  at: number
  durationMs: number
  /** Peak opacity of the static overlay (0..1). Kept low on purpose. */
  peak: number
}

export type CorruptionTarget = { kind: 'line'; index: number } | { kind: 'warning' } | { kind: 'logo' }

export interface Corruption {
  target: CorruptionTarget
  at: number
  durationMs: number
  intensity: number
}

export type AudioCue =
  | { at: number; kind: 'play'; id: SoundId; volume?: number; fadeInMs?: number }
  | { at: number; kind: 'stop'; id: SoundId; fadeMs: number }

export interface BootSchedule {
  phases: { phase: BootPhase; at: number }[]
  lines: TypedText[]
  warning: TypedText
  bursts: StaticBurst[]
  corruptions: Corruption[]
  audio: AudioCue[]
  logoAt: number
  outroAt: number
  blackoutAt: number
  cursorAt: number
  totalMs: number
  timing: BootTiming
}

export const STATIC_PEAK_MAX = 0.3
export const STATIC_PEAK_REDUCED = 0.06
const CURSOR_BLINK_MS = 530
const CORRUPTION_STEP_MS = 55

function typeText(text: string, startAt: number, charMs: number, rng: Rng): TypedText {
  const charTimes: number[] = []
  let t = startAt
  for (const ch of text) {
    charTimes.push(t)
    let step = charMs * rng.range(0.65, 1.45)
    if (ch === '.') step += charMs * 2
    if (ch === ':') step += charMs * 3
    t += step
  }
  return { text, startAt, charTimes, endAt: charTimes[charTimes.length - 1] ?? startAt }
}

export function buildBootSchedule(
  timing: BootTiming = BOOT_TIMING,
  content: { lines: readonly string[]; warning: string } = BOOT_CONTENT,
  seed: number = BOOT_SEED,
): BootSchedule {
  const rng = createRng(seed)

  const lines: TypedText[] = []
  let cursor = timing.typingAt
  content.lines.forEach((text, i) => {
    const typed = typeText(text, cursor, timing.charMs, rng)
    lines.push(typed)
    cursor = typed.endAt + (timing.pauseAfterMs[i] ?? 0)
  })
  const typingEnd = lines[lines.length - 1]?.endAt ?? timing.typingAt

  const freezeAt = typingEnd + timing.postTypingMs
  const freezeEnd = freezeAt + timing.freezeMs
  const warning = typeText(content.warning, freezeEnd + timing.warningDelayMs, timing.warningCharMs, rng)
  const blackoutAt = warning.endAt + timing.warningHoldMs
  const logoAt = blackoutAt + timing.blackoutMs
  const outroAt = logoAt + timing.logoFadeMs + timing.logoHoldMs
  const totalMs = outroAt + timing.outroMs

  const phases: BootSchedule['phases'] = [
    { phase: 'black', at: 0 },
    { phase: 'power', at: timing.powerAt },
    { phase: 'cursor', at: timing.cursorAt },
    { phase: 'typing', at: timing.typingAt },
    { phase: 'freeze', at: freezeAt },
    { phase: 'warning', at: freezeEnd },
    { phase: 'blackout', at: blackoutAt },
    { phase: 'logo', at: logoAt },
    { phase: 'outro', at: outroAt },
    { phase: 'done', at: totalMs },
  ]

  const lastLine = lines.length - 1
  const statusLine = lines[lastLine - 1]
  const bursts: StaticBurst[] = [
    { at: timing.powerAt + 150, durationMs: 350, peak: 0.18 },
    { at: freezeAt, durationMs: 140, peak: 0.3 },
    { at: freezeEnd, durationMs: 220, peak: 0.25 },
    { at: blackoutAt, durationMs: 700, peak: 0.3 },
  ]

  // Deliberate, sparse corruption: five moments in the whole cinematic.
  const corruptions: Corruption[] = [
    ...(statusLine
      ? [{ target: { kind: 'line', index: lastLine - 1 } as const, at: statusLine.endAt + 320, durationMs: 140, intensity: 0.22 }]
      : []),
    { target: { kind: 'line', index: lastLine }, at: freezeEnd, durationMs: 180, intensity: 0.3 },
    { target: { kind: 'warning' }, at: warning.endAt + 260, durationMs: 160, intensity: 0.2 },
    { target: { kind: 'warning' }, at: warning.endAt + 900, durationMs: 120, intensity: 0.25 },
    { target: { kind: 'logo' }, at: logoAt + timing.logoFadeMs * 0.55, durationMs: 150, intensity: 1 },
  ]

  const audio: AudioCue[] = [
    { at: timing.powerAt, kind: 'play', id: 'boot.power' },
    { at: timing.powerAt + 400, kind: 'play', id: 'amb.hum', volume: 0.8, fadeInMs: 2200 },
    { at: freezeAt, kind: 'stop', id: 'amb.hum', fadeMs: 30 },
    { at: freezeAt, kind: 'play', id: 'fx.stutter' },
    { at: freezeEnd, kind: 'play', id: 'fx.static', volume: 0.35 },
    { at: freezeEnd, kind: 'play', id: 'amb.hum', volume: 0.5, fadeInMs: 700 },
    { at: warning.startAt - 200, kind: 'play', id: 'boot.warning' },
    { at: blackoutAt, kind: 'stop', id: 'amb.hum', fadeMs: 120 },
    { at: blackoutAt, kind: 'stop', id: 'boot.warning', fadeMs: 250 },
    { at: blackoutAt, kind: 'play', id: 'fx.static', volume: 0.45 },
    { at: logoAt, kind: 'play', id: 'boot.logo' },
    { at: outroAt, kind: 'stop', id: 'boot.logo', fadeMs: timing.outroMs },
  ]
  audio.sort((a, b) => a.at - b.at)

  return { phases, lines, warning, bursts, corruptions, audio, logoAt, outroAt, blackoutAt, cursorAt: timing.cursorAt, totalMs, timing }
}

/** Audio cues that become due in the window (from, to]. */
export function cuesBetween(cues: readonly AudioCue[], from: number, to: number): AudioCue[] {
  return cues.filter((cue) => cue.at > from && cue.at <= to)
}

function typedCount(text: TypedText, t: number): number {
  let n = 0
  for (const time of text.charTimes) {
    if (time <= t) n += 1
    else break
  }
  return n
}

/** Total terminal characters typed so far (warning excluded). Used to drive key-tap sounds. */
export function countTypedChars(schedule: BootSchedule, t: number): number {
  return schedule.lines.reduce((sum, line) => sum + typedCount(line, t), 0)
}

export function phaseAt(schedule: BootSchedule, t: number): BootPhase {
  let current: BootPhase = 'black'
  for (const step of schedule.phases) {
    if (step.at <= t) current = step.phase
    else break
  }
  return current
}

export interface BootViewOptions {
  reduceMotion: boolean
  reduceFlashing: boolean
}

export interface BootView {
  phase: BootPhase
  /** Terminal rows (typed text, possibly corrupted). The last row holds the cursor while typing. */
  rows: string[]
  cursor: { row: number; on: boolean } | null
  warning: string
  staticLevel: number
  staticAnimated: boolean
  glow: { level: number; tone: 'green' | 'red' }
  logoOpacity: number
  logoProgress: number
  logoSplit: boolean
  stageOpacity: number
  shake: boolean
  frozen: boolean
  typedChars: number
}

const smoothstep = (x: number) => x * x * (3 - 2 * x)

function activeCorruption(schedule: BootSchedule, t: number, match: (target: CorruptionTarget) => boolean): Corruption | undefined {
  return schedule.corruptions.find((c) => match(c.target) && t >= c.at && t < c.at + c.durationMs)
}

function glitchText(text: string, c: Corruption, t: number, salt: number): string {
  const rng = createRng(BOOT_SEED + salt * 9973 + Math.floor(t / CORRUPTION_STEP_MS))
  return corruptText(text, rng, c.intensity)
}

export function deriveBootView(schedule: BootSchedule, t: number, opts: BootViewOptions): BootView {
  const phase = phaseAt(schedule, t)
  const glitchOk = !opts.reduceFlashing && !opts.reduceMotion
  const frozen = phase === 'freeze'

  // Terminal rows.
  const terminalVisible = phase === 'cursor' || phase === 'typing' || phase === 'freeze' || phase === 'warning'
  const rows: string[] = []
  let cursorRow = 0
  if (terminalVisible) {
    const firstIncomplete = schedule.lines.findIndex((line) => typedCount(line, t) < line.text.length)
    cursorRow = firstIncomplete === -1 ? schedule.lines.length : firstIncomplete
    for (let i = 0; i <= cursorRow; i++) {
      const line = schedule.lines[i]
      let text = line ? line.text.slice(0, typedCount(line, t)) : ''
      const c = glitchOk ? activeCorruption(schedule, t, (target) => target.kind === 'line' && target.index === i) : undefined
      if (c && text) text = glitchText(text, c, t, i + 1)
      rows.push(text)
    }
  }

  const cursorShown = phase === 'cursor' || phase === 'typing' || phase === 'freeze'
  const cursor = cursorShown
    ? { row: cursorRow, on: frozen ? true : Math.floor(t / CURSOR_BLINK_MS) % 2 === 0 }
    : null

  // Warning text.
  let warning = ''
  if (phase === 'warning') {
    warning = schedule.warning.text.slice(0, typedCount(schedule.warning, t))
    const c = glitchOk ? activeCorruption(schedule, t, (target) => target.kind === 'warning') : undefined
    if (c && warning) warning = glitchText(warning, c, t, 99)
  }

  // Static noise: decaying bursts, capped hard.
  let staticLevel = 0
  for (const burst of schedule.bursts) {
    if (t >= burst.at && t < burst.at + burst.durationMs) {
      staticLevel = Math.max(staticLevel, burst.peak * (1 - (t - burst.at) / burst.durationMs))
    }
  }
  staticLevel = Math.min(staticLevel, opts.reduceFlashing ? STATIC_PEAK_REDUCED : STATIC_PEAK_MAX)

  // Logo.
  const logoVisible = phase === 'logo' || phase === 'outro'
  const logoProgress = logoVisible ? smoothstep(clamp((t - schedule.logoAt) / schedule.timing.logoFadeMs, 0, 1)) : 0
  const logoSplit = logoVisible && glitchOk && activeCorruption(schedule, t, (target) => target.kind === 'logo') !== undefined

  // Phosphor glow.
  let glowLevel = 0
  let tone: 'green' | 'red' = 'green'
  if (phase === 'power') glowLevel = 0.12 * clamp((t - schedule.timing.powerAt) / (schedule.cursorAt - schedule.timing.powerAt), 0, 1)
  else if (phase === 'cursor') glowLevel = 0.12 + 0.18 * clamp((t - schedule.cursorAt) / (schedule.timing.typingAt - schedule.cursorAt), 0, 1)
  else if (phase === 'typing' || phase === 'freeze') glowLevel = 0.3
  else if (phase === 'warning') {
    glowLevel = 0.22
    tone = 'red'
  } else if (logoVisible) glowLevel = 0.16 * logoProgress

  const outroProgress = phase === 'outro' ? clamp((t - schedule.outroAt) / schedule.timing.outroMs, 0, 1) : 0

  return {
    phase,
    rows,
    cursor,
    warning,
    staticLevel,
    staticAnimated: !opts.reduceFlashing && !opts.reduceMotion,
    glow: { level: glowLevel, tone },
    logoOpacity: logoProgress,
    logoProgress,
    logoSplit,
    stageOpacity: phase === 'done' ? 0 : 1 - outroProgress,
    shake: !opts.reduceMotion && t >= schedule.cursorAt && t < schedule.blackoutAt,
    frozen,
    typedChars: countTypedChars(schedule, t),
  }
}
