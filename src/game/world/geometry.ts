import type { AABB, Box, V2 } from './types'

/** Pure 2D geometry on the ground plane: collision, line of sight, wall builders. */

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v
}

export function boxToAABB(box: Box): AABB {
  const [x, , z] = box.pos
  const [sx, , sz] = box.size
  return { minX: x - sx / 2, maxX: x + sx / 2, minZ: z - sz / 2, maxZ: z + sz / 2 }
}

/** Solid boxes that are still standing, plus tree trunks, as collision boxes. */
export function buildColliders(
  boxes: readonly Box[],
  trees: readonly V2[] = [],
  flags: Readonly<Record<string, unknown>> = {},
): AABB[] {
  const out: AABB[] = []
  for (const box of boxes) {
    if (box.solid === false) continue
    if (box.goneWhen && flags[box.goneWhen]) continue
    out.push(boxToAABB(box))
  }
  for (const [x, z] of trees) out.push({ minX: x - 0.25, maxX: x + 0.25, minZ: z - 0.25, maxZ: z + 0.25 })
  return out
}

/** Push a circle out of every box it overlaps. A few passes settle corners. */
export function collideCircle(x: number, z: number, r: number, boxes: readonly AABB[]): { x: number; z: number } {
  let px = x
  let pz = z
  for (let pass = 0; pass < 3; pass++) {
    let moved = false
    for (const b of boxes) {
      const cx = clamp(px, b.minX, b.maxX)
      const cz = clamp(pz, b.minZ, b.maxZ)
      const dx = px - cx
      const dz = pz - cz
      const d2 = dx * dx + dz * dz
      if (d2 >= r * r) continue
      moved = true
      if (d2 > 1e-10) {
        const d = Math.sqrt(d2)
        const push = (r - d) / d
        px += dx * push
        pz += dz * push
      } else {
        // Centre is inside the box: leave by the shortest side.
        const left = px - b.minX + r
        const right = b.maxX - px + r
        const back = pz - b.minZ + r
        const front = b.maxZ - pz + r
        const min = Math.min(left, right, back, front)
        if (min === left) px = b.minX - r
        else if (min === right) px = b.maxX + r
        else if (min === back) pz = b.minZ - r
        else pz = b.maxZ + r
      }
    }
    if (!moved) break
  }
  return { x: px, z: pz }
}

/** Does the segment A-B pass through the box? Slab method. */
export function segmentHitsBox(ax: number, az: number, bx: number, bz: number, b: AABB): boolean {
  const dx = bx - ax
  const dz = bz - az
  let t0 = 0
  let t1 = 1
  const axes: [number, number, number, number][] = [
    [dx, ax, b.minX, b.maxX],
    [dz, az, b.minZ, b.maxZ],
  ]
  for (const [d, a, lo, hi] of axes) {
    if (Math.abs(d) < 1e-12) {
      if (a < lo || a > hi) return false
      continue
    }
    let ta = (lo - a) / d
    let tb = (hi - a) / d
    if (ta > tb) [ta, tb] = [tb, ta]
    t0 = Math.max(t0, ta)
    t1 = Math.min(t1, tb)
    if (t0 > t1) return false
  }
  return true
}

export function lineOfSight(ax: number, az: number, bx: number, bz: number, boxes: readonly AABB[]): boolean {
  for (const b of boxes) if (segmentHitsBox(ax, az, bx, bz, b)) return false
  return true
}

export function inAABB(x: number, z: number, b: AABB): boolean {
  return x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ
}

/** Unit vector the player or entity faces for a yaw. Yaw 0 looks toward -Z (three.js default). */
export function forward(yaw: number): [number, number] {
  return [-Math.sin(yaw), -Math.cos(yaw)]
}

export function yawTowards(fromX: number, fromZ: number, toX: number, toZ: number): number {
  return Math.atan2(-(toX - fromX), -(toZ - fromZ))
}

export function distance(ax: number, az: number, bx: number, bz: number): number {
  return Math.hypot(bx - ax, bz - az)
}

interface WallOptions {
  h?: number
  t?: number
  color?: string
  emissive?: string
}

/** Wall along X at a fixed Z, from x1 to x2, with door gaps. */
export function wallX(z: number, x1: number, x2: number, gaps: readonly V2[] = [], o: WallOptions = {}): Box[] {
  return segments(x1, x2, gaps).map(([a, b]) => ({
    pos: [(a + b) / 2, (o.h ?? 3.2) / 2, z],
    size: [b - a, o.h ?? 3.2, o.t ?? 0.3],
    color: o.color ?? '#1a1d1a',
    ...(o.emissive && { emissive: o.emissive }),
  }))
}

/** Wall along Z at a fixed X, from z1 to z2, with door gaps. */
export function wallZ(x: number, z1: number, z2: number, gaps: readonly V2[] = [], o: WallOptions = {}): Box[] {
  return segments(z1, z2, gaps).map(([a, b]) => ({
    pos: [x, (o.h ?? 3.2) / 2, (a + b) / 2],
    size: [o.t ?? 0.3, o.h ?? 3.2, b - a],
    color: o.color ?? '#1a1d1a',
    ...(o.emissive && { emissive: o.emissive }),
  }))
}

function segments(from: number, to: number, gaps: readonly V2[]): [number, number][] {
  const lo = Math.min(from, to)
  const hi = Math.max(from, to)
  const sorted = [...gaps].map(([a, b]) => [Math.min(a, b), Math.max(a, b)] as const).sort((a, b) => a[0] - b[0])
  const out: [number, number][] = []
  let cursor = lo
  for (const [a, b] of sorted) {
    if (a > cursor) out.push([cursor, Math.min(a, hi)])
    cursor = Math.max(cursor, b)
  }
  if (cursor < hi) out.push([cursor, hi])
  return out.filter(([a, b]) => b - a > 0.01)
}
