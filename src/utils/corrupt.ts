import type { Rng } from './rng'

const GLYPHS: readonly string[] = ['█', '▓', '▒', '░', '#', '/', '\\', '0', '1', '%']

/**
 * Replace a fraction of the non-space characters with noise glyphs.
 * Deterministic for a given rng state, so corruption is reproducible and testable.
 * The output always has the same length as the input.
 */
export function corruptText(text: string, rng: Rng, intensity = 0.15): string {
  const p = Math.min(1, Math.max(0, intensity))
  if (p === 0) return text
  let out = ''
  for (const ch of text) {
    out += ch !== ' ' && rng.chance(p) ? rng.pick(GLYPHS) : ch
  }
  return out
}
