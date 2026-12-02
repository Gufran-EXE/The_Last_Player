import { createRng } from '@/utils/rng'
import { finishSound, makeBuffer, TAU } from './dsp'
import { SAMPLE_RATE } from './synth'

/**
 * Ambience loops for the three zones, plus the entity's proximity pulse.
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

/** Wind in the pines with a distant low drone. 10 s loop. */
export function renderHollow(): Float32Array {
  const out = makeBuffer(11)
  const rng = createRng(77)
  let low = 0
  let band = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / SAMPLE_RATE
    const white = rng.next() * 2 - 1
    low += (white - low) * 0.02
    band += (white - band) * 0.12
    const gust = 0.55 + 0.45 * Math.sin((TAU * t) / 5.5) * Math.sin((TAU * t) / 2.2 + 1)
    const drone = Math.sin(TAU * 41 * t) * 0.18 + Math.sin(TAU * 61.5 * t) * 0.08
    out[i] = low * 2.6 * gust + (band - low) * 0.35 * gust + drone
  }
  return finishSound(loopBlend(out, 1), 0, 0)
}

/** Mains hum, fan whir and a fluorescent buzz. 6 s loop. */
export function renderStation(): Float32Array {
  const out = makeBuffer(7)
  const rng = createRng(91)
  let fan = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / SAMPLE_RATE
    fan += (rng.next() * 2 - 1 - fan) * 0.06
    const hum = Math.sin(TAU * 50 * t) * 0.45 + Math.sin(TAU * 100 * t) * 0.2 + Math.sin(TAU * 150 * t) * 0.07
    const buzz = Math.sin(TAU * 120 * t) > 0.92 ? 0.06 : 0
    out[i] = hum + fan * 1.4 + buzz
  }
  return finishSound(loopBlend(out, 1), 0, 0)
}

/** Sub-bass pulse with a slow tick, in a dead room. Exactly periodic over 4 s. */
export function renderUnderlevel(): Float32Array {
  const seconds = 4
  const out = makeBuffer(seconds)
  for (let i = 0; i < out.length; i++) {
    const t = i / SAMPLE_RATE
    const pulse = Math.pow(0.5 + 0.5 * Math.sin((TAU * t) / 2 - Math.PI / 2), 3)
    const sub = Math.sin(TAU * 38 * t) * pulse
    const beat = t % 1
    const tick = beat < 0.006 ? Math.sin(TAU * 2400 * beat) * (1 - beat / 0.006) * 0.25 : 0
    out[i] = sub + Math.sin(TAU * 57 * t) * 0.12 + tick
  }
  return finishSound(out, 0, 0)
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
