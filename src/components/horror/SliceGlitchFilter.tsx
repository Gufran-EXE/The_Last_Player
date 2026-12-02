interface SliceGlitchFilterProps {
  id: string
  /** A new seed moves the bands, so no two glitches look the same. */
  seed: number
}

/**
 * Slice glitch (design.md section 8): horizontal bands of the screen shift sideways by about 5 to
 * 10 px. Turbulence that varies only vertically makes the bands; a stepped transfer table turns
 * them into hard offsets; the green channel is pinned to 0.5 so nothing moves vertically.
 * Apply it only for 60 to 160 ms at a time.
 */
export function SliceGlitchFilter({ id, seed }: SliceGlitchFilterProps) {
  return (
    <svg aria-hidden="true" width="0" height="0" className="absolute">
      <filter id={id} x="-5%" y="0" width="110%" height="100%" colorInterpolationFilters="sRGB">
        <feTurbulence type="turbulence" baseFrequency="0 0.035" numOctaves="1" seed={seed} result="bands" />
        <feComponentTransfer in="bands" result="steps">
          <feFuncR type="discrete" tableValues="0.5 0.5 0.15 0.5 0.85 0.5 0.5 0.3 0.5" />
        </feComponentTransfer>
        <feColorMatrix in="steps" type="matrix" values="1 0 0 0 0  0 0 0 0 0.5  0 0 0 0 0  0 0 0 0 1" result="map" />
        <feDisplacementMap in="SourceGraphic" in2="map" scale="28" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  )
}
