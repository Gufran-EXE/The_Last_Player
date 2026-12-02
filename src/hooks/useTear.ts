import { useEffect, useState } from 'react'
import { createRng } from '@/utils/rng'

/**
 * True for a split second every so often (roughly every 18 to 40 seconds): a small, deliberate
 * imperfection, like a tracking error. Always false when disabled (reduced motion or flashing).
 */
export function useTear(enabled: boolean, seed = 1304): boolean {
  const [tearing, setTearing] = useState(false)

  useEffect(() => {
    if (!enabled) return
    const rng = createRng(seed)
    let start = 0
    let stop = 0
    const schedule = () => {
      start = window.setTimeout(() => {
        setTearing(true)
        stop = window.setTimeout(() => {
          setTearing(false)
          schedule()
        }, 140)
      }, rng.range(18000, 40000))
    }
    schedule()
    return () => {
      window.clearTimeout(start)
      window.clearTimeout(stop)
      setTearing(false)
    }
  }, [enabled, seed])

  return enabled && tearing
}
