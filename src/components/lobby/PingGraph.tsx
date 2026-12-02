interface PingGraphProps {
  history: readonly number[]
  className?: string
}

const WIDTH = 120
const HEIGHT = 32
const MAX_MS = 200

/** Tiny line graph of recent ping. Values above 200 ms are clipped to the top edge. */
export function PingGraph({ history, className = '' }: PingGraphProps) {
  const points = history
    .map((value, i) => {
      const x = history.length <= 1 ? WIDTH : (i / (history.length - 1)) * WIDTH
      const y = HEIGHT - (Math.min(value, MAX_MS) / MAX_MS) * (HEIGHT - 2) - 1
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label="Ping history"
      preserveAspectRatio="none"
      className={`h-8 w-full border border-term-dim/40 bg-void ${className}`}
    >
      <line x1="0" y1={HEIGHT / 2} x2={WIDTH} y2={HEIGHT / 2} stroke="currentColor" strokeOpacity="0.15" strokeDasharray="2 3" />
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
