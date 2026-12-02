import { useEffect, useState } from 'react'
import { useIntruderStore } from '@/store/intruderStore'

/**
 * True for the few milliseconds after each glitch request in the intruder store.
 * Returns the glitch number too, so the filter can use it as a seed.
 */
export function useSliceGlitch(enabled: boolean): { active: boolean; seq: number } {
  const glitch = useIntruderStore((s) => s.glitch)
  const [ended, setEnded] = useState(0)

  useEffect(() => {
    if (!enabled || glitch.seq === 0) return
    const id = window.setTimeout(() => setEnded(glitch.seq), glitch.ms)
    return () => window.clearTimeout(id)
  }, [enabled, glitch])

  return { active: enabled && glitch.seq > 0 && glitch.seq !== ended, seq: glitch.seq }
}
