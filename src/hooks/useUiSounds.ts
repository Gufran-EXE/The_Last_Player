import { audioManager } from '@/audio/AudioManager'
import type { SoundId } from '@/audio/sounds'

/** Stable handlers for hover and click sounds on UI controls. */
export function useUiSounds(click: SoundId = 'ui.click', hover: SoundId = 'ui.hover') {
  return {
    onPointerEnter: () => {
      audioManager.play(hover)
    },
    onClickCapture: () => {
      audioManager.play(click)
    },
  }
}
