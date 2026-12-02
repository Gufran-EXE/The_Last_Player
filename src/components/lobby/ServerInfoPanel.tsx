import type { ReactNode } from 'react'
import { LOBBY_SERVER } from '@/data/lobby'
import { connectionReadout, serverStatus, type StatusTone } from '@/game/systems/lobbyStatus'
import { connectionQuality } from '@/game/systems/lobbySim'
import { useIrregularToggle } from '@/hooks/useIrregularToggle'
import { useIntruderStore } from '@/store/intruderStore'
import { useLobbyStore } from '@/store/lobbyStore'
import { useSettingsStore } from '@/store/settingsStore'
import { LobbyPanel } from './LobbyPanel'
import { PingGraph } from './PingGraph'
import { SignalBars } from './SignalBars'

const TONE: Record<StatusTone, { led: string; textClass: string }> = {
  connecting: { led: 'bg-amber led-pulse', textClass: 'text-amber' },
  online: { led: 'bg-term led-slow', textClass: 'text-term' },
  starting: { led: 'bg-term-hot led-pulse', textClass: 'text-term-hot' },
  incoming: { led: 'bg-amber', textClass: 'text-amber' },
  overflow: { led: 'bg-blood-hot led-slow', textClass: 'text-blood-hot' },
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-term-dim">{label}</dt>
      <dd className="min-w-0 break-words text-term">{children}</dd>
    </>
  )
}

/** Left column: what the server is, how it is doing, and how the connection feels. */
export function ServerInfoPanel() {
  const phase = useLobbyStore((s) => s.phase)
  const ping = useLobbyStore((s) => s.ping)
  const loss = useLobbyStore((s) => s.loss)
  const history = useLobbyStore((s) => s.pingHistory)
  const countdown = useLobbyStore((s) => s.countdown)
  const stage = useIntruderStore((s) => s.stage)
  const reduceFlashing = useSettingsStore((s) => s.reduceFlashing)

  const status = serverStatus(phase, stage)
  // With reduced flashing the status holds steady on the warning instead of flickering.
  const flickerOn = useIrregularToggle(status.flickers && !reduceFlashing, 41)
  const showingNormal = status.flickers && !reduceFlashing && !flickerOn
  const tone = TONE[showingNormal ? 'online' : status.tone]
  const statusText = showingNormal ? 'ONLINE - IDLE' : status.text

  const readout = connectionReadout(stage, ping, loss)
  const quality = readout.jammed ? { label: 'UNSTABLE' as const, bars: 0 } : connectionQuality(history, loss)
  const connecting = phase === 'connecting'

  return (
    <LobbyPanel title="Server" seed={7} flicker aside={<TrafficLights active={!connecting} />}>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xl">
        <Row label="NAME">
          <span className="text-flicker">{LOBBY_SERVER.name}</span>
        </Row>
        <Row label="STATUS">
          <span className="inline-flex items-center gap-2">
            <span aria-hidden="true" className={`inline-block h-2.5 w-2.5 ${tone.led}`} />
            <span className={tone.textClass} data-testid="server-status">
              {statusText}
              {countdown !== null && ` ${countdown}`}
            </span>
          </span>
        </Row>
        <Row label="MAP">
          {LOBBY_SERVER.map}
          <span className="block text-term-dim">{LOBBY_SERVER.mapTitle}</span>
        </Row>
        <Row label="MODE">{LOBBY_SERVER.mode}</Row>
        <Row label="PING">
          {connecting ? '-- ms' : <span className={readout.jammed ? 'text-blood-hot' : ''}>{readout.ping}</span>}
        </Row>
        <Row label="QUALITY">
          {connecting ? (
            <span className="text-grey">MEASURING...</span>
          ) : (
            <span className="inline-flex items-center gap-2">
              <SignalBars bars={quality.bars} />
              <span className={quality.bars <= 2 ? 'text-blood-hot' : quality.bars === 3 ? 'text-amber' : 'text-term'}>
                {quality.label}
              </span>
            </span>
          )}
        </Row>
        <Row label="LOSS">
          {connecting ? '--' : <span className={readout.jammed ? 'text-blood-hot' : ''}>{readout.loss}</span>}
        </Row>
        <Row label="UPTIME">{LOBBY_SERVER.uptime}</Row>
      </dl>
      <div className="mt-3 text-term-dim">
        <PingGraph history={connecting ? [] : history} />
      </div>
    </LobbyPanel>
  )
}

/** TX/RX lights. They blink out of rhythm, the way a quiet modem would. */
function TrafficLights({ active }: { active: boolean }) {
  return (
    <span aria-hidden="true" className="inline-flex items-center gap-2 text-sm text-term-dim">
      <span>TX</span>
      <span className={`inline-block h-1.5 w-1.5 ${active ? 'bg-term blink-a' : 'bg-ash'}`} />
      <span>RX</span>
      <span className={`inline-block h-1.5 w-1.5 ${active ? 'bg-term blink-b' : 'bg-ash'}`} />
    </span>
  )
}
