import type { HTMLAttributes } from 'react'

/** Square panel with a 1px bevel. No radius, no shadow. */
export function Panel({ className = '', ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={[
        'border border-t-ash border-l-ash border-r-void border-b-void bg-charcoal p-4',
        className,
      ].join(' ')}
      {...rest}
    />
  )
}
