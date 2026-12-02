import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { sceneManager } from '@/app/SceneManager'
import { audioManager } from '@/audio/AudioManager'
import type { SoundId } from '@/audio/sounds'
import { CrtDistortionFilter } from '@/components/horror/CrtDistortionFilter'
import { StaticNoise } from '@/components/horror/StaticNoise'
import { BOOT_CONTENT } from '@/data/boot'
import {
  buildBootSchedule,
  countTypedChars,
  cuesBetween,
  deriveBootView,
  type AudioCue,
} from '@/game/systems/bootSchedule'
import { useSettingsStore } from '@/store/settingsStore'
import { createRng } from '@/utils/rng'

/** Sounds that belong to the cinematic. All are stopped when it ends or is skipped. */
const BOOT_SOUNDS: readonly SoundId[] = ['boot.power', 'amb.hum', 'fx.stutter', 'fx.static', 'boot.warning', 'boot.logo']
const SKIP_FADE_MS = 250
/** Longest single step the clock will advance, so a hidden tab pauses the cinematic instead of skipping it. */
const MAX_DT_MS = 100
const RENDER_INTERVAL_MS = 32

function runCue(cue: AudioCue): void {
  if (cue.kind === 'play') {
    audioManager.play(cue.id, {
      ...(cue.volume !== undefined && { volume: cue.volume }),
      ...(cue.fadeInMs !== undefined && { fadeInMs: cue.fadeInMs }),
    })
  } else {
    audioManager.stop(cue.id, cue.fadeMs)
  }
}

/**
 * The opening cinematic. A pure schedule (game/systems/bootSchedule.ts) says what is on screen at
 * each moment; this component runs the clock, plays the audio cues and renders the result.
 *
 * Flow: black -> power sound -> cursor -> terminal text -> freeze -> warning -> blackout -> logo -> menu.
 * Skippable at any time with Esc, Enter, Space or the Skip button.
 */
