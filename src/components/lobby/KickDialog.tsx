import { Button, Window } from '@/components/ui'
import { KICK_LINES } from '@/game/systems/arrivalSchedule'
import { useIntruderStore, type KickStage } from '@/store/intruderStore'

const ORDER: readonly KickStage[] = ['removing', 'error', 'host', 'done']

function reached(current: KickStage, target: KickStage): boolean {
  return ORDER.indexOf(current) >= ORDER.indexOf(target)
}

/**
 * The kick attempt, shown in a client window over the slot grid. Three lines, one after another.
 * It does not block the rest of the lobby, and it never removes anyone.
 */
export function KickDialog() {
  const stage = useIntruderStore((s) => s.kick)
  const done = stage === 'done'

  if (stage === 'idle') return null
  const close = () => useIntruderStore.getState().setKick('idle')

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-3">
      <div
        className="pointer-events-auto w-full max-w-md"
        onKeyDown={(event) => {
          if (event.key === 'Escape' && done) close()
        }}
      >
        <Window title="SERVER 04: ADMIN" tone={reached(stage, 'error') ? 'danger' : 'normal'} role="alertdialog">
          <ol aria-live="assertive" className="space-y-2 text-xl">
            <li className="text-term">
              {KICK_LINES.removing}
              <span aria-hidden="true" className="mt-1 block h-2 w-full border border-term-dim bg-void">
                <span
                  className={`block h-full bg-term ${reached(stage, 'error') ? 'kick-bar-stuck' : 'kick-bar'}`}
                />
              </span>
            </li>
            {reached(stage, 'error') && <li className="notice-new text-blood-hot">{KICK_LINES.error}</li>}
            {reached(stage, 'host') && (
              <li className="notice-new text-glow-red text-2xl tracking-widest text-blood-hot">{KICK_LINES.host}</li>
            )}
          </ol>
          {done && (
            <div className="mt-4 flex justify-end">
              <Button autoFocus onClick={close}>
                OK
              </Button>
            </div>
          )}
        </Window>
      </div>
    </div>
  )
}
