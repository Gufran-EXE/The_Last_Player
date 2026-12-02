/** Pure sanity helpers. Thresholds come from game-rules.md (70, 40, 15). */

export const SANITY_MAX = 100
export const SANITY_TIER_THRESHOLDS = [70, 40, 15] as const

/** 0 = stable, 1 = uneasy, 2 = distressed, 3 = breaking. */
export function getSanityTier(value: number): number {
  let tier = 0
  for (const threshold of SANITY_TIER_THRESHOLDS) {
    if (value < threshold) tier += 1
  }
  return tier
}
