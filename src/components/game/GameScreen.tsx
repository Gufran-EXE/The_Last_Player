import { lazy, Suspense, useEffect, useLayoutEffect } from 'react'
import { ErrorBoundary } from '@/app/ErrorBoundary'
import { sceneManager } from '@/app/SceneManager'
import { audioManager } from '@/audio/AudioManager'
import { Button, Window } from '@/components/ui'
import { ZONES } from '@/data/zones'
import { installDebugApi } from '@/features/diagnostics/debugApi'
import { applyEffects } from '@/game/core/applyEffects'
import { respawnPlayer } from '@/game/core/checkpoint'
import { resetEntity } from '@/game/entity/entityRuntime'
import { attachInput } from '@/game/player/input'
import { resetPlayerVitals } from '@/game/player/playerState'
import { consumeExpectedRelease, isLocked, lockPointer, releasePointer } from '@/game/player/pointerLock'
import { useChatRunner } from '@/hooks/useChatRunner'
import { useGameKeys } from '@/hooks/useGameKeys'
import { useChatStore } from '@/store/chatStore'
import { useGameStore } from '@/store/gameStore'
import { usePlayStore } from '@/store/playStore'
import { useUiStore } from '@/store/uiStore'
import { isWebGLAvailable } from '@/utils/webgl'
import { GameChat } from './GameChat'
import { ActCard, CaughtOverlay, ClickToPlay, GameOverlays } from './GameOverlays'
import { Hud } from './Hud'
import { PauseMenu } from './PauseMenu'

const GameCanvas = lazy(() => import('@/game/GameCanvas'))

function LoadingMap() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 text-xl text-term text-glow">
      <p>Verifying map...</p>
      <p className="text-term-dim">Syncing players 12/12... 13/12</p>
    </div>
  )
}

function WebGLUnavailable() {
  return (
    <div className="flex h-full items-center justify-center p-6">
      <Window title="DUSTLINE CLIENT: renderer" tone="danger" role="alertdialog" className="max-w-md">
        <p>This game needs a browser with WebGL enabled.</p>
        <div className="mt-6 flex justify-end">
          <Button autoFocus onClick={() => sceneManager.go('menu')}>
            Return to title
          </Button>
        </div>
      </Window>
    </div>
  )
}

/** In-game screen: lazy 3D canvas plus the DOM HUD, chat, windows and pause menu. */
export function GameScreen() {
  if (!isWebGLAvailable()) return <WebGLUnavailable />
  return <GameSession />
}

function GameSession() {
  const zone = useGameStore((s) => s.zone)
  const paused = useUiStore((s) => s.paused)
  const overlay = usePlayStore((s) => s.overlay)

  useGameKeys()
  useChatRunner(paused)

  // Fresh UI state for the session. A layout effect declared first, so it runs before the zone
  // effect below queues the zone's opening chat (a plain effect here wiped that queue).
  useLayoutEffect(() => {
    usePlayStore.getState().reset()
    useChatStore.getState().reset()
    resetPlayerVitals()
  }, [])

  // Session setup and teardown.
  useEffect(() => {
    const detach = attachInput()

    const onLockChange = () => {
      const locked = isLocked()
      usePlayStore.getState().setPointerLocked(locked)
      // The browser released the mouse because the player pressed Esc: that means pause.
      if (!locked && !consumeExpectedRelease() && !usePlayStore.getState().overlay && !useUiStore.getState().paused) {
        useUiStore.getState().pause()
      }
    }
    document.addEventListener('pointerlockchange', onLockChange)

    // Play time, in game time only (it stops while paused).
    const clock = window.setInterval(() => {
      if (!useUiStore.getState().paused) useGameStore.getState().addPlayTime(1000)
    }, 1000)
    const removeDebug = installDebugApi()

    return () => {
      removeDebug()
      detach()
      document.removeEventListener('pointerlockchange', onLockChange)
      window.clearInterval(clock)
      releasePointer()
      audioManager.stop('ent.near', 300)
      audioManager.stop('amb.static', 300)
    }
  }, [])

  // Arriving in a zone: place the player, reset PLAYER_13, show the act card, start the story beat.
  useLayoutEffect(() => {
    respawnPlayer()
    resetEntity()
    usePlayStore.getState().showActCard(zone)
    usePlayStore.getState().setEntityState('Dormant')
    applyEffects(ZONES[zone].onEnter)
  }, [zone])

  // Music. Keyed on the track, not the zone: every act uses the same loop, so it keeps playing
  // through act changes instead of restarting. It starts with the match and stops when you leave.
  const music = ZONES[zone].ambience
  useEffect(() => {
    audioManager.play(music, { fadeInMs: 3000 })
    return () => audioManager.stop(music, 1200)
  }, [music])

  // Windows free the mouse.
  useEffect(() => {
    if (overlay) releasePointer()
  }, [overlay])

  return (
    <main
      className="relative h-full overflow-hidden bg-void"
      onClick={() => {
        if (!useUiStore.getState().paused && !usePlayStore.getState().overlay) lockPointer()
      }}
    >
      <ErrorBoundary label="the 3D view">
        <Suspense fallback={<LoadingMap />}>
          <GameCanvas zone={zone} paused={paused} />
        </Suspense>
      </ErrorBoundary>
      <Hud />
      <GameChat />
      <ClickToPlay />
      <GameOverlays />
      <ActCard />
      <CaughtOverlay />
      {paused && <PauseMenu />}
    </main>
  )
}
