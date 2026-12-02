import { useId } from 'react'
import { HANDLE_NOTICE } from '@/narrative'
import { findYou } from '@/game/systems/lobbyModel'
import { useLobbyStore } from '@/store/lobbyStore'
import { HANDLE_MAX_LENGTH, isValidHandle } from '@/utils/handle'
import { LobbyPanel } from './LobbyPanel'

/** Your handle. It is saved with the game, locked while you are ready. */
export function ProfileCard({ onChange }: { onChange: (value: string) => void }) {
  const id = useId()
  const draft = useLobbyStore((s) => s.draftHandle)
  const locked = useLobbyStore((s) => s.phase === 'starting' || s.slots[findYou(s.slots)]?.occupant?.ready === true)
  const valid = isValidHandle(draft)

  return (
    <LobbyPanel title="Profile" seed={19}>
      <label htmlFor={id} className="text-xl text-term">
        Handle
      </label>
      <input
        id={id}
        value={draft}
        onChange={(event) => onChange(event.target.value)}
        maxLength={HANDLE_MAX_LENGTH}
        disabled={locked}
        autoComplete="off"
        spellCheck={false}
        aria-invalid={!valid}
        aria-describedby={`${id}-help`}
        className="mt-1 w-full border border-t-void border-l-void border-r-ash border-b-ash bg-soot px-2 py-1 text-xl text-bone caret-term disabled:text-grey"
      />
      <p id={`${id}-help`} className="mt-2 text-base text-term-dim">
        {HANDLE_NOTICE}
      </p>
      {!valid && (
        <p role="alert" className="mt-1 text-base text-blood-hot">
          Use 1 to 16 letters, numbers, _ or -.
        </p>
      )}
      {locked && valid && <p className="mt-1 text-base text-grey">Un-ready to change your handle.</p>}
    </LobbyPanel>
  )
}
