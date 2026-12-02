import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Window } from './Window'

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

interface ModalProps {
  title: string
  onClose: () => void
  children: ReactNode
  tone?: 'normal' | 'danger'
  role?: 'dialog' | 'alertdialog'
  className?: string
  /** Element to focus after closing. Defaults to whatever had focus when the modal opened. */
  returnFocusTo?: HTMLElement | null
}

/**
 * A window over a dimmed backdrop.
 * Esc and backdrop click close it, Tab stays inside, and focus returns to the opener afterwards.
 * Initial focus: an element marked `data-autofocus` or already focused via `autoFocus`,
 * otherwise the first control in the body (never the title-bar close button).
 */
export function Modal({ title, onClose, children, tone, role, className = 'max-w-xl', returnFocusTo }: ModalProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  // Captured during the first render, before React's autoFocus moves focus into the modal.
  const [opener] = useState(
    () => returnFocusTo ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null),
  )

  useEffect(() => {
    const root = rootRef.current
    const body = bodyRef.current
    if (!root || !body) return
    const alreadyInside = root.contains(document.activeElement) && document.activeElement !== root
    if (!alreadyInside) {
      const target = body.querySelector<HTMLElement>('[data-autofocus]') ?? body.querySelector<HTMLElement>(FOCUSABLE)
      target?.focus()
    }
    return () => opener?.focus()
  }, [opener])

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation()
      onClose()
      return
    }
    if (event.key !== 'Tab' || !rootRef.current) return
    const items = Array.from(rootRef.current.querySelectorAll<HTMLElement>(FOCUSABLE))
    const first = items[0]
    const last = items[items.length - 1]
    if (!first || !last) return
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return (
    <div
      ref={rootRef}
      onKeyDown={onKeyDown}
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      className="fixed inset-0 z-40 flex items-center justify-center bg-void/80 p-3 sm:p-6"
    >
      <Window
        title={title}
        onClose={onClose}
        modal
        {...(tone && { tone })}
        {...(role && { role })}
        className={`max-h-full w-full ${className} flex flex-col overflow-hidden`}
      >
        <div ref={bodyRef} className="max-h-[75vh] overflow-y-auto pr-1">
          {children}
        </div>
      </Window>
    </div>
  )
}
