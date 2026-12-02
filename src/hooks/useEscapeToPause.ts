import { useEffect } from 'react'
import { useUiStore } from '@/store/uiStore'

/** Esc toggles the pause menu. Esc must always work during play (safety.md). */
export function useEscapeToPause(enabled = true): void {
  useEffect(() => {
    if (!enabled) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') useUiStore.getState().togglePause()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [enabled])
}
