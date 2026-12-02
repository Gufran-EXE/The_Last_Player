interface SignalBarsProps {
  /** 0 to 5 */
  bars: number
}

/** Five rising bars. The top lit bar flickers a little, like a loose connection. */
export function SignalBars({ bars }: SignalBarsProps) {
  return (
    <span aria-hidden="true" className="inline-flex h-4 items-end gap-[2px]">
      {[1, 2, 3, 4, 5].map((level) => (
        <span
          key={level}
          className={`w-1.5 ${level <= bars ? 'bg-term' : 'bg-ash'} ${level === bars ? 'signal-flicker' : ''}`}
          style={{ height: `${level * 20}%` }}
        />
      ))}
    </span>
  )
}
