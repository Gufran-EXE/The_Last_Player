import type { ButtonHTMLAttributes } from 'react'
import { useUiSounds } from '@/hooks/useUiSounds'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Silence the hover/click sounds (for example on a button that plays its own). */
  silent?: boolean
}

/** Beveled, square, bracketed client button. */
export function Button({ children, className = '', silent = false, disabled, ...rest }: ButtonProps) {
  const sounds = useUiSounds()
  // `aria-disabled` buttons stay clickable (so the game can explain why), but they are quiet.
  const inert = disabled || rest['aria-disabled'] === true || rest['aria-disabled'] === 'true'
  return (
    <button
      type="button"
      disabled={disabled}
      {...(silent || inert ? {} : sounds)}
      className={[
        'border-2 px-4 py-1 font-term text-xl uppercase tracking-wider',
        'border-t-ash border-l-ash border-r-void border-b-void bg-soot text-bone',
        'hover:text-term-hot active:border-t-void active:border-l-void active:border-r-ash active:border-b-ash',
        'disabled:cursor-not-allowed disabled:text-grey disabled:hover:text-grey',
        'aria-disabled:cursor-not-allowed aria-disabled:text-grey aria-disabled:hover:text-grey',
        className,
      ].join(' ')}
      {...rest}
    >
      [ {children} ]
    </button>
  )
}
