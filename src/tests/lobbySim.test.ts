import { describe, expect, it } from 'vitest'
import { ACTIVITY_MESSAGES, buildConnectSteps } from '@/data/lobby'
import { connectionQuality, nextActivityDelayMs, pickActivity, stepLoss, stepPing } from '@/game/systems/lobbySim'
import { createRng } from '@/utils/rng'

describe('stepPing', () => {
  it('stays within bounds and is deterministic', () => {
    const run = () => {
      const rng = createRng(11)
      const values: number[] = []
      let ping = 62
      for (let i = 0; i < 3000; i++) {
        ping = stepPing(ping, rng)
        values.push(ping)
      }
      return values
    }
    const a = run()
    expect(a).toEqual(run())
    expect(Math.min(...a)).toBeGreaterThanOrEqual(14)
    expect(Math.max(...a)).toBeLessThanOrEqual(260)
  })

  it('has the occasional spike but is usually calm', () => {
    const rng = createRng(3)
    let ping = 62
    let spikes = 0
    for (let i = 0; i < 3000; i++) {
      ping = stepPing(ping, rng)
      if (ping > 130) spikes += 1
    }
    expect(spikes).toBeGreaterThan(0)
    // Under 10% of the time above 130 ms: spikes pass quickly.
    expect(spikes).toBeLessThan(300)
  })
})

describe('stepLoss', () => {
  it('is mostly zero and never above 4', () => {
    const rng = createRng(5)
    const losses = Array.from({ length: 1000 }, () => stepLoss(rng))
    expect(Math.max(...losses)).toBeLessThanOrEqual(4)
    expect(losses.filter((l) => l === 0).length).toBeGreaterThan(700)
  })
})

describe('connectionQuality', () => {
  it('grades the connection from recent ping and loss', () => {
    expect(connectionQuality([], 0)).toEqual({ label: 'UNSTABLE', bars: 0 })
    expect(connectionQuality([20, 22, 24], 0)).toEqual({ label: 'EXCELLENT', bars: 5 })
    expect(connectionQuality([50, 52, 48], 0)).toEqual({ label: 'GOOD', bars: 4 })
    expect(connectionQuality([80, 85, 90], 2)).toEqual({ label: 'POOR', bars: 3 })
    expect(connectionQuality([40, 140, 60], 0).bars).toBe(2)
    expect(connectionQuality([200, 210], 0).label).toBe('UNSTABLE')
    expect(connectionQuality([30, 30], 5).label).toBe('UNSTABLE')
  })

  it('looks only at the most recent samples', () => {
    const history = [250, 250, 250, 250, 250, ...Array.from({ length: 10 }, () => 20)]
    expect(connectionQuality(history, 0).label).toBe('EXCELLENT')
  })
})

describe('activity feed', () => {
  it('waits between 6 and 14 seconds', () => {
    const rng = createRng(1)
    for (let i = 0; i < 200; i++) {
      const ms = nextActivityDelayMs(rng)
      expect(ms).toBeGreaterThanOrEqual(6000)
      expect(ms).toBeLessThanOrEqual(14000)
    }
  })

  it('never repeats the previous message', () => {
    const rng = createRng(9)
    let last: string | undefined
    for (let i = 0; i < 300; i++) {
      const pick = pickActivity(rng, ACTIVITY_MESSAGES, last)
      expect(pick.text).not.toBe(last)
      last = pick.text
    }
  })

  it('favours common messages over the rare unsettling one', () => {
    const rng = createRng(21)
    const counts = new Map<string, number>()
    for (let i = 0; i < 3000; i++) {
      const { text } = pickActivity(rng, ACTIVITY_MESSAGES)
      counts.set(text, (counts.get(text) ?? 0) + 1)
    }
    const rare = counts.get('WARN: scoreboard cache contains 1 unlisted entry') ?? 0
    const common = counts.get('Heartbeat OK (0 clients)') ?? 0
    expect(rare).toBeGreaterThan(0)
    expect(common).toBeGreaterThan(rare * 3)
  })
})

describe('connection steps', () => {
  it('end by joining a slot, in increasing time, with only fictional hosts', () => {
    const steps = buildConnectSteps('GUEST_04')
    expect(steps[steps.length - 1]?.join).toBe(true)
    expect(steps.filter((s) => s.join)).toHaveLength(1)
    for (let i = 1; i < steps.length; i++) expect(steps[i]!.at).toBeGreaterThan(steps[i - 1]!.at)
    const text = steps.map((s) => s.text).join(' ')
    expect(text).toContain('.invalid')
    expect(text).toContain('10.0.4.13')
  })
})
