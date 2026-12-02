import { useEffect, useMemo, useState } from 'react'
import { audioManager } from '@/audio/AudioManager'
import { Button, RetroSlider } from '@/components/ui'
import type { FrequencyPuzzle as Def } from '@/data/puzzles'
import { reportNoise } from '@/game/entity/entityRuntime'
import { player } from '@/game/player/playerState'
import { isFrequencyLocked, signalStrength } from '@/game/puzzles/validators'
import { corruptText } from '@/utils/corrupt'
import { createRng } from '@/utils/rng'
import { GameWindow } from '../GameWindow'
import { solvePuzzle } from '../overlayControls'

/** Frequency tuning (game-rules.md section 5): static thins out as you get close; a voice comes through. */
export function FrequencyPuzzle({ def }: { def: Def }) {
  const [value, setValue] = useState(33)
  const [message, setMessage] = useState('')
  const strength = signalStrength(value, def.target)

  useEffect(() => {
    audioManager.play('amb.static', { volume: 0.9, fadeInMs: 400 })
    return () => audioManager.stop('amb.static', 300)
  }, [])

  useEffect(() => {
    audioManager.fadeTo('amb.static', 0.9 - strength * 0.8, 120)
  }, [strength])

  const heard = useMemo(
    () => corruptText(def.transmission, createRng(Math.round(value * 10)), Math.max(0, 1 - strength * 1.15)),
    [def.transmission, value, strength],
  )

  const lock = () => {
    if (isFrequencyLocked(value, def.target, def.tolerance)) {
      solvePuzzle(def.id)
      return
    }
    audioManager.play('ui.deny')
    reportNoise(player.x, player.z, 6)
    setMessage('NOTHING ON THIS BAND.')
  }

  return (
    <GameWindow title={def.title}>
      <p className="text-4xl tracking-widest text-term-hot">{value.toFixed(1)} MHz</p>
      <div className="mt-3">
        <RetroSlider
          label="Dial"
          min={def.min}
          max={def.max}
          step={def.step}
          value={value}
          format={(v) => v.toFixed(1)}
          onChange={(v) => {
            setValue(Math.round(v * 10) / 10)
            setMessage('')
          }}
        />
      </div>
      <p className="mt-2 text-base text-term-dim">Arrow keys move the dial by 0.1. Tune slowly.</p>
      <div className="mt-4 min-h-16 border border-term-dim/40 bg-void p-2 text-xl text-term" aria-live="polite">
        <span className="text-term-dim">SIGNAL {'|'.repeat(Math.round(strength * 10)).padEnd(10, '.')} </span>
        <p className={strength > 0.85 ? 'text-bone' : 'text-term-dim'}>{heard}</p>
      </div>
      {message && <p className="mt-2 text-amber">{message}</p>}
      <div className="mt-4 flex justify-end">
        <Button onClick={lock}>Lock frequency</Button>
      </div>
    </GameWindow>
  )
}
