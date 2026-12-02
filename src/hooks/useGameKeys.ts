import { useEffect } from 'react'
import { audioManager } from '@/audio/AudioManager'
import { pauseGame, resumeGame, closeOverlay } from '@/components/game/overlayControls'
import { ZONES } from '@/data/zones'
import { leaveHide } from '@/game/core/hiding'
import { interact } from '@/game/interaction/interact'
import { isTyping } from '@/game/player/input'
import { player } from '@/game/player/playerState'
import { releasePointer } from '@/game/player/pointerLock'
import { useChatStore } from '@/store/chatStore'
import { useGameStore } from '@/store/gameStore'
import { usePlayStore } from '@/store/playStore'
import { useUiStore } from '@/store/uiStore'

/**
 * One-shot game keys (game-rules.md section 1). Esc always reaches the pause menu (safety.md).
 * Movement keys are read every frame from game/player/input.ts instead.
 */
export function useGameKeys(): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        if (useUiStore.getState().paused) resumeGame()
        else pauseGame()
        return
      }
      if (e.repeat || useUiStore.getState().paused || isTyping(e.target)) return
      const play = usePlayStore.getState()

      if (e.code === 'Tab' || e.code === 'KeyJ') {
        e.preventDefault()
        if (play.overlay?.type === 'journal') closeOverlay()
        else if (!play.overlay) {
          releasePointer()
          play.openOverlay({ type: 'journal' })
          audioManager.play('ui.window')
        }
        return
      }

      const choice = /^Digit([1-3])$/.exec(e.code)
      if (choice) {
        const chat = useChatStore.getState()
        if (chat.active?.showingChoices) {
          chat.pick(Number(choice[1]) - 1)
          return
        }
      }

      if (play.overlay) return
      switch (e.code) {
        case 'KeyE': {
          if (player.hiddenIn) {
            leaveHide()
            return
          }
          const zone = ZONES[useGameStore.getState().zone]
          const def = zone.interactables.find((i) => i.id === play.target)
          if (def) interact(def)
          return
        }
        case 'KeyF':
          if (player.battery <= 0) {
            play.notify('BATTERY DEAD.')
            return
          }
          player.flashlightOn = !player.flashlightOn
          audioManager.play('ui.hover', { volume: 1 })
          return
        case 'KeyC':
        case 'ControlLeft':
        case 'ControlRight':
          if (!player.hiddenIn) player.crouched = !player.crouched
          return
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
