import { describe, expect, it } from 'vitest'
import { CHAT_SCRIPTS, CHAT_SCRIPT_LIST, type ChatOutcome } from '@/data/chatScripts'
import { CLUES, CLUE_LIST } from '@/data/clues'
import { ENDINGS } from '@/data/endings'
import { PUZZLES } from '@/data/puzzles'
import { ZONE_LIST, ZONES } from '@/data/zones'
import { RELEASE_EVIDENCE } from '@/game/core/resolveEnding'
import { buildGrid, findPath } from '@/game/entity/pathGrid'
import { buildColliders, inAABB, lineOfSight } from '@/game/world/geometry'
import type { Effect } from '@/game/world/types'

/** Every effect in the game, wherever it is defined. */
function allEffects(): Effect[] {
  const out: Effect[] = []
  for (const zone of ZONE_LIST) {
    out.push(...zone.onEnter)
    for (const i of zone.interactables) out.push(...i.effects)
    for (const t of zone.triggers ?? []) out.push(...t.effects)
  }
  for (const p of Object.values(PUZZLES)) {
    out.push(...p.onSolve)
    if (p.type === 'terminal') for (const f of Object.values(p.files)) out.push(...(f.effects ?? []))
  }
  const outcomes: (ChatOutcome | undefined)[] = CHAT_SCRIPT_LIST.flatMap((s) => [...(s.choices ?? []), s.ignored])
  for (const o of outcomes) out.push(...(o?.effects ?? []))
  return out
}

describe('story data integrity', () => {
  const effects = allEffects()

  it('references only clues, chats, puzzles and zones that exist', () => {
    for (const e of effects) {
      if (e.t === 'clue') expect(CLUES[e.id], e.id).toBeDefined()
      if (e.t === 'chat') expect(CHAT_SCRIPTS[e.id], e.id).toBeDefined()
      if (e.t === 'puzzle') expect(e.id in PUZZLES, e.id).toBe(true)
      if (e.t === 'zone') expect(ZONES[e.zone], e.zone).toBeDefined()
    }
  })

  it('uses unique interactable ids', () => {
    const ids = ZONE_LIST.flatMap((z) => z.interactables.map((i) => i.id))
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('makes every key needed for the true ending collectable', () => {
    const collectable = new Set(effects.flatMap((e) => (e.t === 'clue' ? [e.id] : [])))
    for (const tag of RELEASE_EVIDENCE) {
      const clue = CLUE_LIST.find((c) => c.evidence === tag)
      expect(clue, tag).toBeDefined()
      expect(collectable.has(clue?.id ?? ''), tag).toBe(true)
    }
  })

  it('makes empathy of 2 reachable (tape, sparing the ghosts, releasing them)', () => {
    const empathy = effects.filter((e) => e.t === 'axis' && e.axis === 'empathy' && e.delta > 0)
    // Tape (+1) and sparing (+1) come from chat; releasing all four adds +1 in applyEffects.
    expect(empathy.length).toBeGreaterThanOrEqual(2)
  })

  it('leads from each zone to the next, and ends at the console', () => {
    const exits = effects.flatMap((e) => (e.t === 'zone' ? [e.zone] : []))
    expect(exits).toContain('stationNine')
    expect(exits).toContain('underlevel')
    expect(effects.some((e) => e.t === 'console')).toBe(true)
  })

  it('places every interactable inside its zone and reachable from the spawn', () => {
    for (const zone of ZONE_LIST) {
      // Open every door, so reachability is about walls, not story order.
      const flags = Object.fromEntries(zone.boxes.flatMap((b) => (b.goneWhen ? [[b.goneWhen, true]] : [])))
      const walls = buildColliders(zone.boxes, zone.trees, flags)
      const grid = buildGrid(zone.bounds, walls)
      const [sx, sz] = zone.spawn.pos
      for (const i of zone.interactables) {
        expect(inAABB(i.pos[0], i.pos[2], zone.bounds), `${zone.id}/${i.id} in bounds`).toBe(true)
        const path = findPath(grid, sx, sz, i.pos[0], i.pos[2], 40000)
        expect(path.length, `${zone.id}/${i.id} reachable`).toBeGreaterThan(0)
        // The route must end within arm's reach and never pass through a wall.
        const last = path[path.length - 2] ?? [sx, sz]
        expect(Math.hypot(last[0] - i.pos[0], last[1] - i.pos[2]), `${zone.id}/${i.id} within reach`).toBeLessThan(2.2)
        for (let k = 1; k < path.length - 1; k++) {
          const [ax, az] = path[k - 1]!
          const [bx, bz] = path[k]!
          expect(lineOfSight(ax, az, bx, bz, walls), `${zone.id}/${i.id} step ${k}`).toBe(true)
        }
      }
    }
  })

  it('keeps the spawn out of walls', () => {
    for (const zone of ZONE_LIST) {
      const walls = buildColliders(zone.boxes, zone.trees, {})
      const [x, z] = zone.spawn.pos
      expect(walls.some((w) => inAABB(x, z, w)), zone.id).toBe(false)
    }
  })

  it('uses only fictional dates and fictional hosts', () => {
    for (const clue of CLUE_LIST) {
      expect(clue.date, clue.id).toMatch(/^200[0-5]/)
      const domains = clue.body.match(/@[\w.-]+/g) ?? []
      for (const d of domains) expect(d, clue.id).toMatch(/\.invalid$/)
    }
  })

  it('has three endings with a glyph each', () => {
    expect(Object.keys(ENDINGS)).toEqual(['END_RELEASE', 'END_REPLACE', 'END_DISCONNECT'])
    for (const e of Object.values(ENDINGS)) expect(e.cards.length).toBeGreaterThan(4)
  })

  it('PLAYER_13 never writes in capitals except its own name and handle placeholders', () => {
    for (const script of CHAT_SCRIPT_LIST) {
      for (const line of [...script.lines, ...(script.choices ?? []).flatMap((c) => c.reply ?? [])]) {
        if (line.from !== 'PLAYER_13') continue
        const stripped = line.text.replace('{handle}', '')
        expect(stripped, script.id).toBe(stripped.toLowerCase())
      }
    }
  })
})
