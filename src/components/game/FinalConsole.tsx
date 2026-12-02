import { useEffect, useRef, useState, type FormEvent } from 'react'
import { sceneManager } from '@/app/SceneManager'
import { audioManager } from '@/audio/AudioManager'
import { ENDINGS } from '@/data/endings'
import {
  EVIDENCE_HINTS,
  evidenceFrom,
  RELEASE_EMPATHY,
  RELEASE_EVIDENCE,
  resolveEnding,
  type ConsoleCommand,
} from '@/game/core/resolveEnding'
import { useGameStore } from '@/store/gameStore'
import { useJournalStore } from '@/store/journalStore'
import { useUiStore } from '@/store/uiStore'
import { GameWindow } from './GameWindow'

const COMMANDS: readonly ConsoleCommand[] = ['RELEASE', 'REPLACE', 'DISCONNECT']

/** The final console (narrative.md R8). Three commands, three endings. RELEASE needs the full truth. */
export function FinalConsole() {
  const handle = useGameStore((s) => s.handle)
  const [lines, setLines] = useState<string[]>([
    'SERVER 04 / ROOT CONSOLE',
    `SESSION S04-13 ATTACHED (${handle})`,
    '',
    'commands: help, status, RELEASE, REPLACE, DISCONNECT',
  ])
  const [input, setInput] = useState('')
  const [ending, setEnding] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' })
  }, [lines])

  const print = (...out: string[]) => setLines((prev) => [...prev, ...out])

  const status = (): string[] => {
    const found = evidenceFrom(Object.keys(useJournalStore.getState().collected))
    const empathy = useGameStore.getState().axes.empathy
    return [
      'KEYS:',
      ...RELEASE_EVIDENCE.map((tag) => `  ${found.has(tag) ? '[OK]' : '[??]'} ${EVIDENCE_HINTS[tag]}`),
      `  ${empathy >= RELEASE_EMPATHY ? '[OK]' : '[??]'} the twelve, at peace`,
    ]
  }

  const run = (event: FormEvent) => {
    event.preventDefault()
    if (ending) return
    const raw = input.trim()
    setInput('')
    audioManager.play('ui.type')
    print(`> ${raw}`)
    const cmd = raw.toUpperCase()
    if (cmd === 'HELP') {
      print(
        'RELEASE     close the twelve sessions and slot 13. requires every key.',
        'REPLACE     give slot 13 what it wants.',
        'DISCONNECT  cut the power and leave.',
        'status      show which keys are present.',
      )
      return
    }
    if (cmd === 'STATUS') {
      print(...status())
      return
    }
    if (!COMMANDS.includes(cmd as ConsoleCommand)) {
      print('unknown command. type help.')
      return
    }
    const game = useGameStore.getState()
    const result = resolveEnding({
      command: cmd as ConsoleCommand,
      evidence: evidenceFrom(Object.keys(useJournalStore.getState().collected)),
      empathy: game.axes.empathy,
      trust: game.axes.trust,
      consoleCatches: Number(game.flags['consoleCatches'] ?? 0),
    })
    if (!result.ok) {
      audioManager.play('ui.deny')
      print(
        'ACCESS DENIED: INSUFFICIENT KEYS',
        ...result.missing.map((tag) => `  missing: ${EVIDENCE_HINTS[tag]}`),
        ...(result.empathyShort ? ['  missing: the twelve are not at peace'] : []),
      )
      return
    }
    setEnding(true)
    game.recordDecision('D_FINAL_COMMAND', cmd)
    game.setFlag('ending', result.ending)
    game.recordEnding(result.ending)
    audioManager.play('ent.arrive', { volume: 0.7 })
    print(`${cmd} ACCEPTED.`, ENDINGS[result.ending].title)
    window.setTimeout(() => {
      useUiStore.getState().reset()
      sceneManager.go('ending')
    }, 2200)
  }

  return (
    <GameWindow title="SERVER 04: ROOT" tone="danger">
      <div className="h-80 overflow-y-auto bg-void p-2 font-term text-lg leading-6 whitespace-pre-wrap text-term" role="log" aria-live="polite">
        {lines.map((l, i) => (
          <div key={i} className={l.startsWith('ACCESS DENIED') ? 'text-blood-hot' : ''}>
            {l}
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <form onSubmit={run} className="mt-2 flex items-center gap-2">
        <label htmlFor="console-input" className="shrink-0 text-blood-hot">
          ROOT&gt;
        </label>
        <input
          id="console-input"
          value={input}
          onChange={(e) => setInput(e.target.value.slice(0, 30))}
          autoFocus
          disabled={ending}
          autoComplete="off"
          spellCheck={false}
          placeholder="type a command"
          className="min-w-0 flex-1 border border-t-void border-l-void border-r-ash border-b-ash bg-soot px-2 py-1 text-xl text-bone caret-term"
        />
      </form>
    </GameWindow>
  )
}
