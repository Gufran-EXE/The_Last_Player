import { useEffect, useState } from 'react'
import { createRng } from '@/utils/rng'

/**
 * Flips true/false at uneven intervals of 240 to 420 ms while active: at most about two
 * light/dark cycles per second, inside the safety cap of three flashes per second.
 * Returns false whenever it is inactive.
 */
export function useIrregularToggle(active: boolean, seed = 7): boolean {
  const [on, setOn] = useState(false)

  useEffect(() => {
    if (!active) return
    const rng = createRng(seed)
    let id = 0
    const step = () => {
      setOn((v) => !v)
      id = window.setTimeout(step, rng.range(240, 420))
    }
    id = window.setTimeout(step, rng.range(240, 420))
    return () => {
      window.clearTimeout(id)
      setOn(false)
    }
  }, [active, seed])

  return active && on
}
