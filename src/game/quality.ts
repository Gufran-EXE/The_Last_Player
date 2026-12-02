import type { Quality } from '@/types/game'

export interface QualityPreset {
  /** [min, max] device pixel ratio passed to the Canvas. */
  dpr: [number, number]
  shadowMapSize: number
  postProcessing: boolean
}

/** Quality presets from tech.md. Gameplay-relevant geometry never changes with quality. */
export const QUALITY_PRESETS: Readonly<Record<Quality, QualityPreset>> = {
  low: { dpr: [1, 1], shadowMapSize: 512, postProcessing: false },
  medium: { dpr: [1, 1.5], shadowMapSize: 1024, postProcessing: true },
  high: { dpr: [1, 2], shadowMapSize: 1024, postProcessing: true },
}
