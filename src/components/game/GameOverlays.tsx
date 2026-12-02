import { PUZZLES } from '@/data/puzzles'
import { ZONES } from '@/data/zones'
import { useGameStore } from '@/store/gameStore'
import { usePlayStore } from '@/store/playStore'
import { useSettingsStore } from '@/store/settingsStore'
import { FinalConsole } from './FinalConsole'
import { Journal } from './Journal'
import { CodePuzzle } from './puzzles/CodePuzzle'
import { FrequencyPuzzle } from './puzzles/FrequencyPuzzle'
import { TerminalPuzzle } from './puzzles/TerminalPuzzle'
import { Reader } from './Reader'

/** Whichever in-game window is open. */
export function GameOverlays() {
  const overlay = usePlayStore((s) => s.overlay)
  if (!overlay) return null
  switch (overlay.type) {
    case 'read':
      return <Reader key={overlay.clueId} clueId={overlay.clueId} />
    case 'journal':
      return <Journal />
    case 'console':
      return <FinalConsole />
    case 'puzzle': {
      const def = PUZZLES[overlay.id]
      if (def.type === 'frequency') return <FrequencyPuzzle def={def} />
      if (def.type === 'code') return <CodePuzzle def={def} />
      return <TerminalPuzzle def={def} />
    }
  }
}

/** Zone title card on arrival (design.md: fadeDark). Pure CSS, so it needs no timers. */
export function ActCard() {
  const card = usePlayStore((s) => s.actCard)
  if (!card) return null
  const zone = ZONES[card.zone]
  return (
    <div key={card.seq} aria-live="polite" className="act-card pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center bg-void">
      <p className="text-xl tracking-[0.5em] text-term-dim">{zone.subtitle}</p>
      <h2 className="mt-2 font-title text-5xl tracking-[0.35em] text-bone uppercase sm:text-6xl">{zone.title}</h2>
    </div>
  )
}

/** Caught: the screen cuts to static and a fake dropped connection, then you are back. */
export function CaughtOverlay() {
  const seq = usePlayStore((s) => s.caughtSeq)
  const reduceFlashing = useSettingsStore((s) => s.reduceFlashing)
  if (seq === 0) return null
  return (
    <div
      key={seq}
      role="status"
      className={`pointer-events-none absolute inset-0 z-40 flex items-center justify-center bg-void ${reduceFlashing ? 'caught-fade' : 'caught-cut'}`}
    >
      <div className="static-noise absolute inset-0 opacity-20" />
      <p className="relative text-2xl tracking-[0.3em] text-blood-hot">CONNECTION INTERRUPTED</p>
    </div>
  )
}

/** Shown when the mouse is not captured. Clicking anywhere on the game captures it. */
export function ClickToPlay() {
  const locked = usePlayStore((s) => s.pointerLocked)
  const overlay = usePlayStore((s) => s.overlay)
  const act = useGameStore((s) => s.act)
  if (locked || overlay) return null
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[22%] z-20 flex justify-center px-4">
      <div className="bg-void/80 px-5 py-3 text-center text-lg text-term">
        <p className="text-2xl tracking-widest text-bone">[ CLICK TO PLAY ]</p>
        <p className="mt-2 text-term-dim">
          WASD move · MOUSE look · SHIFT sprint · C crouch · F light · E use · J journal · ESC pause
        </p>
        {act === 1 && <p className="mt-1 text-term-dim">1 2 3 answer chat</p>}
      </div>
    </div>
  )
}
