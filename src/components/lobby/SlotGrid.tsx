import { useRef, useState, type KeyboardEvent } from 'react'
import { INTRUDER_INDEX, type Slot } from '@/game/systems/lobbyModel'
import { IntruderSlot } from './IntruderSlot'
import { PlayerSlot } from './PlayerSlot'

interface SlotGridProps {
  slots: readonly Slot[]
  selected: number | null
  ping: number
  onSelect: (index: number) => void
}

/** The twelve slots. One tab stop; arrow keys, Home and End move between slots. */
export function SlotGrid({ slots, selected, ping, onSelect }: SlotGridProps) {
  const gridRef = useRef<HTMLDivElement>(null)
  const [focusIndex, setFocusIndex] = useState(0)

  /** Number of columns right now. Browsers resolve this to one length per column; fall back to 4. */
  const columns = () => {
    const template = gridRef.current ? getComputedStyle(gridRef.current).gridTemplateColumns : ''
    const count = template && template !== 'none' ? template.trim().split(/\s+/).length : 0
    return count > 1 ? count : 4
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = slots.length - 1
    let next: number
    switch (event.key) {
      case 'ArrowRight':
        next = Math.min(last, focusIndex + 1)
        break
      case 'ArrowLeft':
        next = Math.max(0, focusIndex - 1)
        break
      case 'ArrowDown':
        next = Math.min(last, focusIndex + columns())
        break
      case 'ArrowUp':
        next = Math.max(0, focusIndex - columns())
        break
      case 'Home':
        next = 0
        break
      case 'End':
        next = last
        break
      default:
        return
    }
    event.preventDefault()
    setFocusIndex(next)
    gridRef.current?.querySelector<HTMLElement>(`[data-slot-index="${next}"]`)?.focus()
  }

  return (
    <div
      ref={gridRef}
      role="group"
      aria-label="Player slots"
      onKeyDown={onKeyDown}
      className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4"
    >
      {slots.map((slot) =>
        slot.index === INTRUDER_INDEX ? (
          <IntruderSlot
            key={slot.index}
            slot={slot}
            selected={selected === slot.index}
            tabIndex={slot.index === focusIndex ? 0 : -1}
            onSelect={onSelect}
            onFocus={setFocusIndex}
          />
        ) : (
          <PlayerSlot
            key={slot.index}
            slot={slot}
            selected={selected === slot.index}
            tabIndex={slot.index === focusIndex ? 0 : -1}
            {...(slot.occupant && { ping })}
            onSelect={onSelect}
            onFocus={setFocusIndex}
          />
        ),
      )}
    </div>
  )
}
