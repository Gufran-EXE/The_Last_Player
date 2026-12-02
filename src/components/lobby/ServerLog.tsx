import { useState } from 'react'
import { useLobbyStore } from '@/store/lobbyStore'
import { LobbyPanel } from './LobbyPanel'
import { NotificationList } from './NotificationList'

type Filter = 'all' | 'activity' | 'system'

const FILTERS: readonly { id: Filter; label: string }[] = [
  { id: 'all', label: 'ALL' },
  { id: 'activity', label: 'ACTIVITY' },
  { id: 'system', label: 'SYSTEM' },
]

/** Server activity and system notifications, with a filter. Chat has its own panel. */
export function ServerLog() {
  const notices = useLobbyStore((s) => s.notices)
  const [filter, setFilter] = useState<Filter>('all')

  const items = notices.filter((n) => n.channel !== 'chat' && (filter === 'all' || n.channel === filter))

  return (
    <LobbyPanel title="Server log" seed={43} className="lg:flex-1">
      <div className="flex h-full flex-col gap-2">
        <div role="tablist" aria-label="Log filter" className="flex gap-1">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              id={`log-tab-${f.id}`}
              aria-selected={filter === f.id}
              aria-controls="server-log-panel"
              onClick={() => setFilter(f.id)}
              className={`px-2 text-base tracking-widest ${
                filter === f.id ? 'bg-term text-void' : 'text-term-dim hover:text-term-hot'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div id="server-log-panel" role="tabpanel" aria-labelledby={`log-tab-${filter}`} className="min-h-0 flex-1">
          <NotificationList
            items={items}
            label="Server log"
            emptyText="No messages."
            className="h-44 lg:h-full"
          />
        </div>
      </div>
    </LobbyPanel>
  )
}
