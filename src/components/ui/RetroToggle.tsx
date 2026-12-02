import { useId } from 'react'
import { useUiSounds } from '@/hooks/useUiSounds'

interface RetroToggleProps {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  /** Short explanation shown under the label. */
  description?: string
}

/** `[X] ON` / `[ ] OFF` switch. */
export function RetroToggle({ label, checked, onChange, description }: RetroToggleProps) {
  const id = useId()
  const sounds = useUiSounds()
  return (
    <div className="grid grid-cols-[minmax(7rem,9rem)_1fr] items-start gap-3">
      <span id={id} className="text-term">
        {label}
      </span>
      <div>
        <button
          type="button"
          role="switch"
          aria-checked={checked}
          aria-labelledby={id}
          onClick={() => onChange(!checked)}
          {...sounds}
          className="text-xl tracking-wider text-bone hover:text-term-hot"
        >
          {checked ? '[X] ON ' : '[ ] OFF'}
        </button>
        {description && <p className="text-base text-grey">{description}</p>}
      </div>
    </div>
  )
}
