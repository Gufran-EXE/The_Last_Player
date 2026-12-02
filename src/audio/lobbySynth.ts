import { finishSound, makeBuffer, TAU } from './dsp'
import { SAMPLE_RATE } from './synth'

/** Sounds for the lobby: a slow room tone, distant sounds, and two small notification tones. */

const LOOP_SECONDS = 8

/**
 * Slow ambient bed: mains hum with a slow beat, a faint fluorescent buzz, and a gentle "breathing".
 * Every frequency is a whole multiple of 1/8 Hz, so the 8 second loop has no seam.
 */
export function renderLobbyAmbience(): Float32Array {
  const out = makeBuffer(LOOP_SECONDS)
  for (let i = 0; i < out.length; i++) {
    const t = i / SAMPLE_RATE
    const breath = 0.75 + 0.25 * Math.sin((TAU * t) / LOOP_SECONDS - Math.PI / 2)
    const wander = 0.5 + 0.5 * Math.sin((TAU * t) / LOOP_SECONDS)
    const tone =
      Math.sin(TAU * 50 * t) * 0.5 +
      Math.sin(TAU * 50.25 * t) * 0.35 +
      Math.sin(TAU * 100.5 * t) * 0.12 +
      Math.sin(TAU * 73.5 * t) * 0.08 * wander +
      Math.sin(TAU * 120 * t) * 0.03 * (0.5 + 0.5 * Math.sin(TAU * 0.5 * t))
    out[i] = tone * breath
  }
  return finishSound(out, 0, 0)
}

/** A low, muffled thump with a faint metallic ring, as if something moved in another room. */
export function renderDistant(): Float32Array {
  const out = makeBuffer(3.2)
  for (let i = 0; i < out.length; i++) {
    const t = i / SAMPLE_RATE
    const hit = Math.max(0, t - 0.15)
    const thump = Math.sin(TAU * 52 * hit) * Math.exp(-hit * 9) * (t > 0.15 ? 1 : 0)
    const ring =
      (Math.sin(TAU * 421 * hit) * 0.14 + Math.sin(TAU * 633 * hit) * 0.08) * Math.exp(-hit * 2.2) * (t > 0.15 ? 1 : 0)
    out[i] = thump * 0.8 + ring
  }
  return finishSound(out, 30, 700)
}

/** Short rising blip for a new message. */
export function renderPing(): Float32Array {
  const out = makeBuffer(0.09)
  let phase = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / SAMPLE_RATE
    phase += (TAU * (700 + 400 * (t / 0.09))) / SAMPLE_RATE
    out[i] = Math.sin(phase) * Math.exp(-t * 28)
  }
  return finishSound(out, 3, 20)
}

/** Two low beeps for warnings. */
export function renderWarn(): Float32Array {
  const out = makeBuffer(0.28)
  for (let i = 0; i < out.length; i++) {
    const t = i / SAMPLE_RATE
    const on = t % 0.14 < 0.08 ? 1 : 0
    const square = Math.sin(TAU * 220 * t) > 0 ? 1 : -1
    out[i] = square * on * 0.6 + Math.sin(TAU * 440 * t) * on * 0.2
  }
  return finishSound(out, 5, 25)
}
