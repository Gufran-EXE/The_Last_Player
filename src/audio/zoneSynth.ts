import { createRng } from '@/utils/rng'
import { finishSound, makeBuffer, TAU } from './dsp'
import { SAMPLE_RATE } from './synth'

/**
 * The entity's proximity pulse, the radio static loop and the log chirp.
 * Noise beds are made seamless by cross-fading their tail into their head.
 */

/** Blend the last `seconds` into the start, then drop them: the loop point disappears. */
function loopBlend(samples: Float32Array, seconds: number): Float32Array {
  const n = Math.floor(seconds * SAMPLE_RATE)
  const len = samples.length - n
  const out = new Float32Array(len)
  for (let i = 0; i < len; i++) {
    const v = samples[i] ?? 0
    if (i < n) {
      const a = i / n
      out[i] = v * a + (samples[len + i] ?? 0) * (1 - a)
    } else {
      out[i] = v
    }
  }
  return out
}

/** A low double pulse, like a heartbeat in the floor. Mixed in by distance. 1.5 s, periodic. */
export function renderNearPulse(): Float32Array {
  const seconds = 1.5
  const out = makeBuffer(seconds)
  for (let i = 0; i < out.length; i++) {
    const t = i / SAMPLE_RATE
    const env = (start: number) => {
      const u = t - start
      return u > 0 ? Math.exp(-u * 14) * Math.min(1, u * 200) : 0
    }
    const thump = env(0.05) + env(0.32) * 0.7
    out[i] = Math.sin(TAU * 48 * t) * thump
  }
  return finishSound(out, 0, 0)
}

/** Radio static for the tuning puzzle. Looping, seamless. */
export function renderStaticLoop(): Float32Array {
  const out = makeBuffer(3.5)
  const rng = createRng(17)
  let low = 0
  for (let i = 0; i < out.length; i++) {
    const white = rng.next() * 2 - 1
    low += (white - low) * 0.5
    out[i] = low
  }
  return finishSound(loopBlend(out, 0.5), 0, 0)
}

/** A short floppy-drive chirp for "log added". */
export function renderWindow(): Float32Array {
  const out = makeBuffer(0.16)
  const rng = createRng(3)
  for (let i = 0; i < out.length; i++) {
    const t = i / SAMPLE_RATE
    const grind = Math.sin(TAU * (900 + 300 * Math.sin(TAU * 40 * t)) * t) * 0.4
    const click = (rng.next() * 2 - 1) * Math.exp(-t * 80) * 0.5
    out[i] = (grind + click) * Math.exp(-t * 9)
  }
  return finishSound(out, 2, 30)
}
