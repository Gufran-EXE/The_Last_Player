/**
 * PLAYER_13's profile, as the server reports it. Fictional game content.
 * Rows reveal one by one; `delayMs` is the wait before each row appears. The later rows are the
 * wrong ones. Nothing here explains what it is: that comes much later (narrative.md R3, R8).
 */
export interface ProfileRow {
  label: string
  value: string
  delayMs: number
  /** Rows that should not be possible. Shown in crimson. */
  strange?: boolean
}

export const PLAYER13_PROFILE: readonly ProfileRow[] = [
  { label: 'USERNAME', value: 'PLAYER_13', delayMs: 300 },
  { label: 'STATUS', value: 'CONNECTED', delayMs: 650 },
  { label: 'JOIN DATE', value: 'INVALID', delayMs: 650, strange: true },
  { label: 'CONNECTION ID', value: 'UNKNOWN', delayMs: 650, strange: true },
  { label: 'ACCOUNT AGE', value: 'OLDER THAN SERVER', delayMs: 900, strange: true },
  // A held breath, then the details that make it worse.
  { label: 'PING', value: '0 ms', delayMs: 1_600, strange: true },
  { label: 'SLOT', value: '13 OF 12', delayMs: 700, strange: true },
  { label: 'PLAYTIME', value: '2,841 DAYS', delayMs: 700, strange: true },
  { label: 'FRIENDS', value: '12', delayMs: 900, strange: true },
]

/** Revealed only after the first failed kick. */
export const PLAYER13_HOST_ROW: ProfileRow = { label: 'ROLE', value: 'HOST', delayMs: 0, strange: true }

export const PROFILE_TOTAL_MS = PLAYER13_PROFILE.reduce((sum, row) => sum + row.delayMs, 0)
