import { useEffect, useState } from 'react'
import { Button } from '@/components/ui'
import { CLUES, KIND_LABEL } from '@/data/clues'
import { fillTemplate } from '@/game/systems/template'
import { useGameStore } from '@/store/gameStore'
import { useSettingsStore } from '@/store/settingsStore'
import { GameWindow } from './GameWindow'
import { closeOverlay } from './overlayControls'

const CPS = 90

/** Reads a log, note or tape transcript. Types in quickly; click the text to show it all. */
export function Reader({ clueId }: { clueId: string }) {
  const clue = CLUES[clueId]
  const handle = useGameStore((s) => s.handle)
  const decisions = useGameStore((s) => s.decisions)
  const reduceMotion = useSettingsStore((s) => s.reduceMotion)
  const body = clue ? fillTemplate(clue.body, { handle, decisions }) : ''
  const [shown, setShown] = useState(reduceMotion ? body.length : 0)

  useEffect(() => {
    if (reduceMotion || shown >= body.length) return
    const id = window.setTimeout(() => setShown((n) => Math.min(body.length, n + 6)), (1000 / CPS) * 6)
    return () => window.clearTimeout(id)
  }, [shown, body.length, reduceMotion])

  if (!clue) return null
  const done = shown >= body.length

  return (
    <GameWindow title={`${KIND_LABEL[clue.kind]}: ${clue.title}`}>
      <p className="mb-2 text-base text-term-dim">{clue.date}</p>
      <pre
        onClick={() => setShown(body.length)}
        className="cursor-pointer font-term text-xl leading-7 whitespace-pre-wrap text-bone"
      >
        <span aria-hidden={!done || undefined}>{body.slice(0, shown)}</span>
        {!done && <span className="sr-only">{body}</span>}
      </pre>
      <div className="mt-4 flex items-center justify-between gap-3">
        <span className="text-base text-term-dim">Saved to journal [J]</span>
        <Button autoFocus onClick={closeOverlay}>
          Close
        </Button>
      </div>
    </GameWindow>
  )
}
