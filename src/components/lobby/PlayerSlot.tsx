import { forwardRef } from 'react'
import { useUiSounds } from '@/hooks/useUiSounds'
import type { Slot } from '@/game/systems/lobbyModel'
import { PlayerAvatar, type AvatarState } from './PlayerAvatar'

interface PlayerSlotProps {
  slot: Slot
  selected: boolean
  /** Roving tab index: only one slot in the grid is a tab stop. */
  tabIndex: number
  ping?: number
  onSelect: (index: number) => void
  onFocus?: (index: number) => void
}

function describe(slot: Slot): string {
  const number = `Slot ${slot.index + 1}`
  const o = slot.occupant
  if (!o) return `${number}, open`
  return `${number}, ${o.name}${o.isYou ? ', you' : ''}, ${o.ready ? 'ready' : 'not ready'}`
}

/** One player slot: number, avatar, name, ready status. Click or press Enter to inspect it. */
export const PlayerSlot = forwardRef<HTMLButtonElement, PlayerSlotProps>(function PlayerSlot(
  { slot, selected, tabIndex, ping, onSelect, onFocus },
  ref,
) {
  const sounds = useUiSounds()
  const o = slot.occupant
  const avatarState: AvatarState = !o ? 'empty' : o.isYou ? 'you' : 'player'
  const number = String(slot.index + 1).padStart(2, '0')

  return (
    <button
      ref={ref}
      type="button"
      data-slot-index={slot.index}
      tabIndex={tabIndex}
      aria-pressed={selected}
      aria-label={describe(slot)}
      onPointerEnter={sounds.onPointerEnter}
      onClickCapture={sounds.onClickCapture}
      onClick={() => onSelect(slot.index)}
      onFocus={() => onFocus?.(slot.index)}
      className={`slot-card group relative flex flex-col items-center gap-1 p-2 text-center ${selected ? 'slot-card-selected' : ''} ${o ? '' : 'slot-card-empty'}`}
    >
      <span className="flex w-full items-center justify-between text-base text-term-dim">
        <span>{number}</span>
        <span
          aria-hidden="true"
          className={`inline-block h-2 w-2 ${o ? (o.ready ? 'bg-term' : 'bg-amber') : 'bg-ash'} ${o && !o.ready ? 'led-pulse' : ''}`}
        />
      </span>

      <PlayerAvatar state={avatarState} seed={slot.index} className="h-14 w-14 sm:h-16 sm:w-16" />

      <span className={`w-full truncate text-lg leading-5 ${o ? 'text-bone' : 'text-grey'}`}>
        {o ? o.name : '<empty>'}
      </span>

      <span
        className={`text-base leading-4 tracking-widest ${
          !o ? 'text-grey' : o.ready ? 'text-term-hot' : 'text-amber'
        }`}
      >
        {!o ? 'OPEN' : o.ready ? 'READY' : 'NOT READY'}
      </span>

      <span aria-hidden="true" className="h-4 text-sm text-term-dim">
        {o && ping !== undefined ? `${ping}ms` : ''}
        {o?.isYou && <span className="ml-1 text-bone">YOU</span>}
      </span>
    </button>
  )
})
