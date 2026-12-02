import { useState, type ReactNode } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { audioManager } from '@/audio/AudioManager'
import { Button, RetroChoice, RetroSlider, RetroToggle } from '@/components/ui'
import { getSaveSummary } from '@/game/systems/saveSummary'
import { useGameStore } from '@/store/gameStore'
import { hasAnyProgress, resetAllProgress } from '@/store/progress'
import { useSettingsStore } from '@/store/settingsStore'
import type { Quality } from '@/types/game'

const QUALITY_OPTIONS: readonly { value: Quality; label: string }[] = [
  { value: 'low', label: 'LOW' },
  { value: 'medium', label: 'MEDIUM' },
  { value: 'high', label: 'HIGH' },
]

const percent = (v: number) => `${Math.round(v * 100)}%`
const multiplier = (v: number) => `${v.toFixed(1)}x`

type ResetStage = 'idle' | 'first' | 'final' | 'done'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-3 border border-ash px-3 pt-1 pb-3">
      <legend className="px-2 text-term-dim uppercase">{title}</legend>
      {children}
    </fieldset>
  )
}

/** All settings controls. Every change is applied and saved immediately. */
export function SettingsPanel({ onClose }: { onClose: () => void }) {
  const volume = useSettingsStore((s) => s.volume)
  const sensitivity = useSettingsStore((s) => s.sensitivity)
  const quality = useSettingsStore((s) => s.quality)
  const reduceMotion = useSettingsStore((s) => s.reduceMotion)
  const reduceFlashing = useSettingsStore((s) => s.reduceFlashing)
  const invertY = useSettingsStore((s) => s.invertY)
  const assist = useSettingsStore((s) => s.assist)
  const fov = useSettingsStore((s) => s.fov)
  const uiScale = useSettingsStore((s) => s.uiScale)
  const setVolume = useSettingsStore((s) => s.setVolume)
  const update = useSettingsStore((s) => s.update)

  const game = useGameStore(
    useShallow((s) => ({
      act: s.act,
      zone: s.zone,
      handle: s.handle,
      playMs: s.stats.playMs,
      // Only here so the reset button re-evaluates when progress changes.
      progressMarker: s.endingsSeen.length + (s.checkpoint ? 1 : 0),
    })),
  )
  const canReset = hasAnyProgress()
  const [stage, setStage] = useState<ResetStage>('idle')
  const summary = getSaveSummary(game)

  return (
    <div className="space-y-4 text-xl">
      <Section title="Audio">
        <RetroSlider
          label="Master volume"
          min={0}
          max={1}
          step={0.05}
          value={volume.master}
          format={percent}
          onChange={(v) => setVolume('master', v)}
          onCommit={() => audioManager.play('ui.click')}
        />
        <RetroSlider
          label="Music volume"
          min={0}
          max={1}
          step={0.05}
          value={volume.ambience}
          format={percent}
          onChange={(v) => setVolume('ambience', v)}
        />
        <RetroSlider
          label="Effects volume"
          min={0}
          max={1}
          step={0.05}
          value={volume.sfx}
          format={percent}
          onChange={(v) => {
            setVolume('sfx', v)
            setVolume('ui', v)
          }}
          onCommit={() => audioManager.play('fx.static', { volume: 0.6 })}
        />
      </Section>

      <Section title="Controls">
        <RetroSlider
          label="Mouse sensitivity"
          min={0.2}
          max={3}
          step={0.1}
          value={sensitivity}
          format={multiplier}
          onChange={(v) => update({ sensitivity: Math.round(v * 10) / 10 })}
        />
        <RetroToggle label="Invert Y" checked={invertY} onChange={(on) => update({ invertY: on })} />
        <RetroToggle
          label="Assist mode"
          checked={assist}
          onChange={(on) => update({ assist: on })}
          description="PLAYER_13 is slower and acts less often. Every ending stays available."
        />
      </Section>

      <Section title="Video">
        <RetroChoice
          label="Graphics quality"
          value={quality}
          options={QUALITY_OPTIONS}
          onChange={(v) => update({ quality: v })}
        />
        <RetroSlider
          label="Field of view"
          min={60}
          max={100}
          step={1}
          value={fov}
          format={(v) => `${Math.round(v)}`}
          onChange={(v) => update({ fov: v })}
        />
        <RetroSlider
          label="Text size"
          min={0.8}
          max={1.5}
          step={0.05}
          value={uiScale}
          format={percent}
          onChange={(v) => update({ uiScale: Math.round(v * 100) / 100 })}
        />
        <RetroToggle
          label="Motion effects"
          checked={!reduceMotion}
          onChange={(on) => update({ reduceMotion: !on })}
          description="Screen shake, distortion and glitch transitions."
        />
        <RetroToggle
          label="Flicker effects"
          checked={!reduceFlashing}
          onChange={(on) => update({ reduceFlashing: !on })}
          description="Flickering light and static bursts. Turn off if flashing bothers you."
        />
      </Section>

      <Section title="Data">
        {stage === 'idle' && (
          <div className="flex flex-wrap items-center gap-3">
            <Button disabled={!canReset} onClick={() => setStage('first')}>
              Reset progress
            </Button>
            {!canReset && <span className="text-grey">NO SAVED PROGRESS</span>}
            {canReset && summary.valid && (
              <span className="text-grey">
                {summary.handle} · {summary.progressLabel}
              </span>
            )}
          </div>
        )}
        {stage === 'first' && (
          <div role="alertdialog" aria-label="Confirm reset" className="space-y-3">
            <p className="text-blood-hot">ERASE ALL SAVED PROGRESS?</p>
            <div className="flex gap-3">
              <Button onClick={() => setStage('final')}>Continue</Button>
              <Button autoFocus onClick={() => setStage('idle')}>
                Cancel
              </Button>
            </div>
          </div>
        )}
        {stage === 'final' && (
          <div role="alertdialog" aria-label="Final confirmation" className="space-y-3">
            <p className="text-blood-hot">THIS CANNOT BE UNDONE. Your saved game and seen endings will be deleted.</p>
            <div className="flex gap-3">
              <Button
                onClick={() => {
                  resetAllProgress()
                  setStage('done')
                }}
              >
                Erase now
              </Button>
              <Button autoFocus onClick={() => setStage('idle')}>
                Cancel
              </Button>
            </div>
          </div>
        )}
        {stage === 'done' && (
          <p role="status" className="text-term">
            PROGRESS ERASED.
          </p>
        )}
      </Section>

      <div className="flex justify-end">
        <Button onClick={onClose}>Close</Button>
      </div>
    </div>
  )
}
