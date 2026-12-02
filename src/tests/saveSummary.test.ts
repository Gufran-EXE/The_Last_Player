import { describe, expect, it } from 'vitest'
import { formatFictionalStamp, getSaveSummary } from '@/game/systems/saveSummary'

const good = { act: 1, zone: 'hollow', handle: 'GUEST_04', playMs: 0 }

describe('getSaveSummary', () => {
  it('treats act 1 to 3 with a valid handle and zone as a valid save', () => {
    for (const act of [1, 2, 3]) expect(getSaveSummary({ ...good, act }).valid).toBe(true)
  })

  it('rejects a fresh game, out-of-range acts and bad data', () => {
    expect(getSaveSummary({ ...good, act: 0 }).valid).toBe(false)
    expect(getSaveSummary({ ...good, act: 4 }).valid).toBe(false)
    expect(getSaveSummary({ ...good, act: 1.5 }).valid).toBe(false)
    expect(getSaveSummary({ ...good, act: Number.NaN }).valid).toBe(false)
    expect(getSaveSummary({ ...good, handle: 'bad handle!' }).valid).toBe(false)
    expect(getSaveSummary({ ...good, zone: 'moon' }).valid).toBe(false)
  })

  it('labels the progress', () => {
    expect(getSaveSummary({ ...good, act: 2, zone: 'stationNine' }).progressLabel).toBe('ACT II · STATION NINE')
    expect(getSaveSummary({ ...good, act: 0 }).progressLabel).toBeNull()
  })
})

describe('formatFictionalStamp', () => {
  it('starts at the guest\'s last recorded moment, 02:46 on the final night', () => {
    expect(formatFictionalStamp(0)).toBe('2004-11-13 02:46')
  })

  it('moves forward with play time and rolls over midnight', () => {
    expect(formatFictionalStamp(14 * 60_000)).toBe('2004-11-13 03:00')
    expect(formatFictionalStamp(22 * 3_600_000)).toBe('2004-11-14 00:46')
  })

  it('ignores invalid play time', () => {
    expect(formatFictionalStamp(Number.NaN)).toBe('2004-11-13 02:46')
    expect(formatFictionalStamp(-5)).toBe('2004-11-13 02:46')
  })
})