export function BootSequence() {
  const reduceMotion = useSettingsStore((s) => s.reduceMotion)
  const reduceFlashing = useSettingsStore((s) => s.reduceFlashing)
  const quality = useSettingsStore((s) => s.quality)

  const schedule = useMemo(() => buildBootSchedule(), [])
  // Browsers only allow audio after a gesture. First-time players already clicked the content warning.
  const [armed, setArmed] = useState(() => audioManager.isUnlocked)
  const [elapsed, setElapsed] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const leavingRef = useRef(false)
  const leaveTimer = useRef<number | null>(null)

  const leave = useCallback((fadeMs: number) => {
    if (leavingRef.current) return
    leavingRef.current = true
    setLeaving(true)
    BOOT_SOUNDS.forEach((id) => audioManager.stop(id, fadeMs))
    leaveTimer.current = window.setTimeout(() => {
      sceneManager.go('menu')
    }, fadeMs)
  }, [])

  const skip = useCallback(() => {
    audioManager.unlock()
    leave(SKIP_FADE_MS)
  }, [leave])

  // Clean up on unmount: no stray timers, no stray sounds.
  useEffect(() => {
    leavingRef.current = false
    return () => {
      if (leaveTimer.current !== null) window.clearTimeout(leaveTimer.current)
      BOOT_SOUNDS.forEach((id) => audioManager.stop(id))
    }
  }, [])

  // Keyboard and pointer: arm audio first if needed, otherwise Esc/Enter/Space skip.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return
      const skipKey = event.key === 'Escape' || event.key === 'Enter' || event.key === ' '
      if (!armed && !skipKey) {
        audioManager.unlock()
        setArmed(true)
        return
      }
      if (skipKey) skip()
    }
    const onPointerDown = () => {
      if (!armed) {
        audioManager.unlock()
        setArmed(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('pointerdown', onPointerDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('pointerdown', onPointerDown)
    }
  }, [armed, skip])

  // The clock: advances time, fires audio cues and key taps, and publishes the time ~30 times a second.
  useEffect(() => {
    if (!armed || leaving) return
    const rng = createRng(77)
    let raf = 0
    let last = performance.now()
    let t = 0
    let prev = -1
    let typed = 0
    let lastPublished = -RENDER_INTERVAL_MS

    const frame = (now: number) => {
      const dt = Math.min(now - last, MAX_DT_MS)
      last = now
      t += dt

      for (const cue of cuesBetween(schedule.audio, prev, t)) runCue(cue)
      prev = t

      const count = countTypedChars(schedule, t)
      if (count > typed) {
        typed = count
        audioManager.play('ui.type', { rate: rng.range(0.9, 1.12) })
      }

      if (t - lastPublished >= RENDER_INTERVAL_MS) {
        lastPublished = t
        setElapsed(t)
      }

      if (t >= schedule.totalMs) {
        leave(0)
        return
      }
      raf = window.requestAnimationFrame(frame)
    }

    raf = window.requestAnimationFrame(frame)
    return () => window.cancelAnimationFrame(raf)
  }, [armed, leaving, schedule, leave])

  const view = useMemo(
    () => deriveBootView(schedule, elapsed, { reduceMotion, reduceFlashing }),
    [schedule, elapsed, reduceMotion, reduceFlashing],
  )

  const distort = !reduceMotion && quality !== 'low'
  const showLogo = view.phase === 'logo' || view.phase === 'outro'
  const glowColor = view.glow.tone === 'red' ? '138, 16, 24' : '95, 174, 110'

  return (
    <main data-phase={view.phase} className="relative h-full overflow-hidden bg-black font-term text-term">
      <p className="sr-only">
        Opening sequence. The legacy server last connected 2,841 days ago. Warning: unregistered player detected.
      </p>

      {!armed && (
        <p className="absolute inset-x-0 bottom-[18%] animate-pulse text-center text-xl tracking-[0.3em] text-term-dim uppercase">
          Press any key
        </p>
      )}

      <div
        aria-hidden="true"
        className={`boot-screen absolute inset-3 overflow-hidden bg-black ${view.shake ? 'boot-shake' : ''} ${view.frozen ? 'boot-frozen' : ''}`}
        style={{
          opacity: leaving ? 0 : view.stageOpacity,
          transition: leaving ? `opacity ${SKIP_FADE_MS}ms linear` : undefined,
        }}
      >
        <div
          className="boot-glow absolute inset-0"
          style={{
            opacity: view.glow.level,
            background: `radial-gradient(ellipse at 30% 40%, rgba(${glowColor}, 0.55), transparent 65%)`,
          }}
        />

        <div className="absolute inset-0" style={distort ? { filter: 'url(#boot-distort)' } : undefined}>
          {/* Terminal. */}
          <div className="absolute top-[12%] left-[7%] max-w-[86%] text-2xl leading-8 whitespace-pre-wrap md:text-3xl md:leading-10">
            {view.rows.map((text, row) => (
              <div key={row} className="boot-row text-glow-green min-h-8 md:min-h-10">
                {text}
                {view.cursor && view.cursor.row === row && (
                  <span
                    className={`ml-0.5 inline-block h-[0.9em] w-[0.55em] translate-y-[0.12em] ${view.cursor.on ? 'bg-term' : 'bg-transparent'}`}
                  />
                )}
              </div>
            ))}
            {view.warning && <div className="text-glow-red mt-8 text-blood-hot">{view.warning}</div>}
          </div>

          {/* Logo. */}
          {showLogo && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="relative text-center" style={{ opacity: view.logoOpacity }}>
                <h1
                  className="font-title text-5xl tracking-[0.4em] text-bone uppercase md:text-7xl"
                  style={{
                    transform: `scale(${1.05 - 0.05 * view.logoProgress})`,
                    filter: `blur(${((1 - view.logoProgress) * 5).toFixed(2)}px)`,
                    textShadow: '0 0 14px rgba(95,174,110,0.35), 0 0 46px rgba(95,174,110,0.18)',
                  }}
                >
                  {BOOT_CONTENT.logo}
                </h1>
                {view.logoSplit && (
                  <>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 -translate-x-[3px] font-title text-5xl tracking-[0.4em] text-blood uppercase opacity-60 mix-blend-screen md:text-7xl"
                    >
                      {BOOT_CONTENT.logo}
                    </span>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 translate-x-[3px] font-title text-5xl tracking-[0.4em] text-term uppercase opacity-60 mix-blend-screen md:text-7xl"
                    >
                      {BOOT_CONTENT.logo}
                    </span>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        <StaticNoise level={view.staticLevel} animated={view.staticAnimated} />
      </div>

      <button
        type="button"
        onClick={skip}
        className="boot-skip absolute right-6 bottom-5 z-10 text-lg tracking-widest text-term-dim uppercase hover:text-term-hot"
      >
        [ Esc ] Skip intro
      </button>

      <CrtDistortionFilter id="boot-distort" scale={3} />
    </main>
  )
}
