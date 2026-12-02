import { CrtDistortionFilter } from '@/components/horror/CrtDistortionFilter'
import { SliceGlitchFilter } from '@/components/horror/SliceGlitchFilter'
import { StaticNoise } from '@/components/horror/StaticNoise'
import { LauncherBackdrop } from '@/components/launcher/LauncherBackdrop'
import { buildIntruderSlot, INTRUDER_INDEX, reportedPlayerCount, SLOT_COUNT } from '@/game/systems/lobbyModel'
import { isHushed } from '@/game/systems/lobbyStatus'
import { useArrivalEvent } from '@/hooks/useArrivalEvent'
import { useLobbySession } from '@/hooks/useLobbySession'
import { useSliceGlitch } from '@/hooks/useSliceGlitch'
import { useTear } from '@/hooks/useTear'
import { useIntruderStore } from '@/store/intruderStore'
import { useLobbyStore } from '@/store/lobbyStore'
import { useSettingsStore } from '@/store/settingsStore'
import { ChatPanel } from './ChatPanel'
import { IntruderInspector } from './IntruderInspector'
import { JoinBanner } from './JoinBanner'
import { KickDialog } from './KickDialog'
import { LobbyActions } from './LobbyActions'
import { LobbyHeader } from './LobbyHeader'
import { LobbyPanel } from './LobbyPanel'
import { ProfileCard } from './ProfileCard'
import { ServerInfoPanel } from './ServerInfoPanel'
import { ServerLog } from './ServerLog'
import { SlotGrid } from './SlotGrid'
import { SlotInspector } from './SlotInspector'

/**
 * The multiplayer lobby: an old, quiet server browser's game room. Twelve slots, server readout on
 * the left, logs and chat on the right, actions along the bottom. All of it is simulated locally.
 * After a while, a thirteenth player arrives (hooks/useArrivalEvent.ts).
 */
export function LobbyScreen() {
  const session = useLobbySession()
  const arrival = useArrivalEvent()

  const reduceMotion = useSettingsStore((s) => s.reduceMotion)
  const reduceFlashing = useSettingsStore((s) => s.reduceFlashing)
  const quality = useSettingsStore((s) => s.quality)
  const animated = !reduceMotion && !reduceFlashing
  const distort = !reduceMotion && quality !== 'low'
  const tearing = useTear(animated)
  const slice = useSliceGlitch(animated)

  const slots = useLobbyStore((s) => s.slots)
  const selected = useLobbyStore((s) => s.selected)
  const ping = useLobbyStore((s) => s.ping)
  const select = useLobbyStore((s) => s.select)

  const stage = useIntruderStore((s) => s.stage)
  const intruderState = useIntruderStore((s) => s.slot)
  const countOverride = useIntruderStore((s) => s.countOverride)

  const intruderSlot = buildIntruderSlot(intruderState)
  const allSlots = intruderSlot ? [...slots, intruderSlot] : slots
  const players = reportedPlayerCount(slots, intruderState === 'connected')
  const over = countOverride === null && players > SLOT_COUNT

  const frozen = stage === 'frozen'
  // Reduce flashing swaps the hard freeze for a slow dim (safety.md section 4).
  const stateClass = frozen ? (reduceFlashing ? 'lobby-dim' : 'boot-frozen lobby-frozen') : isHushed(stage) ? 'lobby-hush' : ''
  const filters = [distort && 'url(#lobby-distort)', slice.active && 'url(#lobby-slice)'].filter(Boolean).join(' ')

  return (
    <main data-arrival={stage} className={`relative h-full overflow-hidden text-term ${stateClass}`}>
      <LauncherBackdrop animated={animated && !frozen} />

      <div className={`lobby-stage relative z-10 flex h-full flex-col ${animated ? 'crt-wobble' : ''}`}>
        <div className="flex min-h-0 flex-1 flex-col" style={filters ? { filter: filters } : undefined}>
          <LobbyHeader players={players} countOverride={countOverride} tearing={tearing} />

          <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3 sm:px-6">
            <div className="mx-auto grid max-w-[90rem] gap-4 lg:h-full lg:grid-cols-[17rem_minmax(0,1fr)_22rem] lg:grid-rows-[minmax(0,1fr)]">
              {/* Server information. */}
              <div className="order-2 flex min-h-0 flex-col gap-4 lg:order-1 lg:overflow-y-auto">
                <ServerInfoPanel />
                <ProfileCard onChange={session.changeHandle} />
              </div>

              {/* Slots. */}
              <div className="order-1 flex min-h-0 flex-col gap-4 lg:order-2 lg:overflow-y-auto">
                <LobbyPanel
                  title="Players"
                  aside={
                    <span className={over ? 'text-blood-hot' : countOverride ? 'text-amber' : ''}>
                      {countOverride ?? players}/{SLOT_COUNT}
                    </span>
                  }
                  seed={3}
                  flicker
                >
                  <SlotGrid slots={allSlots} selected={selected} ping={ping} onSelect={select} />
                  <KickDialog />
                </LobbyPanel>
                {selected === INTRUDER_INDEX && intruderSlot ? (
                  <IntruderInspector onKick={arrival.kick} />
                ) : (
                  <SlotInspector slot={selected === null ? null : (slots[selected] ?? null)} ping={ping} />
                )}
              </div>

              {/* Log and chat. */}
              <div className="order-3 flex min-h-0 flex-col gap-4">
                <ServerLog />
                <ChatPanel onSend={session.sendChat} />
              </div>
            </div>
          </div>
        </div>

        <LobbyActions onReady={session.toggleReady} onStart={session.startMatch} onLeave={session.leave} />
      </div>

      {/* A held frame of static while everything is stuck. */}
      {frozen && !reduceFlashing && (
        <div className="pointer-events-none absolute inset-0 z-20">
          <StaticNoise level={0.1} animated={false} />
        </div>
      )}

      <JoinBanner />
      <CrtDistortionFilter id="lobby-distort" scale={2} seed={5} />
      <SliceGlitchFilter id="lobby-slice" seed={slice.seq} />
    </main>
  )
}
