import { SERVER_ADDRESS, SERVER_NAME } from '@/narrative'
import type { Rng } from '@/utils/rng'

/**
 * Lobby content. Everything here is fictional, scripted game content.
 * Hostnames use the reserved `.invalid` TLD and addresses use the private 10.x range (safety.md).
 */

export const LOBBY_SERVER = {
  name: SERVER_NAME,
  address: SERVER_ADDRESS,
  hostname: 'dustline-04.hollowlight.invalid',
  map: 'DL_HOLLOW',
  mapTitle: 'THE HOLLOW',
  mode: 'SURVIVAL (COOP)',
  tickrate: '20 HZ',
  region: 'NA-NORTH-04',
  uptime: '2,841d',
} as const

export const MOTD = 'Welcome to Dustline Server 04. 12 slots. Play nice.'

export type NoticeChannel = 'activity' | 'system' | 'chat'
/** `entity` is reserved for PLAYER_13: the only author allowed to write in blood (design.md). */
export type NoticeKind = 'info' | 'warn' | 'error' | 'chat' | 'entity'

export interface ConnectStep {
  /** Milliseconds after the lobby opens (first visit). Scaled down for returning players. */
  at: number
  text: string
  kind: NoticeKind
  /** The final step puts the player in a slot. */
  join?: boolean
}

export function buildConnectSteps(handle: string): readonly ConnectStep[] {
  return [
    { at: 300, text: 'Initializing network stack...', kind: 'info' },
    { at: 1000, text: `Resolving ${LOBBY_SERVER.hostname}`, kind: 'info' },
    { at: 1800, text: `Connecting to ${LOBBY_SERVER.address}...`, kind: 'info' },
    { at: 2700, text: 'Handshake complete. Protocol 1.04', kind: 'info' },
    { at: 3300, text: `Authenticating profile ${handle}...`, kind: 'info' },
    { at: 4100, text: 'Slot assigned.', kind: 'info', join: true },
  ]
}

export interface ActivityMessage {
  text: string | ((rng: Rng) => string)
  kind: NoticeKind
  /** Relative pick weight. */
  weight: number
}

/** Occasional background chatter from an abandoned server. One entry is deliberately slightly wrong. */
export const ACTIVITY_MESSAGES: readonly ActivityMessage[] = [
  { text: 'Heartbeat OK (0 clients)', kind: 'info', weight: 5 },
  { text: 'Voice relay idle: no listeners', kind: 'info', weight: 4 },
  { text: 'Auto-save skipped: no active players', kind: 'info', weight: 3 },
  { text: 'Map cycle: DL_HOLLOW (no votes cast)', kind: 'info', weight: 3 },
  { text: 'Slot table verified: 12 entries', kind: 'info', weight: 3 },
  { text: (rng) => `Stale session purged: slot ${String(rng.int(2, 12)).padStart(2, '0')}`, kind: 'info', weight: 2 },
  { text: 'Anti-idle kick disabled (no one to kick)', kind: 'info', weight: 2 },
  { text: 'Master server sync failed: no route to host', kind: 'warn', weight: 3 },
  { text: (rng) => `Ping spike: ${rng.int(140, 240)} ms`, kind: 'warn', weight: 2 },
  { text: (rng) => `Packet loss ${rng.int(2, 6)}% (upstream)`, kind: 'warn', weight: 2 },
  { text: 'Clock drift detected: -00:00:01', kind: 'warn', weight: 1.5 },
  { text: 'Checksum mismatch: dustline.cfg (ignored)', kind: 'warn', weight: 1.5 },
  { text: 'WARN: scoreboard cache contains 1 unlisted entry', kind: 'warn', weight: 0.5 },
  { text: 'ERR: voice codec failed to load (code 0x0D)', kind: 'error', weight: 0.8 },
]
