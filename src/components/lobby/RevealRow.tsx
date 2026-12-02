import { useEffect, useMemo, useState } from 'react'
import { corruptText } from '@/utils/corrupt'
import { createRng } from '@/utils/rng'

interface RevealRowProps {
  label: string
  value: string
  strange?: boolean
  /** Show the value scrambled for a moment before it resolves. */
  scramble: boolean
}

const SCRAMBLE_MS = 280

/** One field of a profile. The value arrives corrupted and settles a moment later. */
export function RevealRow({ label, value, strange = false, scramble }: RevealRowProps) {
  const [scrambled, setScrambled] = useState(scramble)
  const noisy = useMemo(() => corruptText(value, createRng(value.length * 131 + label.length), 0.6), [label, value])

  useEffect(() => {
    if (!scramble) return
    const id = window.setTimeout(() => setScrambled(false), SCRAMBLE_MS)
    return () => window.clearTimeout(id)
  }, [scramble])

  return (
    <>
      <dt className="launcher-reveal text-term-dim">{label}</dt>
      <dd className={`launcher-reveal min-w-0 break-words ${strange ? 'text-blood-hot' : 'text-term'}`}>
        <span aria-hidden={scrambled || undefined}>{scrambled ? noisy : value}</span>
        {scrambled && <span className="sr-only">{value}</span>}
      </dd>
    </>
  )
}
