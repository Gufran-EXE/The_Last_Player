import { useEffect, useState } from 'react'
import { Window } from '@/components/ui'
import { useIntruderStore } from '@/store/intruderStore'
import { useSettingsStore } from '@/store/settingsStore'

const CHAR_MS = 38

/**
 * The announcement window. Types itself out (instantly with reduced motion), sits over the lobby
 * without blocking it, and closes on its own or with [X].
 */
export function JoinBanner() {
  const text = useIntruderStore((s) => s.banner)
  const reduceMotion = useSettingsStore((s) => s.reduceMotion)
  const [typed, setTyped] = useState(0)

  useEffect(() => {
    if (!text || reduceMotion) return
    let n = 0
    const id = window.setInterval(() => {
      n += 1
      setTyped(n)
      if (n >= text.length) window.clearInterval(id)
    }, CHAR_MS)
    return () => {
      window.clearInterval(id)
      setTyped(0)
    }
  }, [text, reduceMotion])

  if (!text) return null
  const shown = reduceMotion ? text : text.slice(0, typed)

  return (
    <div className="pointer-events-none absolute inset-x-0 top-[18%] z-30 flex justify-center px-4">
      <div className="join-banner pointer-events-auto w-full max-w-xl">
        <Window title="SERVER 04" tone="danger" role="alertdialog" onClose={() => useIntruderStore.getState().setBanner(null)}>
          <p className="sr-only" role="alert">
            {text}
          </p>
          <p aria-hidden="true" className="text-glow-red min-h-9 text-2xl tracking-[0.2em] text-blood-hot uppercase sm:text-3xl">
            {shown}
            {shown.length < text.length && <span className="ml-1 inline-block h-[0.8em] w-[0.5em] bg-blood-hot" />}
          </p>
        </Window>
      </div>
    </div>
  )
}
