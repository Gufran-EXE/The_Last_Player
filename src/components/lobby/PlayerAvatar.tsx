import { useMemo } from 'react'

/**
 * A 16x16 head-and-shoulders silhouette, like a low-resolution player icon from an old game client.
 * `#` is a filled cell. Three headgear variants keep the slots from looking identical.
 */
const BODY = [
  '................',
  '................',
  '................',
  '....########....',
  '....########....',
  '....########....',
  '.....######.....',
  '......####......',
  '....########....',
  '..############..',
  '.##############.',
  '.##############.',
  '.##############.',
  '.##############.',
  '................',
  '................',
]

const HEADGEAR: readonly (readonly [row: number, pattern: string])[][] = [
  [], // bare
  [
    [2, '....########....'],
    [3, '...##########...'],
  ], // cap
  [
    [1, '.....######.....'],
    [2, '....########....'],
    [3, '...##########...'],
  ], // hood
]

/**
 * PLAYER_13. Too small a head on too long a neck, narrow shoulders, and arms that hang down past
 * the bottom of the frame, a hand's width away from the body (design.md section 7).
 */
const INTRUDER = [
  '.......##.......',
  '......####......',
  '......####......',
  '.......##.......',
  '.......##.......',
  '.......##.......',
  '.....######.....',
  '...##########...',
  '..##.######.##..',
  '..##.######.##..',
  '..#..######..#..',
  '..#..######..#..',
  '..#..######..#..',
  '.##..######..##.',
  '.#...######...#.',
  '.#...##..##...#.',
]

function buildGrid(variant: number): string[] {
  const grid = [...BODY]
  for (const [row, pattern] of HEADGEAR[variant % HEADGEAR.length] ?? []) grid[row] = pattern
  return grid
}

function cellsOf(grid: readonly string[]): { x: number; y: number; edge: boolean }[] {
  const filled = (x: number, y: number) => grid[y]?.[x] === '#'
  const cells: { x: number; y: number; edge: boolean }[] = []
  grid.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (!filled(x, y)) continue
      const edge = !filled(x - 1, y) || !filled(x + 1, y) || !filled(x, y - 1) || !filled(x, y + 1)
      cells.push({ x, y, edge })
    }
  })
  return cells
}

export type AvatarState = 'empty' | 'player' | 'you' | 'incoming' | 'intruder'

interface PlayerAvatarProps {
  state: AvatarState
  /** Picks the headgear. */
  seed?: number
  className?: string
}

const INTRUDER_CELLS = cellsOf(INTRUDER)

/** A black figure. Only its outline shows, in crimson, with the colours split either side. */
function IntruderAvatar({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      role="img"
      aria-label="Black humanoid silhouette"
      shapeRendering="crispEdges"
      className={`avatar-13 ${className}`}
    >
      <g transform="translate(-0.5 0)" className="text-blood" fill="currentColor" opacity="0.55">
        {INTRUDER_CELLS.map((c) => (
          <rect key={`r${c.x}-${c.y}`} x={c.x} y={c.y} width="1" height="1" />
        ))}
      </g>
      <g transform="translate(0.5 0)" className="text-term-dim" fill="currentColor" opacity="0.5">
        {INTRUDER_CELLS.map((c) => (
          <rect key={`g${c.x}-${c.y}`} x={c.x} y={c.y} width="1" height="1" />
        ))}
      </g>
      <g fill="currentColor">
        {INTRUDER_CELLS.map((c) => (
          <rect
            key={`${c.x}-${c.y}`}
            x={c.x}
            y={c.y}
            width="1"
            height="1"
            fill="currentColor"
            className={c.edge ? 'text-blood-hot' : 'text-void'}
            opacity={c.edge ? 0.8 : 1}
          />
        ))}
      </g>
    </svg>
  )
}

/** Pixel avatar. Empty slots show only a hollow outline: the model never loaded. */
export function PlayerAvatar({ state, seed = 0, className = '' }: PlayerAvatarProps) {
  const cells = useMemo(() => cellsOf(buildGrid(seed)), [seed])
  if (state === 'intruder') return <IntruderAvatar className={className} />
  const hollow = state === 'empty' || state === 'incoming'
  const tone =
    state === 'you'
      ? 'text-bone'
      : state === 'player'
        ? 'text-term'
        : state === 'incoming'
          ? 'text-blood-hot'
          : 'text-term-dim'

  return (
    <svg
      viewBox="0 0 16 16"
      role="img"
      aria-label={hollow ? 'No player model' : 'Player model'}
      shapeRendering="crispEdges"
      className={`avatar-lag ${tone} ${className}`}
      style={{ animationDelay: `-${((seed * 3.7) % 17).toFixed(1)}s` }}
    >
      {/* Misregistered ghost copy: the old model texture never lined up. */}
      <g transform="translate(0.5 0)" className="text-blood opacity-30" fill="currentColor">
        {cells.map((c) => (
          <rect key={`g${c.x}-${c.y}`} x={c.x} y={c.y} width="1" height="1" />
        ))}
      </g>
      <g fill="currentColor" opacity={hollow ? 0.75 : 1}>
        {cells.map((c) =>
          hollow && !c.edge ? null : (
            <rect key={`${c.x}-${c.y}`} x={c.x} y={c.y} width="1" height="1" opacity={hollow ? 0.9 : c.y % 2 === 0 ? 1 : 0.82} />
          ),
        )}
      </g>
      {hollow && (
        <text x="8" y="10.4" textAnchor="middle" fontSize="4" fill="currentColor" opacity="0.7">
          ?
        </text>
      )}
    </svg>
  )
}
