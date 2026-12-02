import { useEffect, useRef } from 'react'
import { NotificationItem, type NotificationData } from './NotificationItem'

interface NotificationListProps {
  items: readonly NotificationData[]
  label: string
  emptyText?: string
  className?: string
}

/**
 * A scrolling log. Sticks to the newest line unless the player has scrolled up to read.
 * Announced politely to screen readers as lines arrive.
 */
export function NotificationList({ items, label, emptyText, className = '' }: NotificationListProps) {
  const ref = useRef<HTMLUListElement>(null)
  const stickRef = useRef(true)

  useEffect(() => {
    const el = ref.current
    if (el && stickRef.current) el.scrollTop = el.scrollHeight
  }, [items.length])

  return (
    <ul
      ref={ref}
      role="log"
      aria-label={label}
      aria-live="polite"
      aria-relevant="additions"
      tabIndex={0}
      onScroll={(event) => {
        const el = event.currentTarget
        stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40
      }}
      className={`overflow-y-auto border border-term-dim/30 bg-void/70 p-2 ${className}`}
    >
      {items.length === 0 && emptyText && <li className="text-lg text-grey">{emptyText}</li>}
      {items.map((item) => (
        <NotificationItem key={item.id} {...item} />
      ))}
    </ul>
  )
}
