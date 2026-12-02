import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import { useUiSounds } from '@/hooks/useUiSounds'

interface MenuItemProps {
  label: string
  /** Optional second line (for example the save you would continue). */
  detail?: string
  /** One-line description shown in the status line while hovered or focused. */
  hint: string
  danger?: boolean
  primary?: boolean
  /** Receives the clicked element so the caller can return focus to it later. */
  onSelect: (element: HTMLElement) => void
  onHint: (hint: string) => void
}

/** One row of the launcher list. Hover and focus invert the row; the label nudges once. */
export function MenuItem({ label, detail, hint, danger, primary, onSelect, onHint }: MenuItemProps) {
  const sounds = useUiSounds()
  return (
    <button
      type="button"
      role="menuitem"
      data-primary={primary || undefined}
      onClick={(event) => onSelect(event.currentTarget)}
      onPointerEnter={() => {
        sounds.onPointerEnter()
        onHint(hint)
      }}
      onPointerLeave={() => onHint('')}
      onFocus={(event) => {
        onHint(hint)
        // Tick for keyboard focus only; pointer hover already played its own.
        try {
          if (event.currentTarget.matches(':focus-visible')) sounds.onPointerEnter()
        } catch {
          // :focus-visible unsupported. Skip the tick.
        }
      }}
      onBlur={() => onHint('')}
      onClickCapture={sounds.onClickCapture}
      className={`menu-item group ${danger ? 'menu-item-danger' : ''}`}
    >
      <span aria-hidden="true" className="menu-caret">
        &gt;
      </span>
      <span className="menu-label">
        {label}
        {detail && <span className="block text-base tracking-widest normal-case opacity-70">{detail}</span>}
      </span>
    </button>
  )
}

/** The vertical list. Arrow keys, Home and End move focus. */
export function LauncherMenu({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null)

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const items = Array.from(ref.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])
    if (items.length === 0) return
    const current = items.indexOf(document.activeElement as HTMLElement)
    let next = -1
    if (event.key === 'ArrowDown') next = (current + 1) % items.length
    else if (event.key === 'ArrowUp') next = (current - 1 + items.length) % items.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = items.length - 1
    if (next === -1) return
    event.preventDefault()
    items[next]?.focus()
  }

  return (
    <nav ref={ref} role="menu" aria-label="Main menu" onKeyDown={onKeyDown} className="flex flex-col items-start">
      {children}
    </nav>
  )
}
