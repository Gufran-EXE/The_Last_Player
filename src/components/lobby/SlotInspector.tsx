import type { ReactNode } from 'react'
import { THE_TWELVE } from '@/data/roster'
import type { Slot } from '@/game/systems/lobbyModel'
import { LobbyPanel } from './LobbyPanel'

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-term-dim">{label}</dt>
      <dd className="min-w-0 break-words text-term">{children}</dd>
    </>
  )
}

interface SlotInspectorProps {
  /** The inspected slot, or null if none is selected. */
  slot: Slot | null
  ping: number
}

/**
 * Details for one slot. For every slot, the server still remembers who sat there last.
 * Slot N belonged to the Nth of the Twelve (narrative.md).
 */
export function SlotInspector({ slot, ping }: SlotInspectorProps) {
  const previous = slot ? THE_TWELVE[slot.index] : undefined
  const o = slot?.occupant ?? null

  return (
    <LobbyPanel title="Inspect slot" aside={slot ? `SLOT ${String(slot.index + 1).padStart(2, '0')}` : undefined} seed={31}>
      {!slot ? (
        <p className="text-xl text-term-dim">Select a slot to inspect it.</p>
      ) : (
        <dl key={slot.index} className="launcher-reveal grid grid-cols-[auto_1fr] gap-x-5 gap-y-1 text-xl">
          <Field label="STATE">{o ? (o.isYou ? 'OCCUPIED (YOU)' : 'OCCUPIED') : 'OPEN'}</Field>
          <Field label="PLAYER">{o ? o.name : '--'}</Field>
          <Field label="READY">{o ? (o.ready ? 'YES' : 'NO') : '--'}</Field>
          <Field label="PING">{o ? `${ping} ms` : '--'}</Field>
          <Field label="MODEL">{o ? 'DEFAULT_WARDEN.MDL' : 'NOT LOADED'}</Field>
          {previous && (
            <>
              <Field label="PREVIOUS">{previous.handle}</Field>
              <Field label="LAST SEEN">{previous.lastSeen}</Field>
              <Field label="DROPPED">TIMEOUT (0x0D)</Field>
              <Field label="LAST CHAT">
                <span className="text-bone">&quot;{previous.tagline}&quot;</span>
              </Field>
            </>
          )}
        </dl>
      )}
    </LobbyPanel>
  )
}
