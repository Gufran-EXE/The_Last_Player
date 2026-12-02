import { SAMPLE_RATE } from './synth'

/** Small shared helpers for the sound generators. */

export const TAU = Math.PI * 2
export const SOUND_PEAK = 0.4

export function makeBuffer(seconds: number): Float32Array {
  return new Float32Array(Math.floor(seconds * SAMPLE_RATE))
}

/**
 * Apply a soft attack and release, then normalize the peak down to `peak` (never up).
 * Pass 0 for both fades when the sound must loop seamlessly.
 */
export function finishSound(
  samples: Float32Array,
  attackMs: number,
  releaseMs: number,
  peak: number = SOUND_PEAK,
): Float32Array {
  const inN = attackMs > 0 ? Math.max(1, Math.floor((attackMs / 1000) * SAMPLE_RATE)) : 0
  const outN = releaseMs > 0 ? Math.max(1, Math.floor((releaseMs / 1000) * SAMPLE_RATE)) : 0
  let max = 0
  for (let i = 0; i < samples.length; i++) {
    const a = inN > 0 ? Math.min(1, i / inN) : 1
    const r = outN > 0 ? Math.min(1, (samples.length - 1 - i) / outN) : 1
    const v = (samples[i] ?? 0) * a * r
    samples[i] = v
    max = Math.max(max, Math.abs(v))
  }
  if (max > peak) {
    const gain = peak / max
    for (let i = 0; i < samples.length; i++) samples[i] = (samples[i] ?? 0) * gain
  }
  return samples
}
