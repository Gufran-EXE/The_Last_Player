import { useId, useState, type FormEvent } from 'react'
import { useLobbyStore } from '@/store/lobbyStore'
import { LobbyPanel } from './LobbyPanel'
import { NotificationList } from './NotificationList'

const MAX_LENGTH = 120

/** Lobby chat. It works, and nobody answers. Messages stay on this machine. */
export function ChatPanel({ onSend }: { onSend: (text: string) => void }) {
  const id = useId()
  const notices = useLobbyStore((s) => s.notices)
  const connecting = useLobbyStore((s) => s.phase === 'connecting')
  const [text, setText] = useState('')

  const items = notices.filter((n) => n.channel === 'chat')

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!text.trim()) return
    onSend(text)
    setText('')
  }

  return (
    <LobbyPanel title="Chat" seed={57} aside="ALL" className="lg:flex-1">
      <div className="flex h-full flex-col gap-2">
        <div className="min-h-0 flex-1">
          <NotificationList
            items={items}
            label="Chat"
            emptyText="Chat is quiet."
            className="h-44 lg:h-full"
          />
        </div>
        <form onSubmit={submit} className="flex gap-2">
          <label htmlFor={id} className="sr-only">
            Chat message
          </label>
          <input
            id={id}
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={MAX_LENGTH}
            disabled={connecting}
            placeholder={connecting ? 'connecting...' : 'say something'}
            autoComplete="off"
            spellCheck={false}
            className="min-w-0 flex-1 border border-t-void border-l-void border-r-ash border-b-ash bg-soot px-2 py-1 text-xl text-bone caret-term placeholder:text-grey disabled:text-grey"
          />
          <button
            type="submit"
            disabled={connecting || !text.trim()}
            className="px-2 text-xl tracking-widest text-term hover:text-term-hot disabled:text-grey"
          >
            [ SEND ]
          </button>
        </form>
      </div>
    </LobbyPanel>
  )
}
