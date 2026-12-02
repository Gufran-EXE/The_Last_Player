interface StaticNoiseProps {
  /** Overlay opacity 0..1. The caller is responsible for keeping this low (see safety.md). */
  level: number
  /** When false the noise is a still texture (reduce motion / reduce flashing). */
  animated?: boolean
}

/**
 * Analog static: green-tinted speckle that jumps in steps. CSS only, no canvas.
 * Mean brightness stays constant while the texture moves, so it never reads as a full-screen flash.
 */
export function StaticNoise({ level, animated = true }: StaticNoiseProps) {
  if (level < 0.01) return null
  return (
    <div
      aria-hidden="true"
      className={`static-noise pointer-events-none absolute inset-0 ${animated ? 'static-noise-animated' : ''}`}
      style={{ opacity: level }}
    />
  )
}
