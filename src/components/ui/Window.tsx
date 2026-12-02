import type { ReactNode } from 'react'

interface WindowProps {
  title: string
  children: ReactNode
  tone?: 'normal' | 'danger'
  className?: string
  /** Marks the window as part of the in-game simulation (safety.md section 3). */
  role?: 'dialog' | 'alertdialog'
  /** When set, a [X] button is shown in the title bar. */
  onClose?: () => void
  modal?: boolean
}

/** An in-game client window with a title bar. All simulated system messages use this frame. */
export function Window({
  title,
  children,
  tone = 'normal',
  className = '',
  role = 'dialog',
  onClose,
  modal,
}: WindowProps) {
  const bar = tone === 'danger' ? 'bg-blood text-bone' : 'bg-dirt-hi text-bone'
  return (
    <section
      role={role}
      aria-label={title}
      aria-modal={modal || undefined}
      className={`border border-t-dirt-hi border-l-dirt-hi border-r-void border-b-void bg-dirt ${className}`}
    >
      <header className={`flex items-center justify-between px-2 py-0.5 text-lg uppercase ${bar}`}>
        <span>{title}</span>
        <span className="flex items-center gap-3">
          <span aria-hidden="true" className="text-grey">
            [SIM]
          </span>
          {onClose && (
            <button
              type="button"
              aria-label={`Close ${title}`}
              onClick={onClose}
              className="px-1 hover:bg-void hover:text-term-hot"
            >
              [X]
            </button>
          )}
        </span>
      </header>
      <div className="bg-charcoal/80 p-4 shadow-[inset_0_0_24px_rgba(0,0,0,0.7)]">{children}</div>
    </section>
  )
}
