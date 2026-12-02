import { Button } from '@/components/ui'
import { isArrivalRunning } from '@/game/systems/arrivalSchedule'
import { checkStartMatch, findYou } from '@/game/systems/lobbyModel'
import { useIntruderStore } from '@/store/intruderStore'
import { useLobbyStore } from '@/store/lobbyStore'
import { isValidHandle } from '@/utils/handle'

interface LobbyActionsProps {
  onReady: () => void
  onStart: () => void
  onLeave: () => void
}

/** Bottom bar. Start looks disabled until it can work, but still answers when pressed. */
export function LobbyActions({ onReady, onStart, onLeave }: LobbyActionsProps) {
  const phase = useLobbyStore((s) => s.phase)
  const ready = useLobbyStore((s) => s.slots[findYou(s.slots)]?.occupant?.ready === true)
  const countdown = useLobbyStore((s) => s.countdown)
  const handleValid = useLobbyStore((s) => isValidHandle(s.draftHandle))
  const joining = useIntruderStore((s) => isArrivalRunning(s.stage))

  const connecting = phase === 'connecting'
  const check = checkStartMatch({
    connected: !connecting,
    ready,
    handleValid,
    countingDown: countdown !== null,
    joining,
  })

  return (
    <footer className="border-t border-term-dim/50 bg-void/90 px-3 py-2 sm:px-6">
      <div className="mx-auto flex max-w-[90rem] flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            aria-pressed={ready}
            aria-disabled={connecting}
            onClick={onReady}
            className={ready ? 'bg-term! text-void! hover:text-void!' : ''}
          >
            Ready
          </Button>
          <Button aria-disabled={!check.ok} aria-describedby="start-hint" onClick={onStart}>
            Start match
          </Button>
        </div>

        <p id="start-hint" className="order-last min-w-0 flex-1 basis-full text-base text-grey sm:order-none sm:basis-auto">
          {countdown !== null
            ? `Match starts in ${countdown}...`
            : check.ok
              ? 'All players ready.'
              : check.reason}
        </p>

        <Button onClick={onLeave}>Leave server</Button>
      </div>
    </footer>
  )
}
