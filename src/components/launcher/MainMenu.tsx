import { useEffect, useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { sceneManager } from '@/app/SceneManager'
import { audioManager } from '@/audio/AudioManager'
import { CrtDistortionFilter } from '@/components/horror/CrtDistortionFilter'
import { Button, FictionFooter, Modal } from '@/components/ui'
import { SettingsPanel } from '@/features/settings/SettingsPanel'
import { getSaveSummary } from '@/game/systems/saveSummary'
import { useGameEvent } from '@/hooks/useGameEvent'
import { CLIENT_VERSION, COPYRIGHT, SERVER_NAME, STUDIO_NAME } from '@/narrative'
import { useGameStore } from '@/store/gameStore'
import { startNewRun } from '@/store/progress'
import { useSettingsStore } from '@/store/settingsStore'
import { CreditsPanel } from './CreditsPanel'
import { ExitScreen } from './ExitScreen'
import { LauncherBackdrop } from './LauncherBackdrop'
import { LauncherLogo } from './LauncherLogo'
import { LauncherMenu, MenuItem } from './LauncherMenu'
import { ServerPanel } from './ServerPanel'

type Panel = 'settings' | 'credits' | 'exit' | 'newGame' | null

/**
 * The launcher: a forgotten early-2000s multiplayer client. Logo, menu list, server readout,
 * status bar. Settings, credits and confirmations open as in-game windows.
 */
export function MainMenu() {
  const reduceMotion = useSettingsStore((s) => s.reduceMotion)
  const reduceFlashing = useSettingsStore((s) => s.reduceFlashing)
  const quality = useSettingsStore((s) => s.quality)
  const game = useGameStore(
    useShallow((s) => ({ act: s.act, zone: s.zone, handle: s.handle, playMs: s.stats.playMs })),
  )
  const save = getSaveSummary(game)

  const [panel, setPanel] = useState<Panel>(null)
  const [exited, setExited] = useState(false)
  const [hint, setHint] = useState('')
  const rootRef = useRef<HTMLElement>(null)
  // The menu item that opened the current window, so focus can return to it.
  const [opener, setOpener] = useState<HTMLElement | null>(null)

  const open = (next: Exclude<Panel, null>, from: HTMLElement) => {
    setOpener(from)
    setPanel(next)
  }

  const animated = !reduceMotion && !reduceFlashing
  const distort = !reduceMotion && quality !== 'low'

  // Quiet room tone under the menu (follows the music volume setting). If audio is still locked,
  // it starts the moment the player's first click unlocks it.
  const [audioReady, setAudioReady] = useState(() => audioManager.isUnlocked)
  useGameEvent('audio:unlocked', () => setAudioReady(true))
  useEffect(() => {
    if (exited || !audioReady) return
    audioManager.play('amb.hum', { volume: 0.55, fadeInMs: 1500 })
    return () => audioManager.stop('amb.hum', 300)
  }, [exited, audioReady])

  // Put keyboard focus on the main action when the launcher appears or after reconnecting.
  useEffect(() => {
    if (!exited) rootRef.current?.querySelector<HTMLElement>('[data-primary]')?.focus()
  }, [exited])

  const closePanel = () => setPanel(null)

  const beginNewRun = () => {
    startNewRun()
    sceneManager.go('lobby')
  }

  return (
    <main ref={rootRef} className="relative h-full overflow-x-hidden overflow-y-auto text-term">
      <LauncherBackdrop animated={animated} />

      <div className={`relative z-10 flex min-h-full flex-col ${animated ? 'crt-wobble' : ''}`}>
        <div
          className="flex flex-1 flex-col"
          style={distort ? { filter: 'url(#launcher-distort)' } : undefined}
        >
          <div className="mx-auto grid w-full max-w-6xl flex-1 content-center gap-10 px-5 py-8 sm:px-10 lg:grid-cols-[minmax(0,1fr)_26rem] lg:items-center lg:gap-14">
            <section className="space-y-8">
              <LauncherLogo />

              <LauncherMenu>
                {save.valid && (
                  <MenuItem
                    primary
                    label="Continue game"
                    detail={`${save.handle} · ${save.progressLabel}`}
                    hint={`Resume as ${save.handle}.`}
                    onHint={setHint}
                    onSelect={() => sceneManager.go('game')}
                  />
                )}
                <MenuItem
                  primary={!save.valid}
                  label="Start game"
                  hint={`Connect to ${SERVER_NAME}.`}
                  onHint={setHint}
                  onSelect={(el) => (save.valid ? open('newGame', el) : beginNewRun())}
                />
                <MenuItem
                  label="Settings"
                  hint="Audio, controls and video options."
                  onHint={setHint}
                  onSelect={(el) => open('settings', el)}
                />
                <MenuItem
                  label="Credits"
                  hint="The people behind DUSTLINE."
                  onHint={setHint}
                  onSelect={(el) => open('credits', el)}
                />
                <MenuItem
                  danger
                  label="Exit simulation"
                  hint="End this session."
                  onHint={setHint}
                  onSelect={(el) => open('exit', el)}
                />
              </LauncherMenu>

              <p aria-live="polite" className="min-h-7 text-xl text-term-dim">
                {hint && `> ${hint}`}
              </p>
            </section>

            <ServerPanel save={save} />
          </div>
        </div>

        <footer className="relative z-10 border-t border-ash bg-void/85 px-5 py-2 text-base text-grey sm:px-10">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1">
            <span>
              {CLIENT_VERSION} · {STUDIO_NAME}
            </span>
            <span className="inline-flex items-center gap-2 text-blood-hot">
              <span aria-hidden="true" className="status-dead inline-block h-2 w-2 bg-blood-hot" />
              CONNECTION: NO SIGNAL
            </span>
          </div>
          <p className="mx-auto max-w-6xl">{COPYRIGHT}</p>
          <FictionFooter className="mx-auto max-w-6xl text-left! text-term-dim/70" />
        </footer>
      </div>

      <CrtDistortionFilter id="launcher-distort" scale={2} seed={9} />

      {panel === 'settings' && (
        <Modal title="Settings" onClose={closePanel} returnFocusTo={opener} className="max-w-2xl">
          <SettingsPanel onClose={closePanel} />
        </Modal>
      )}

      {panel === 'credits' && (
        <Modal title="Credits" onClose={closePanel} returnFocusTo={opener} className="max-w-lg">
          <CreditsPanel onClose={closePanel} />
        </Modal>
      )}

      {panel === 'newGame' && (
        <Modal
          title="Start a new game?"
          onClose={closePanel}
          returnFocusTo={opener}
          role="alertdialog"
          tone="danger"
          className="max-w-md"
        >
          <p className="text-xl text-bone">
            Your saved game ({save.handle} · {save.progressLabel}) will be replaced.
          </p>
          <div className="mt-6 flex justify-end gap-3">
            <Button
              onClick={() => {
                closePanel()
                beginNewRun()
              }}
            >
              Replace save
            </Button>
            <Button data-autofocus onClick={closePanel}>
              Cancel
            </Button>
          </div>
        </Modal>
      )}

      {panel === 'exit' && (
        <Modal
          title="Exit simulation?"
          onClose={closePanel}
          returnFocusTo={opener}
          role="alertdialog"
          className="max-w-md"
        >
          <p className="text-xl text-bone">Your progress is saved automatically.</p>
          <div className="mt-6 flex justify-end gap-3">
            <Button
              onClick={() => {
                closePanel()
                setExited(true)
              }}
            >
              Exit
            </Button>
            <Button data-autofocus onClick={closePanel}>
              Stay
            </Button>
          </div>
        </Modal>
      )}

      {exited && <ExitScreen onReconnect={() => setExited(false)} />}
    </main>
  )
}
