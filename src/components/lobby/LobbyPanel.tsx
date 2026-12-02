import type { ReactNode } from 'react'
import { DeadPixels } from '@/components/horror/DeadPixels'

interface LobbyPanelProps {
  title: string
  /** Right side of the title bar (a count, a badge). */
  aside?: ReactNode
  children: ReactNode
  className?: string
  /** Seed for this panel's dead pixels. */
  seed?: number
  /** Make the title flicker like a failing tube. */
  flicker?: boolean
}

/** Dark CRT-style panel: scanlines, inner glow, a few dead pixels. */
export function LobbyPanel({ title, aside, children, className = '', seed = 1, flicker = false }: LobbyPanelProps) {
  return (
    <section aria-label={title} className={`crt-panel relative flex min-h-0 flex-col ${className}`}>
      <h2 className="flex items-center justify-between gap-2 border-b border-term-dim/50 bg-soot px-2 py-0.5 text-lg tracking-[0.2em] text-term uppercase">
        <span className={flicker ? 'text-flicker' : ''}>{title}</span>
        {aside && <span className="text-base tracking-normal text-term-dim">{aside}</span>}
      </h2>
      <div className="relative min-h-0 flex-1 p-3">{children}</div>
      <DeadPixels seed={seed} />
    </section>
  )
}
