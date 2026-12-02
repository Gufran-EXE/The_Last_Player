import { useEffect } from 'react'
import { useSettingsStore } from '@/store/settingsStore'

/** Mirror display-related settings onto the document root so CSS can react to them. */
export function useApplySettings(): void {
  const reduceMotion = useSettingsStore((s) => s.reduceMotion)
  const reduceFlashing = useSettingsStore((s) => s.reduceFlashing)
  const uiScale = useSettingsStore((s) => s.uiScale)

  useEffect(() => {
    const root = document.documentElement
    root.dataset['reduceMotion'] = String(reduceMotion)
    root.dataset['reduceFlashing'] = String(reduceFlashing)
    root.style.setProperty('--ui-scale', String(uiScale))
  }, [reduceMotion, reduceFlashing, uiScale])
}
