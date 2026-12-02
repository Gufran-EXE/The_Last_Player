import { SLOT_COUNT } from '@/game/systems/lobbyModel'
import { GAME_NAME } from '@/narrative'

interface LobbyHeaderProps {
  players: number
  /** Shown instead of the real count while the count is "wrong". */
  countOverride?: string | null
  /** Applies the brief "tracking error" offset. */
  tearing: boolean
}

export function LobbyHeader({ players, countOverride = null, tearing }: LobbyHeaderProps) {
  const shown = countOverride ?? String(players)
  const over = countOverride === null && players > SLOT_COUNT
  const wrong = countOverride !== null

  return (
    <header
      className={`flex items-center justify-between gap-3 border-b border-term-dim/50 bg-void/80 px-3 py-1.5 sm:px-6 ${tearing ? 'lobby-tear' : ''}`}
    >
      <h1 className="text-xl tracking-[0.35em] text-term uppercase sm:text-2xl">
        <span className="text-flicker">{GAME_NAME}</span> <span className="text-term-dim">/ Lobby</span>
      </h1>
      <p
        className={`text-xl tracking-widest ${over ? 'text-blood-hot' : 'text-term'}`}
        aria-label={`${shown} of ${SLOT_COUNT} players`}
        data-testid="player-count"
      >
        PLAYERS{' '}
        <span className={over ? 'text-glow-red count-over' : wrong ? 'text-amber' : 'text-bone'}>{shown}</span>
        <span className={over ? 'text-blood-hot' : 'text-term-dim'}>/{SLOT_COUNT}</span>
      </p>
    </header>
  )
}
