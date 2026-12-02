import { isValidHandle } from '@/utils/handle'

/**
 * Describes the saved game for the launcher. Pure and tolerant of bad data: a save is only
 * "valid" if every field we rely on makes sense, so a half-corrupt save never shows Continue.
 */

export const ACT_LABELS: Readonly<Record<number, string>> = {
  1: 'THE HOLLOW',
  2: 'STATION NINE',
  3: 'UNDERLEVEL',
}

const ACT_NUMERALS: Readonly<Record<number, string>> = { 1: 'I', 2: 'II', 3: 'III' }
const ZONES: readonly string[] = ['hollow', 'stationNine', 'underlevel']

/**
 * In-fiction clock. The guest's last recorded session ended at 02:46 on the final night
 * (narrative.md). Time you have played moves this clock forward. The player's real date and
 * time are never read or shown (safety.md).
 */
const FICTION_EPOCH_UTC = Date.UTC(2004, 10, 13, 2, 46)

const pad = (n: number) => String(n).padStart(2, '0')

export function formatFictionalStamp(playMs: number): string {
  const extra = Number.isFinite(playMs) ? Math.max(0, Math.floor(playMs)) : 0
  const d = new Date(FICTION_EPOCH_UTC + extra)
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`
}

export interface SaveInput {
  act: number
  zone: string
  handle: string
  playMs: number
}

export interface SaveSummary {
  valid: boolean
  handle: string
  /** e.g. "ACT I · THE HOLLOW". Null when there is no valid save. */
  progressLabel: string | null
  /** In-fiction timestamp, `YYYY-MM-DD HH:MM`. */
  lastPlayed: string
}

export function getSaveSummary(input: SaveInput): SaveSummary {
  const validAct = Number.isInteger(input.act) && input.act >= 1 && input.act <= 3
  const valid = validAct && isValidHandle(input.handle) && ZONES.includes(input.zone)
  return {
    valid,
    handle: input.handle,
    progressLabel: valid ? `ACT ${ACT_NUMERALS[input.act]} · ${ACT_LABELS[input.act]}` : null,
    lastPlayed: formatFictionalStamp(valid ? input.playMs : 0),
  }
}
