import { useId, type KeyboardEvent } from 'react'
import { useUiSounds } from '@/hooks/useUiSounds'

interface RetroChoiceProps<T extends string> {
  label: string
  value: T
  options: readonly { value: T; label: string }[]
  onChange: (value: T) => void
}

/** Pick one option: `[ LOW ] [ MEDIUM ] [ HIGH ]`. Arrow keys move the selection. */
export function RetroChoice<T extends string>({ label, value, options, onChange }: RetroChoiceProps<T>) {
  const id = useId()
  const sounds = useUiSounds()

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const delta = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0
    if (delta === 0) return
    event.preventDefault()
    const index = options.findIndex((o) => o.value === value)
    const next = options[(index + delta + options.length) % options.length]
    if (next) onChange(next.value)
  }

  return (
    <div className="grid grid-cols-[minmax(7rem,9rem)_1fr] items-center gap-3">
      <span id={id} className="text-term">
        {label}
      </span>
      <div role="radiogroup" aria-labelledby={id} onKeyDown={onKeyDown} className="flex flex-wrap gap-2">
        {options.map((option) => {
          const selected = option.value === value
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => onChange(option.value)}
              {...sounds}
              className={`px-2 text-xl tracking-wider ${selected ? 'bg-term text-void' : 'text-bone hover:text-term-hot'}`}
            >
              {option.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
