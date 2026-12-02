import { createRng } from '@/utils/rng'

/**
 * Pure sample generators for launch audio. Peak is kept at or below PEAK so every sound
 * sits well under the -6 dBFS safety ceiling before the master limiter.
 */

export const SAMPLE_RATE = 22050
const PEAK = 0.4

function buffer(seconds: number): Float32Array {
  return new Float32Array(Math.floor(seconds * SAMPLE_RATE))
}

/** Scale a buffer down in place if it exceeds the peak ceiling (never scales up). */
function limitPeak(samples: Float32Array): Float32Array {
  let peak = 0
  for (const v of samples) peak = Math.max(peak, Math.abs(v))
  if (peak > PEAK) {
    const gain = PEAK / peak
    for (let i = 0; i < samples.length; i++) samples[i] = (samples[i] ?? 0) * gain
  }
  return samples
}

/** Very short high tick for hover feedback. */
export function renderTick(): Float32Array {
  const out = buffer(0.03)
  for (let i = 0; i < out.length; i++) {
    const t = i / SAMPLE_RATE
    out[i] = Math.sin(2 * Math.PI * 1200 * t) * Math.exp(-t * 180) * PEAK
  }
  return out
}

/** Dull relay clunk: low thump plus a burst of noise. */
export function renderClick(): Float32Array {
  const out = buffer(0.09)
  const rng = createRng(7)
  for (let i = 0; i < out.length; i++) {
    const t = i / SAMPLE_RATE
    const thump = Math.sin(2 * Math.PI * 90 * t) * Math.exp(-t * 55)
    const noise = (rng.next() * 2 - 1) * Math.exp(-t * 120) * 0.5
    out[i] = (thump + noise) * PEAK
  }
  return limitPeak(out)
}

/** Two low buzzes. */
export function renderDeny(): Float32Array {
  const out = buffer(0.32)
  for (let i = 0; i < out.length; i++) {
    const t = i / SAMPLE_RATE
    const gate = t % 0.16 < 0.1 ? 1 : 0
    const saw = ((t * 110) % 1) * 2 - 1
    out[i] = saw * gate * PEAK * 0.7
  }
  return limitPeak(out)
}

/** Filtered noise burst. */
export function renderStatic(seconds = 0.4): Float32Array {
  const out = buffer(seconds)
  const rng = createRng(13)
  let low = 0
  for (let i = 0; i < out.length; i++) {
    const white = rng.next() * 2 - 1
    low += (white - low) * 0.45
    const fade = Math.min(1, i / 200) * Math.min(1, (out.length - i) / 400)
    out[i] = low * fade * PEAK
  }
  return limitPeak(out)
}

/**
 * Seamless 50 Hz mains hum. Duration is a whole number of cycles of every partial,
 * so the loop has no click.
 */
export function renderHum(seconds = 2): Float32Array {
  const out = buffer(seconds)
  for (let i = 0; i < out.length; i++) {
    const t = i / SAMPLE_RATE
    out[i] =
      (Math.sin(2 * Math.PI * 50 * t) * 0.6 +
        Math.sin(2 * Math.PI * 100 * t) * 0.25 +
        Math.sin(2 * Math.PI * 150 * t) * 0.1) *
      PEAK *
      0.5
  }
  return limitPeak(out)
}
