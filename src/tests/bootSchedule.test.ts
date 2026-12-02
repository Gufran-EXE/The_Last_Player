import { describe, expect, it } from 'vitest'
import { BOOT_CONTENT } from '@/data/boot'
import {
  buildBootSchedule,
  countTypedChars,
  cuesBetween,
  deriveBootView,
  phaseAt,
  STATIC_PEAK_MAX,
  STATIC_PEAK_REDUCED,
  type BootPhase,
} from '@/game/systems/bootSchedule'

const schedule = buildBootSchedule()
const full = { reduceMotion: false, reduceFlashing: false }

describe('boot schedule', () => {
  it('is deterministic', () => {
    expect(buildBootSchedule()).toEqual(buildBootSchedule())
  })

  it('runs the scenes in order with strictly increasing times', () => {
    const order: BootPhase[] = ['black', 'power', 'cursor', 'typing', 'freeze', 'warning', 'blackout', 'logo', 'outro', 'done']
    expect(schedule.phases.map((p) => p.phase)).toEqual(order)
    for (let i = 1; i < schedule.phases.length; i++) {
      expect(schedule.phases[i]!.at).toBeGreaterThan(schedule.phases[i - 1]!.at)
    }
  })

  it('keeps the terminal log and warning within 12 seconds and the whole cinematic under 20', () => {
    expect(schedule.warning.endAt).toBeLessThanOrEqual(12_000)
    expect(schedule.totalMs).toBeLessThanOrEqual(20_000)
  })

  it('types the five required lines and the warning, character by character', () => {
    expect(schedule.lines.map((l) => l.text)).toEqual([...BOOT_CONTENT.lines])
    expect(schedule.lines[4]?.text).toBe('LAST CONNECTION: 2,841 DAYS AGO')
    expect(schedule.warning.text).toBe('WARNING: UNREGISTERED PLAYER DETECTED.')
    for (const line of [...schedule.lines, schedule.warning]) {
      expect(line.charTimes).toHaveLength(line.text.length)
      for (let i = 1; i < line.charTimes.length; i++) {
        expect(line.charTimes[i]!).toBeGreaterThan(line.charTimes[i - 1]!)
      }
    }
  })

  it('uses glitches sparingly', () => {
    expect(schedule.corruptions.length).toBeLessThanOrEqual(5)
    expect(schedule.bursts.length).toBeLessThanOrEqual(4)
    for (const burst of schedule.bursts) expect(burst.peak).toBeLessThanOrEqual(STATIC_PEAK_MAX)
  })

  it('returns each audio cue exactly once across consecutive windows', () => {
    const seen: number[] = []
    let from = -1
    for (let to = 0; to <= schedule.totalMs + 100; to += 33) {
      seen.push(...cuesBetween(schedule.audio, from, to).map((c) => c.at))
      from = to
    }
    expect(seen).toHaveLength(schedule.audio.length)
  })
})

describe('deriveBootView', () => {
  it('starts as a completely black screen', () => {
    const view = deriveBootView(schedule, 0, full)
    expect(view.phase).toBe('black')
    expect(view.rows).toEqual([])
    expect(view.cursor).toBeNull()
    expect(view.warning).toBe('')
    expect(view.glow.level).toBe(0)
    expect(view.logoOpacity).toBe(0)
  })

  it('shows only the cursor before any text is typed', () => {
    const view = deriveBootView(schedule, schedule.cursorAt + 10, full)
    expect(view.phase).toBe('cursor')
    expect(view.rows).toEqual([''])
    expect(view.cursor?.row).toBe(0)
  })

  it('reveals text progressively and finishes all lines before the freeze', () => {
    const mid = deriveBootView(schedule, schedule.lines[0]!.charTimes[5]! + 1, full)
    expect(mid.rows[0]).toBe(BOOT_CONTENT.lines[0].slice(0, 6))

    const freezeAt = schedule.phases.find((p) => p.phase === 'freeze')!.at
    const done = deriveBootView(schedule, freezeAt - 1, full)
    expect(done.rows.slice(0, 5)).toEqual([...BOOT_CONTENT.lines])
    expect(done.typedChars).toBe(BOOT_CONTENT.lines.join('').length)
  })

  it('freezes the interface and holds a solid cursor', () => {
    const freezeAt = schedule.phases.find((p) => p.phase === 'freeze')!.at
    const a = deriveBootView(schedule, freezeAt + 300, full)
    const b = deriveBootView(schedule, freezeAt + 900, full)
    expect(a.frozen).toBe(true)
    expect(a.cursor?.on).toBe(true)
    expect(b.cursor?.on).toBe(true)
    expect(a.rows.slice(0, 5)).toEqual(b.rows.slice(0, 5))
  })

  it('shows the warning only in the warning phase, then clears all text for the logo', () => {
    const warn = deriveBootView(schedule, schedule.warning.endAt + 50, full)
    expect(warn.phase).toBe('warning')
    expect(warn.warning).toBe(BOOT_CONTENT.warning)
    expect(warn.glow.tone).toBe('red')
    expect(warn.cursor).toBeNull()

    const black = deriveBootView(schedule, schedule.blackoutAt + 100, full)
    expect(black.phase).toBe('blackout')
    expect(black.rows).toEqual([])
    expect(black.warning).toBe('')
    expect(black.logoOpacity).toBe(0)
  })

  it('fades the logo in slowly and fades the whole stage out at the end', () => {
    const early = deriveBootView(schedule, schedule.logoAt + 300, full)
    const late = deriveBootView(schedule, schedule.logoAt + schedule.timing.logoFadeMs + 10, full)
    expect(early.logoOpacity).toBeGreaterThan(0)
    expect(early.logoOpacity).toBeLessThan(0.3)
    expect(late.logoOpacity).toBe(1)
    expect(deriveBootView(schedule, schedule.totalMs - 1, full).stageOpacity).toBeLessThan(0.1)
  })

  it('corrupts text during its window without changing its length, then restores it', () => {
    const c = schedule.corruptions.find((x) => x.target.kind === 'warning')!
    const during = deriveBootView(schedule, c.at + 10, full)
    expect(during.warning).toHaveLength(BOOT_CONTENT.warning.length)
    expect(during.warning).not.toBe(BOOT_CONTENT.warning)
    const after = deriveBootView(schedule, c.at + c.durationMs + 5, full)
    expect(after.warning).toBe(BOOT_CONTENT.warning)
  })

  it('disables glitches, shake and animated static with the reduced settings', () => {
    const c = schedule.corruptions.find((x) => x.target.kind === 'warning')!
    const reduced = deriveBootView(schedule, c.at + 10, { reduceMotion: true, reduceFlashing: true })
    expect(reduced.warning).toBe(BOOT_CONTENT.warning)
    expect(reduced.shake).toBe(false)
    expect(reduced.staticAnimated).toBe(false)

    const burst = schedule.bursts[1]!
    const level = deriveBootView(schedule, burst.at + 1, { reduceMotion: false, reduceFlashing: true }).staticLevel
    expect(level).toBeLessThanOrEqual(STATIC_PEAK_REDUCED)
  })

  it('never exceeds the static ceiling at any moment', () => {
    for (let t = 0; t <= schedule.totalMs; t += 20) {
      expect(deriveBootView(schedule, t, full).staticLevel).toBeLessThanOrEqual(STATIC_PEAK_MAX)
    }
  })

  it('has consistent phase lookup and typed counts', () => {
    expect(phaseAt(schedule, schedule.totalMs + 1)).toBe('done')
    expect(countTypedChars(schedule, 0)).toBe(0)
  })
})
