import { describe, expect, it } from 'vitest'
import { canSprint, moveSpeed, noiseRadius, stepStamina, velocity } from '@/game/player/movement'
import { buildColliders, collideCircle, forward, lineOfSight, segmentHitsBox, wallX, wallZ, yawTowards } from '@/game/world/geometry'
import type { AABB } from '@/game/world/types'

const box: AABB = { minX: -1, maxX: 1, minZ: -1, maxZ: 1 }

describe('collision', () => {
  it('pushes a circle out of a box it overlaps', () => {
    const r = collideCircle(1.1, 0, 0.3, [box])
    expect(r.x).toBeCloseTo(1.3)
    expect(r.z).toBeCloseTo(0)
  })

  it('leaves a circle alone when it is clear', () => {
    expect(collideCircle(3, 3, 0.3, [box])).toEqual({ x: 3, z: 3 })
  })

  it('gets a circle out even when its centre is inside', () => {
    const r = collideCircle(0.9, 0, 0.3, [box])
    expect(r.x).toBeCloseTo(1.3)
  })

  it('blocks sight through a wall but not past it', () => {
    expect(segmentHitsBox(-5, 0, 5, 0, box)).toBe(true)
    expect(lineOfSight(-5, 0, 5, 0, [box])).toBe(false)
    expect(lineOfSight(-5, 3, 5, 3, [box])).toBe(true)
  })

  it('builds walls with door gaps, and drops opened doors from collision', () => {
    const wall = wallX(0, -5, 5, [[-1, 1]])
    expect(wall).toHaveLength(2)
    expect(wallZ(0, 0, 10)).toHaveLength(1)
    const door = { pos: [0, 1, 0] as const, size: [2, 2, 0.3] as const, color: '#000', goneWhen: 'open' }
    expect(buildColliders([door], [], {})).toHaveLength(1)
    expect(buildColliders([door], [], { open: true })).toHaveLength(0)
    expect(buildColliders([], [[3, 3]], {})).toHaveLength(1)
  })

  it('uses yaw 0 to face -Z, and yawTowards agrees with forward', () => {
    const [fx, fz] = forward(0)
    expect(fx).toBeCloseTo(0)
    expect(fz).toBeCloseTo(-1)
    const yaw = yawTowards(0, 0, 3, 4)
    const [x, z] = forward(yaw)
    expect(x).toBeCloseTo(0.6)
    expect(z).toBeCloseTo(0.8)
  })
})

describe('movement', () => {
  const intent = { forward: 1, strafe: 0, sprint: true, crouched: false }

  it('uses the speeds from game-rules.md', () => {
    expect(moveSpeed({ ...intent, sprint: false }, false)).toBe(2.4)
    expect(moveSpeed(intent, true)).toBe(4.6)
    expect(moveSpeed({ ...intent, crouched: true }, false)).toBe(1.2)
    expect(moveSpeed({ ...intent, forward: -1 }, false)).toBeCloseTo(2.4 * 0.8)
  })

  it('normalises diagonal movement', () => {
    const [vx, vz] = velocity({ ...intent, strafe: 1 }, 0, 2.4)
    expect(Math.hypot(vx, vz)).toBeCloseTo(2.4)
  })

  it('drains and recovers stamina, with a lock-out when exhausted', () => {
    let s = { stamina: 100, exhausted: false, delay: 0 }
    for (let i = 0; i < 50; i++) s = stepStamina(s, true, 0.1)
    expect(s.stamina).toBeLessThan(10)
    expect(s.exhausted).toBe(true)
    expect(canSprint(s, intent)).toBe(false)
    s = stepStamina(s, false, 0.5)
    expect(s.stamina).toBeLessThan(10) // 1 s delay first
    for (let i = 0; i < 30; i++) s = stepStamina(s, false, 0.1)
    expect(s.exhausted).toBe(false)
    expect(canSprint(s, intent)).toBe(true)
  })

  it('makes footstep noise by movement mode', () => {
    expect(noiseRadius(false, false, false)).toBe(0)
    expect(noiseRadius(true, true, false)).toBe(2)
    expect(noiseRadius(true, false, false)).toBe(7)
    expect(noiseRadius(true, false, true)).toBe(14)
  })
})
