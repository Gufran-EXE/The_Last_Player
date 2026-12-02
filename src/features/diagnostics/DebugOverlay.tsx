import { useEffect, useState } from 'react'
import { useGameStore } from '@/store/gameStore'
import { useSanityStore } from '@/store/sanityStore'
import { useSceneStore } from '@/store/sceneStore'
import { getErrorLog, subscribeToErrors, type ReportedError } from '@/utils/errors'
import { isPersistent } from '@/utils/storage'
import { audioManager } from '@/audio/AudioManager'

/** Dev-only overlay toggled with the backtick key. Never rendered in production builds. */
export function DebugOverlay() {
  const [open, setOpen] = useState(false)
  const [errors, setErrors] = useState<readonly ReportedError[]>(() => [...getErrorLog()])
  const scene = useSceneStore((s) => s.current)
  const act = useGameStore((s) => s.act)
  const sanity = useSanityStore((s) => s.value)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === '`') setOpen((v) => !v)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => subscribeToErrors(() => setErrors([...getErrorLog()])), [])

  if (!open) return null
  return (
    <aside
      aria-label="Debug overlay"
      className="fixed top-2 left-2 z-[60] max-w-sm bg-void/90 p-2 text-sm text-term-hot"
    >
      <div>scene: {scene}</div>
      <div>act: {act}</div>
      <div>sanity: {sanity}</div>
      <div>audio unlocked: {String(audioManager.isUnlocked)}</div>
      <div>save persistent: {String(isPersistent())}</div>
      <div>errors: {errors.length}</div>
      {errors.slice(-3).map((e) => (
        <div key={e.id} className="text-blood-hot">
          {e.source}: {e.message}
        </div>
      ))}
    </aside>
  )
}
