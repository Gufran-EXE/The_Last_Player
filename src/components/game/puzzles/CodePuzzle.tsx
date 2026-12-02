import { useEffect, useState, type KeyboardEvent } from 'react'
import { audioManager } from '@/audio/AudioManager'
import { Button } from '@/components/ui'
import type { CodePuzzle as Def } from '@/data/puzzles'
import { reportNoise } from '@/game/entity/entityRuntime'
import { player } from '@/game/player/playerState'
import { checkCode, CODE_LOCKOUT_MS, CODE_MAX_TRIES } from '@/game/puzzles/validators'
import { useGameStore } from '@/store/gameStore'
import { GameWindow } from '../GameWindow'
import { solvePuzzle } from '../overlayControls'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', 'OK'] as const

/** Keypad code lock. Five wrong tries lock it for 20 s and make a noise (game-rules.md section 5). */
export function CodePuzzle({ def }: { def: Def }) {
  const [entry, setEntry] = useState('')
  const [message, setMessage] = useState('')
  const [lockedFor, setLockedFor] = useState(0)
  const triesKey = `tries_${def.id}`
  const tries = useGameStore((s) => Number(s.flags[triesKey] ?? 0))
  const setFlag = useGameStore((s) => s.setFlag)

  useEffect(() => {
    if (lockedFor <= 0) return
    const id = window.setTimeout(() => setLockedFor((s) => Math.max(0, s - 1)), 1000)
    return () => window.clearTimeout(id)
  }, [lockedFor])

  const press = (key: (typeof KEYS)[number] | string) => {
    if (lockedFor > 0) return
    audioManager.play('ui.hover', { volume: 1 })
    if (key === 'CLR') {
      setEntry('')
      return
    }
    if (key === 'OK') {
      submit()
      return
    }
    if (/^\d$/.test(key) && entry.length < def.code.length) setEntry((e) => e + key)
  }

  const submit = () => {
    if (checkCode(entry, def.code)) {
      solvePuzzle(def.id)
      return
    }
    const n = tries + 1
    audioManager.play('ui.deny')
    setEntry('')
    if (n >= CODE_MAX_TRIES) {
      setFlag(triesKey, 0)
      setLockedFor(CODE_LOCKOUT_MS / 1000)
      setMessage('KEYPAD LOCKED.')
      reportNoise(player.x, player.z, 10)
      return
    }
    setFlag(triesKey, n)
    setMessage(`WRONG CODE. ${CODE_MAX_TRIES - n} TRIES LEFT.`)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (/^\d$/.test(e.key)) press(e.key)
    else if (e.key === 'Enter') press('OK')
    else if (e.key === 'Backspace') setEntry((v) => v.slice(0, -1))
    else return
    e.preventDefault()
    e.stopPropagation()
  }

  const display = def.code
    .split('')
    .map((_, i) => entry[i] ?? '_')
    .join(' ')

  return (
    <GameWindow title={def.title} className="max-w-sm">
      <div tabIndex={0} onKeyDown={onKeyDown} autoFocus className="outline-none" aria-label="Keypad. Type digits, Enter to submit.">
        <p className="bg-void p-2 text-center text-4xl tracking-[0.4em] text-term-hot" aria-live="polite">
          {lockedFor > 0 ? `LOCK ${lockedFor}` : display}
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {KEYS.map((k) => (
            <Button key={k} silent onClick={() => press(k)} aria-disabled={lockedFor > 0} className="px-0">
              {k}
            </Button>
          ))}
        </div>
        {message && <p className="mt-2 text-amber">{message}</p>}
      </div>
    </GameWindow>
  )
}
