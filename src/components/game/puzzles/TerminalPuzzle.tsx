import { useEffect, useRef, useState, type FormEvent } from 'react'
import { audioManager } from '@/audio/AudioManager'
import { CLUES } from '@/data/clues'
import type { TerminalPuzzle as Def } from '@/data/puzzles'
import { applyEffects, collectClue } from '@/game/core/applyEffects'
import { looksLikePassword, runTerminalCommand } from '@/game/puzzles/validators'
import { fillTemplate } from '@/game/systems/template'
import { useGameStore } from '@/store/gameStore'
import { GameWindow } from '../GameWindow'
import { solvePuzzle } from '../overlayControls'

/**
 * The admin terminal. A fictional, in-memory file system only (safety.md section 2): the prompt is
 * always SERVER-04 ADMIN, and it never asks for or keeps a password.
 */
export function TerminalPuzzle({ def }: { def: Def }) {
  const [lines, setLines] = useState<string[]>(['SERVER-04 ADMIN TERMINAL', 'type help'])
  const [input, setInput] = useState('')
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' })
  }, [lines])

  const run = (event: FormEvent) => {
    event.preventDefault()
    const line = input
    setInput('')
    const result = runTerminalCommand(line, def.files, def.sessionId)
    const game = useGameStore.getState()
    const ctx = { handle: game.handle, decisions: game.decisions }
    const sessionLog = fillTemplate(CLUES['c_session_log']?.body ?? '', ctx)
    const output = result.output.flatMap((l) => (l === '{SESSION_LOG}' ? sessionLog.split('\n') : [fillTemplate(l, ctx)]))
    audioManager.play('ui.type')
    if (result.clear) {
      setLines([])
    } else {
      setLines((prev) => [...prev, `SERVER-04 ADMIN> ${line}`, ...output])
    }
    // Clues from files go to the journal without leaving the terminal.
    for (const effect of result.effects) {
      if (effect.t === 'clue') collectClue(effect.id, false)
      else applyEffects([effect])
    }
    if (result.solved) window.setTimeout(() => solvePuzzle(def.id), 900)
  }

  const warn = looksLikePassword(input)

  return (
    <GameWindow title={def.title}>
      <div className="h-80 overflow-y-auto bg-void p-2 font-term text-lg leading-6 whitespace-pre-wrap text-term" role="log" aria-live="polite">
        {lines.map((l, i) => (
          <div key={i}>{l}</div>
        ))}
        <div ref={endRef} />
      </div>
      <form onSubmit={run} className="mt-2 flex items-center gap-2">
        <label htmlFor="terminal-input" className="shrink-0 text-term-dim">
          SERVER-04 ADMIN&gt;
        </label>
        <input
          id="terminal-input"
          value={input}
          onChange={(e) => setInput(e.target.value.slice(0, 60))}
          autoFocus
          autoComplete="off"
          spellCheck={false}
          placeholder="e.g. ls"
          className="min-w-0 flex-1 border border-t-void border-l-void border-r-ash border-b-ash bg-soot px-2 py-1 text-xl text-bone caret-term"
        />
      </form>
      {warn && <p className="mt-2 text-amber">This terminal never needs a password. Don't type real ones here.</p>}
    </GameWindow>
  )
}
