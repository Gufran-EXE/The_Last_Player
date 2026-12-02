import type { ReactNode } from 'react'
import { Window } from '@/components/ui'
import { closeOverlay } from './overlayControls'

interface GameWindowProps {
  title: string
  children: ReactNode
  className?: string
  tone?: 'normal' | 'danger'
}

/**
 * An in-game window over the 3D view (logs, puzzles, journal). It does not pause the world:
 * PLAYER_13 keeps moving while you read (game-rules.md section 5). Esc still opens the pause menu.
 */
export function GameWindow({ title, children, className = 'max-w-2xl', tone }: GameWindowProps) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-void/60 p-3 sm:p-6">
      <div className={`w-full ${className}`}>
        <Window title={title} onClose={closeOverlay} modal {...(tone && { tone })}>
          <div className="max-h-[70vh] overflow-y-auto pr-1">{children}</div>
        </Window>
      </div>
    </div>
  )
}
