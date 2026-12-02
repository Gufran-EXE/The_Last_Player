import { useEffect, useState, type ReactNode } from 'react'
import type { SaveSummary } from '@/game/systems/saveSummary'
import { CLIENT_VERSION_NUMBER, LAST_CONTACT, SERVER_ADDRESS, SERVER_CAPACITY, SERVER_NAME } from '@/narrative'

const QUERY_MS = 1400

function Row({ label, children, delay }: { label: string; children: ReactNode; delay: number }) {
  const style = { animationDelay: `${delay}ms` }
  return (
    <div className="contents">
      <dt className="launcher-reveal text-term-dim" style={style}>
        {label}
      </dt>
      <dd className="launcher-reveal min-w-0 break-words" style={style}>
        {children}
      </dd>
    </div>
  )
}

/** Dirty-grey info panel: the server's (non-)connection and the player's last session. */
export function ServerPanel({ save }: { save: SaveSummary }) {
  const [querying, setQuerying] = useState(true)

  useEffect(() => {
    const timer = window.setTimeout(() => setQuerying(false), QUERY_MS)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <aside aria-label="Server status" className="grime border border-t-dirt-hi border-l-dirt-hi border-r-void border-b-void bg-dirt">
      <h2 className="flex items-center justify-between bg-dirt-hi px-2 py-0.5 text-lg tracking-widest text-bone uppercase">
        <span>Server browser</span>
        <span aria-hidden="true" className="text-grey">
          v{CLIENT_VERSION_NUMBER}
        </span>
      </h2>

      <dl className="m-2 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1 bg-void/80 p-3 text-xl text-term shadow-[inset_0_0_30px_rgba(0,0,0,0.9)]">
        <Row label="SERVER" delay={0}>
          {SERVER_NAME}
        </Row>
        <Row label="ADDRESS" delay={120}>
          {SERVER_ADDRESS}
        </Row>
        <Row label="STATUS" delay={240}>
          <span className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className={`inline-block h-2.5 w-2.5 ${querying ? 'bg-amber' : 'status-dead bg-blood-hot'}`}
            />
            {querying ? (
              <span className="text-amber">QUERYING HOST...</span>
            ) : (
              <span className="text-blood-hot">NO RESPONSE</span>
            )}
          </span>
        </Row>
        <Row label="PLAYERS" delay={360}>
          0/{SERVER_CAPACITY}
        </Row>
        <Row label="PING" delay={480}>
          0
        </Row>
        <Row label="LAST CONTACT" delay={600}>
          {LAST_CONTACT}
        </Row>
        <Row label="LAST PLAYED" delay={720}>
          {save.lastPlayed}
        </Row>
        <Row label="PROFILE" delay={840}>
          {save.handle}
          {save.progressLabel && <span className="block text-term-dim">{save.progressLabel}</span>}
        </Row>
      </dl>
    </aside>
  )
}
