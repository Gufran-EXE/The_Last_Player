interface CrtDistortionFilterProps {
  /** Reference with `style={{ filter: 'url(#id)' }}`. */
  id: string
  /** Maximum displacement in px. Keep this small: 2 to 3. */
  scale?: number
  seed?: number
}

/**
 * Slight, static screen distortion: a gentle low-frequency wave, like a bent CRT.
 * It does not animate, so it costs nothing per frame and cannot cause motion discomfort.
 */
export function CrtDistortionFilter({ id, scale = 3, seed = 4 }: CrtDistortionFilterProps) {
  return (
    <svg aria-hidden="true" width="0" height="0" className="absolute">
      <filter id={id} x="-2%" y="-2%" width="104%" height="104%">
        <feTurbulence type="fractalNoise" baseFrequency="0.006 0.03" numOctaves="1" seed={seed} result="warp" />
        <feDisplacementMap in="SourceGraphic" in2="warp" scale={scale} xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  )
}
