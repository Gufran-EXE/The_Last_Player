import { useId, type CSSProperties } from 'react'

interface RetroSliderProps {
  label: string
  value: number
  min: number
  max: number
  step: number
  /** Text shown on the right, e.g. "70%". Also used as the accessible value text. */
  format: (value: number) => string
  onChange: (value: number) => void
  /** Called when the user finishes a change (pointer up or key up). Used for sound previews. */
  onCommit?: () => void
}

/** Segmented slider. A native range input underneath, so keyboard and screen readers just work. */
export function RetroSlider({ label, value, min, max, step, format, onChange, onCommit }: RetroSliderProps) {
  const id = useId()
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div className="grid grid-cols-[minmax(7rem,9rem)_1fr_4.5rem] items-center gap-3">
      <label htmlFor={id} className="text-term">
        {label}
      </label>
      <input
        id={id}
        type="range"
        className="retro-range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={format(value)}
        style={{ '--pct': `${pct}%` } as CSSProperties}
        onChange={(event) => onChange(Number(event.target.value))}
        onPointerUp={onCommit}
        onKeyUp={onCommit}
      />
      {/* The value is announced through aria-valuetext on the input, so this readout is visual only. */}
      <span aria-hidden="true" className="text-right text-bone">
        {format(value)}
      </span>
    </div>
  )
}
