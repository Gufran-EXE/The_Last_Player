import { createRng } from '@/utils/rng'
import { finishSound as finish, makeBuffer as buffer, TAU } from './dsp'
import { SAMPLE_RATE } from './synth'

/**
 * Generators for the opening cinematic. Peaks are normalized, and every sound has a soft
 * attack so nothing starts with a hard click (safety.md: stingers need at least a 15 ms attack).
 */

/** Faint computer power-on: relay thunk, a spooling whine, fan noise and mains hum creeping in. */
export function renderPowerOn(): Float32Array {
  const out = buffer(1.9)
  const rng = createRng(21)
  let phase = 0
  let fan = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / SAMPLE_RATE
    const thunk = Math.sin(TAU * 68 * t) * Math.exp(-t * 38) * 0.45 + (rng.next() * 2 - 1) * Math.exp(-t * 160) * 0.15
    const freq = 160 + 400 * (1 - Math.exp(-t * 1.6))
    phase += (TAU * freq) / SAMPLE_RATE
    const whineEnv = Math.min(1, t / 0.35) * Math.exp(-Math.max(0, t - 0.4) * 1.1)
    fan += (rng.next() * 2 - 1 - fan) * 0.08
    const hum = Math.sin(TAU * 50 * t) * Math.min(1, t / 0.8) * 0.12
    out[i] = thunk + Math.sin(phase) * whineEnv * 0.16 + fan * Math.min(1, t / 0.5) * 0.45 + hum
  }
  return finish(out, 16, 400)
}

/** Soft mechanical key tap with a little body. Pitch is varied at playback time. */
export function renderKeyTap(): Float32Array {
  const out = buffer(0.045)
  const rng = createRng(5)
  for (let i = 0; i < out.length; i++) {
    const t = i / SAMPLE_RATE
    out[i] =
      (rng.next() * 2 - 1) * Math.exp(-t * 260) * 0.6 +
      Math.sin(TAU * 1500 * t) * Math.exp(-t * 300) * 0.3 +
      Math.sin(TAU * 200 * t) * Math.exp(-t * 120) * 0.4
  }
  return finish(out, 1, 8)
}

/** The "hang": three weakening buzz grains, then nothing. */
export function renderStutter(): Float32Array {
  const out = buffer(0.55)
  const rng = createRng(33)
  for (let i = 0; i < out.length; i++) {
    const t = i / SAMPLE_RATE
    const grain = Math.floor(t / 0.09)
    const on = t < 0.27 && t % 0.09 < 0.06 ? 1 : 0
    const saw = ((t * 100) % 1) * 2 - 1
    out[i] = (saw * 0.5 + (rng.next() * 2 - 1) * 0.3) * on * (1 - grain * 0.25)
  }
  return finish(out, 4, 30)
}

/** Slow low swell with a 1.2 s pulse (matches the emergency-light pulse in design.md). */
export function renderWarning(): Float32Array {
  const seconds = 3.4
  const out = buffer(seconds)
  for (let i = 0; i < out.length; i++) {
    const t = i / SAMPLE_RATE
    const attack = Math.min(1, t / 0.9)
    const release = Math.min(1, (seconds - t) / 0.8)
    const pulse = 0.72 + 0.28 * Math.sin((TAU * t) / 1.2)
    const tone = Math.sin(TAU * 55 * t) * 0.5 + Math.sin(TAU * 58.5 * t) * 0.4 + Math.sin(TAU * 110 * t) * 0.12 * pulse
    out[i] = tone * attack * attack * Math.max(0, release) * pulse
  }
  return finish(out, 400, 600)
}

/** Slow rising drone for the logo reveal. */
export function renderLogoSwell(): Float32Array {
  const seconds = 4.6
  const out = buffer(seconds)
  const rng = createRng(88)
  let shimmer = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / SAMPLE_RATE
    const rise = Math.min(1, t / 3)
    const env = rise * rise * (3 - 2 * rise) * Math.min(1, (seconds - t) / 1.2)
    shimmer += (rng.next() * 2 - 1 - shimmer) * 0.2
    const tone =
      Math.sin(TAU * 82.41 * t) * 0.5 +
      Math.sin(TAU * 123.47 * t) * 0.28 +
      Math.sin(TAU * 164.8 * t) * 0.1 * (t / seconds) +
      shimmer * 0.05 * (t / seconds)
    out[i] = tone * env
  }
  return finish(out, 800, 900)
}
