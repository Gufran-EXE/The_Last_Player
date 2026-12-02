import { useMemo } from 'react'
import type { NoticeKind } from '@/data/lobby'
import { corruptText } from '@/utils/corrupt'
import { createRng } from '@/utils/rng'

export interface NotificationData {
  id: number
  kind: NoticeKind
  text: string
  /** Chat author, if this is a chat line. */
  author?: string
  /** In-fiction time, e.g. "02:46:12". */
  stamp: string
}

const STYLE: Record<NoticeKind, { mark: string; text: string }> = {
  info: { mark: '>', text: 'text-term' },
  warn: { mark: '!', text: 'text-amber' },
  error: { mark: 'X', text: 'text-blood-hot' },
  chat: { mark: ':', text: 'text-bone' },
  entity: { mark: ':', text: 'text-blood-hot text-glow-red' },
}

/** PLAYER_13's lines carry a light, fixed corruption. Same line, same damage, every render. */
const ENTITY_CORRUPTION = 0.06

/** One line of a log: time, mark, text. Reused by the server log and the chat. */
export function NotificationItem({ id, kind, text, author, stamp }: NotificationData) {
  const style = STYLE[kind]
  const entity = kind === 'entity'
  const shown = useMemo(
    () => (entity ? corruptText(text, createRng(id * 7919), ENTITY_CORRUPTION) : text),
    [entity, id, text],
  )

  return (
    <li className={`notice-new flex gap-2 text-lg leading-6 ${entity ? 'notice-13' : ''}`}>
      <span className="shrink-0 text-term-dim">[{stamp}]</span>
      <span aria-hidden="true" className={`shrink-0 ${style.text}`}>
        {style.mark}
      </span>
      <span className={`min-w-0 break-words ${style.text}`}>
        {author && <span className={entity ? 'text-blood-hot' : 'text-fog'}>{author}: </span>}
        {shown !== text ? (
          <>
            <span aria-hidden="true">{shown}</span>
            <span className="sr-only">{text}</span>
          </>
        ) : (
          text
        )}
      </span>
    </li>
  )
}
