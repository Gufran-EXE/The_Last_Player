import type { AABB, V2 } from '@/game/world/types'

/**
 * A coarse walkability grid and breadth-first search, so PLAYER_13 can go around walls.
 * No physics engine (tech.md section 7). Pure.
 */

export interface Grid {
  minX: number
  minZ: number
  cols: number
  rows: number
  cell: number
  blocked: Uint8Array
}

/** 0.5 m cells with 0.25 m padding keep every 2 m doorway open (a 0.75 m grid sealed them). */
export function buildGrid(bounds: AABB, walls: readonly AABB[], cell = 0.5, inflate = 0.25): Grid {
  const cols = Math.max(1, Math.ceil((bounds.maxX - bounds.minX) / cell))
  const rows = Math.max(1, Math.ceil((bounds.maxZ - bounds.minZ) / cell))
  const blocked = new Uint8Array(cols * rows)
  for (const w of walls) {
    const c0 = Math.max(0, Math.floor((w.minX - inflate - bounds.minX) / cell))
    const c1 = Math.min(cols - 1, Math.floor((w.maxX + inflate - bounds.minX) / cell))
    const r0 = Math.max(0, Math.floor((w.minZ - inflate - bounds.minZ) / cell))
    const r1 = Math.min(rows - 1, Math.floor((w.maxZ + inflate - bounds.minZ) / cell))
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) blocked[r * cols + c] = 1
  }
  return { minX: bounds.minX, minZ: bounds.minZ, cols, rows, cell, blocked }
}

function cellOf(g: Grid, x: number, z: number): [number, number] {
  const c = Math.min(g.cols - 1, Math.max(0, Math.floor((x - g.minX) / g.cell)))
  const r = Math.min(g.rows - 1, Math.max(0, Math.floor((z - g.minZ) / g.cell)))
  return [c, r]
}

function centre(g: Grid, c: number, r: number): V2 {
  return [g.minX + (c + 0.5) * g.cell, g.minZ + (r + 0.5) * g.cell]
}

/** The nearest open cell to (c, r), searching outward a few rings. */
function nearestOpen(g: Grid, c: number, r: number): number {
  if (!g.blocked[r * g.cols + c]) return r * g.cols + c
  for (let ring = 1; ring < 6; ring++) {
    for (let dr = -ring; dr <= ring; dr++) {
      for (let dc = -ring; dc <= ring; dc++) {
        const cc = c + dc
        const rr = r + dr
        if (cc < 0 || rr < 0 || cc >= g.cols || rr >= g.rows) continue
        if (!g.blocked[rr * g.cols + cc]) return rr * g.cols + cc
      }
    }
  }
  return -1
}

const STEPS: readonly [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
]

/**
 * Waypoints from (sx, sz) toward (tx, tz), excluding the start cell. Empty if there is no route.
 * Diagonal steps are only taken when both side cells are open, so it never cuts a corner.
 */
export function findPath(g: Grid, sx: number, sz: number, tx: number, tz: number, maxNodes = 16000): V2[] {
  const [sc, sr] = cellOf(g, sx, sz)
  const [tc, tr] = cellOf(g, tx, tz)
  const start = nearestOpen(g, sc, sr)
  const goal = nearestOpen(g, tc, tr)
  if (start < 0 || goal < 0) return []
  if (start === goal) return [[tx, tz]]

  const prev = new Int32Array(g.cols * g.rows).fill(-1)
  prev[start] = start
  const queue = new Int32Array(g.cols * g.rows)
  let head = 0
  let tail = 0
  queue[tail++] = start
  let found = false
  let visited = 0

  while (head < tail && visited < maxNodes) {
    const cur = queue[head++] ?? 0
    visited++
    if (cur === goal) {
      found = true
      break
    }
    const c = cur % g.cols
    const r = Math.floor(cur / g.cols)
    for (const [dc, dr] of STEPS) {
      const nc = c + dc
      const nr = r + dr
      if (nc < 0 || nr < 0 || nc >= g.cols || nr >= g.rows) continue
      const n = nr * g.cols + nc
      if (g.blocked[n] || prev[n] !== -1) continue
      if (dc !== 0 && dr !== 0 && (g.blocked[r * g.cols + nc] || g.blocked[nr * g.cols + c])) continue
      prev[n] = cur
      queue[tail++] = n
    }
  }
  if (!found) return []

  const path: V2[] = []
  for (let cur = goal; cur !== start; cur = prev[cur] ?? start) {
    path.push(centre(g, cur % g.cols, Math.floor(cur / g.cols)))
  }
  path.reverse()
  path[path.length - 1] = [tx, tz]
  return path
}
