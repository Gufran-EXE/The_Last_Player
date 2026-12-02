import { forwardRef, useMemo } from 'react'
import type { Slot } from '@/game/systems/lobbyModel'
import { useTear } from '@/hooks/useTear'
import { useUiSounds } from '@/hooks/useUiSounds'
import { useIntruderStore } from '@/store/intruderStore'
import { useSettingsStore } from '@/store/settingsStore'
import { corruptText } from '@/utils/corrupt'
import { createRng } from '@/utils/rng'
import { PlayerAvatar } from './PlayerAvatar'

interface IntruderSlotProps {
  slot: Slot
  selected: boolean
  tabIndex: number
  onSelect: (index: number) => void
  onFocus?: (index: number) => void
}

/**
 * Slot 13. While it connects it is an empty frame in crimson. Once connected: a black figure,
 * a name that corrupts now and then, ping 0, and a status that never says "ready".
 */
export const IntruderSlot = forwardRef<HTMLButtonElement, IntruderSlotProps>(function IntruderSlot(
  { slot, selected, tabIndex, onSelect, onFocus },
  ref,
) {
  const sounds = useUiSounds()
  const hostRevealed = useIntruderStore((s) => s.hostRevealed)
  const animated = useSettingsStore((s) => !s.reduceMotion && !s.reduceFlashing)
  // One short corruption of the name every 18 to 40 seconds (design.md: glitches are events).
  const tearing = useTear(animated && slot.occupant !== null, 1313)
  const connected = slot.occupant !== null

  const name = useMemo(
    () => (tearing ? corruptText('PLAYER_13', createRng(Date.now() % 997), 0.45) : 'PLAYER_13'),
    [tearing],
  )

  return (
    <button
      ref={ref}
      type="button"
      data-slot-index={slot.index}
      tabIndex={tabIndex}
      aria-pressed={selected}
      aria-label={connected ? `Slot 13, PLAYER_13, ${hostRevealed ? 'host, ' : ''}connected` : 'Slot 13, incoming connection'}
      onPointerEnter={sounds.onPointerEnter}
      onClickCapture={sounds.onClickCapture}
      onClick={() => onSelect(slot.index)}
      onFocus={() => onFocus?.(slot.index)}
      className={`slot-card slot-card-13 group relative flex flex-col items-center gap-1 p-2 text-center ${
        selected ? 'slot-card-selected' : ''
      } ${connected ? '' : 'slot-card-empty slot-card-incoming'}`}
    >
      <span className="flex w-full items-center justify-between text-base text-blood-hot">
        <span>13</span>
        <span aria-hidden="true" className={`inline-block h-2 w-2 bg-blood-hot ${connected ? 'led-slow' : 'led-pulse'}`} />
      </span>

      <PlayerAvatar state={connected ? 'intruder' : 'incoming'} className="h-14 w-14 sm:h-16 sm:w-16" />

      <span aria-hidden="true" className="text-glow-red w-full truncate text-lg leading-5 text-blood-hot">
        {connected ? name : '<incoming>'}
      </span>

      <span className="text-base leading-4 tracking-widest text-blood-hot">{connected ? 'CONNECTED' : 'CONNECTING'}</span>

      <span aria-hidden="true" className="h-4 text-sm text-blood">
        {connected ? '0ms' : ''}
        {connected && hostRevealed && <span className="ml-1 text-bone">HOST</span>}
      </span>
    </button>
  )
})
