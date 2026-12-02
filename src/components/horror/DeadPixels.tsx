import { useMemo } from 'react'
import { createRng } from '@/utils/rng'

interface DeadPixelsProps {
  /** Same seed, same pixels: the damage stays where it is every time. */
  seed: number
  count?: number
}

/** A few permanently dead pixels on a panel. A small, fixed imperfection (design.md section 8). */
export function DeadPixels({ seed, count = 3 }: DeadPixelsProps) {
  const pixels = useMemo(() => {
    const rng = createRng(seed)
    return Array.from({ length: count }, () => ({
      left: `${rng.range(3, 96).toFixed(1)}%`,
      top: `${rng.range(12, 94).toFixed(1)}%`,
      dark: rng.chance(0.5),
    }))
  }, [seed, count])

  return (
    <>
      {pixels.map((pixel, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={`pointer-events-none absolute h-[2px] w-[2px] ${pixel.dark ? 'bg-void' : 'bg-blood-hot opacity-70'}`}
          style={{ left: pixel.left, top: pixel.top }}
        />
      ))}
    </>
  )
}
