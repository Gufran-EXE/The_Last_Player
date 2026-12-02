import type { ActivityMessage } from '@/data/lobby'
import { clamp } from '@/utils/math'
import type { Rng } from '@/utils/rng'

/** Pure simulation of a flaky, abandoned server. Nothing here touches the network. */

export const PING_CENTER = 52
const PING_MIN = 14
const PING_MAX = 260

/** One step of a wandering ping that pulls back to normal, with the odd short-lived spike. */
export function stepPing(previous: number, rng: Rng): number {
  const drift = (PING_CENTER - previous) * 0.25
  let next = previous + rng.range(-9, 9) + drift
  if (rng.chance(0.015)) next += rng.range(60, 140)
  return Math.round(clamp(next, PING_MIN, PING_MAX))
}

/** Packet loss percent. Usually none, sometimes a few percent. */
export function stepLoss(rng: Rng): number {
  return rng.chance(0.12) ? rng.int(1, 4) : 0
}

export interface ConnectionQuality {
  label: 'EXCELLENT' | 'GOOD' | 'POOR' | 'UNSTABLE'
  /** 0 to 5 signal bars. */
  bars: number
}

export function connectionQuality(history: readonly number[], loss: number): ConnectionQuality {
  const recent = history.slice(-10)
  if (recent.length === 0) return { label: 'UNSTABLE', bars: 0 }
  const avg = recent.reduce((sum, v) => sum + v, 0) / recent.length
  const jitter = Math.max(...recent) - Math.min(...recent)
  if (loss >= 5 || avg > 150) return { label: 'UNSTABLE', bars: 1 }
  if (avg < 35 && jitter < 25 && loss === 0) return { label: 'EXCELLENT', bars: 5 }
  if (avg < 60 && jitter < 50 && loss < 2) return { label: 'GOOD', bars: 4 }
  if (avg < 110 && loss < 5) return { label: 'POOR', bars: jitter > 70 ? 2 : 3 }
  return { label: 'UNSTABLE', bars: 1 }
}

/** Time until the next background server message. */
export function nextActivityDelayMs(rng: Rng): number {
  return Math.round(rng.range(6000, 14000))
}

export interface PickedActivity {
  text: string
  kind: ActivityMessage['kind']
}

/** Weighted pick that never repeats the previous message. */
export function pickActivity(
  rng: Rng,
  messages: readonly ActivityMessage[],
  lastText?: string,
): PickedActivity {
  const resolve = (m: ActivityMessage) => (typeof m.text === 'function' ? m.text(rng) : m.text)
  for (let attempt = 0; attempt < 6; attempt++) {
    const total = messages.reduce((sum, m) => sum + m.weight, 0)
    let roll = rng.next() * total
    for (const message of messages) {
      roll -= message.weight
      if (roll <= 0) {
        const text = resolve(message)
        if (text !== lastText) return { text, kind: message.kind }
        break
      }
    }
  }
  const fallback = messages[0]
  if (!fallback) throw new Error('No activity messages configured')
  return { text: resolve(fallback), kind: fallback.kind }
}
