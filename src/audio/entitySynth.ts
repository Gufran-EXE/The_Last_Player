import { createRng } from '@/utils/rng'
import { finishSound, makeBuffer, TAU } from './dsp'
import { SAMPLE_RATE } from './synth'

/** PLAYER_13's sounds. Low, detuned and crushed, but always soft-attacked and peak-limited. */

/** Reduce bit depth and sample rate: the sound of audio that was never meant to be decoded. */
function crush(samples: Float32Array, levels: number, hold: number): Float32Array {
  let held = 0
  for (let i = 0; i < samples.length; i++) {
    if (i % hold === 0) held = Math.round((samples[i] ?? 0) * levels) / levels
    samples[i] = held
  }
  return samples
}

/**
 * The arrival: two sub tones beating against each other, sagging in pitch, driven into soft
 * distortion and crushed. 40 ms attack, long release.
 */
export function renderArrival(): Float32Array {
  const seconds = 2.8
  const out = makeBuffer(seconds)
  const rng = createRng(1313)
  let a = 0
  let b = 0
  let grit = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / SAMPLE_RATE
    const sag = 1 - 0.18 * (t / seconds)
    a += (TAU * 46 * sag) / SAMPLE_RATE
    b += (TAU * 48.7 * sag) / SAMPLE_RATE
    grit += (rng.next() * 2 - 1 - grit) * 0.05
    const body = Math.sin(a) + Math.sin(b) * 0.8 + Math.sin(a * 2.01) * 0.25 + grit * 0.6
    const swell = Math.min(1, t / 0.6)
    out[i] = Math.tanh(body * 2.2) * swell
  }
  crush(out, 24, 3)
  return finishSound(out, 40, 1_100)
}

/** The chat ping, pitched down and detuned, preceded by a reversed tail that swells into it. */
export function renderPing13(): Float32Array {
  const tail = 0.22
  const blip = 0.16
  const out = makeBuffer(tail + blip)
  const tailN = Math.floor(tail * SAMPLE_RATE)
  let phase = 0
  let phase2 = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / SAMPLE_RATE
    if (i < tailN) {
      // Reversed decay: grows towards the blip instead of fading from it.
      const r = (tailN - i) / SAMPLE_RATE
      out[i] = Math.sin(TAU * 300 * r) * Math.exp(-r * 14) * 0.5
    } else {
      const u = t - tail
      const f = 520 - 260 * (u / blip)
      phase += (TAU * f) / SAMPLE_RATE
      phase2 += (TAU * f * 1.031) / SAMPLE_RATE
      out[i] = (Math.sin(phase) + Math.sin(phase2) * 0.7) * Math.exp(-u * 18)
    }
  }
  return finishSound(out, 20, 40)
}
