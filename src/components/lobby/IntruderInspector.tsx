import { useEffect, useState } from 'react'
import { Button } from '@/components/ui'
import { PLAYER13_HOST_ROW, PLAYER13_PROFILE } from '@/data/player13'
import { useIntruderStore } from '@/store/intruderStore'
import { useSettingsStore } from '@/store/settingsStore'
import { LobbyPanel } from './LobbyPanel'
import { PlayerAvatar } from './PlayerAvatar'
import { RevealRow } from './RevealRow'

interface IntruderInspectorProps {
  onKick: () => void
}

/**
 * PLAYER_13's profile. The first time it is opened, the fields come in one at a time and the
 * impossible ones arrive last. After that it opens at once. The kick button appears when done.
 */
export function IntruderInspector({ onKick }: IntruderInspectorProps) {
  const connected = useIntruderStore((s) => s.slot === 'connected')
  const present = useIntruderStore((s) => s.stage === 'present')
  const seen = useIntruderStore((s) => s.profileSeen)
  const hostRevealed = useIntruderStore((s) => s.hostRevealed)
  const kick = useIntruderStore((s) => s.kick)
  const scramble = useSettingsStore((s) => !s.reduceMotion && !s.reduceFlashing)

  // Decided once, when the profile is opened: replay the reveal, or show everything.
  const [instant] = useState(seen)
  const [shown, setShown] = useState(instant ? PLAYER13_PROFILE.length : 0)

  // Every row gets its own timer up front, so the pacing never depends on render timing.
  useEffect(() => {
    if (!connected || instant) return
    let at = 0
    const ids = PLAYER13_PROFILE.map((row, i) => {
      at += row.delayMs
      return window.setTimeout(() => setShown((n) => Math.max(n, i + 1)), at)
    })
    return () => ids.forEach((id) => window.clearTimeout(id))
  }, [connected, instant])

  const complete = shown >= PLAYER13_PROFILE.length
  useEffect(() => {
    if (complete) useIntruderStore.getState().markProfileSeen()
  }, [complete])

  const kicking = kick !== 'idle' && kick !== 'done'

  return (
    <LobbyPanel title="Inspect slot" aside={<span className="text-blood-hot">SLOT 13</span>} seed={1313}>
      {!connected ? (
        <p className="text-xl text-blood-hot">INCOMING CONNECTION...</p>
      ) : (
        <div className="flex flex-col gap-4 sm:flex-row">
          <PlayerAvatar state="intruder" className="h-24 w-24 shrink-0 self-center sm:self-start" />
          <div className="min-w-0 flex-1">
            <dl aria-label="PLAYER_13 profile" className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-1 text-xl">
              {PLAYER13_PROFILE.slice(0, shown).map((row) => (
                <RevealRow key={row.label} {...row} scramble={scramble && !instant} />
              ))}
              {complete && hostRevealed && <RevealRow {...PLAYER13_HOST_ROW} scramble={scramble} />}
            </dl>
            {!complete && (
              <p aria-hidden="true" className="mt-2 text-lg text-term-dim">
                RETRIEVING PROFILE<span className="led-pulse">...</span>
              </p>
            )}
            {complete && (
              <div className="mt-4">
                <Button aria-disabled={!present || kicking} onClick={onKick}>
                  Kick player
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </LobbyPanel>
  )
}
