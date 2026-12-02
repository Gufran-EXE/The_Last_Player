import { wallX, wallZ } from '@/game/world/geometry'
import type { Box, InteractableDef, ZoneDef } from '@/game/world/types'

/** Act III: the cut developer map. A corridor that loops, the ghosts of the Twelve, the console. */

const WALL = { color: '#141414' }

/** Four of the Twelve still loop here. Their last chat lines (narrative.md section 8). */
const GHOSTS = [
  { name: 'NIGHTJAR', pos: [-12, 4], line: 'check on everyone first.' },
  { name: 'KILOBYTE', pos: [-8, 10.5], line: 'can we play one more.' },
  { name: 'SALTLINE', pos: [-13.5, 11], line: 'the light goes round.' },
  { name: 'PAPER_SAINT', pos: [-6, 3], line: 'somebody should remember.' },
] as const

const ghostFlag = (name: string) => `ghost_${name.toLowerCase()}`
export const GHOST_FLAGS: readonly string[] = GHOSTS.map((g) => ghostFlag(g.name))

const ghostInteractables: InteractableDef[] = GHOSTS.map((g) => ({
  id: `u_${ghostFlag(g.name)}`,
  kind: 'talk',
  verb: 'RELEASE',
  label: g.name,
  pos: [g.pos[0], 1.3, g.pos[1]],
  model: 'ghost',
  once: true,
  showWhen: 'ghosts_free',
  effects: [
    { t: 'flag', key: ghostFlag(g.name) },
    { t: 'notice', text: `${g.name}: "${g.line}"` },
    { t: 'axis', axis: 'curiosity', delta: 1 },
  ],
}))

const tubes: Box[] = [22, 8, -8, -22].map((z) => ({
  pos: [0, 3.1, z],
  size: [0.2, 0.06, 2.4],
  color: '#d6d3c4',
  emissive: '#5a5850',
  solid: false,
}))

const boxes: Box[] = [
  // The corridor, with doors to the ghost room (west) and the archive (east).
  ...wallZ(-2.5, -36, 31, [[4, 6]], WALL),
  ...wallZ(2.5, -36, 31, [[4, 6]], WALL),
  ...wallX(31, -2.5, 2.5, [], WALL),
  // Ghost room.
  ...wallX(0, -16, -2.5, [], WALL),
  ...wallX(14, -16, -2.5, [], WALL),
  ...wallZ(-16, 0, 14, [], WALL),
  // Archive.
  ...wallX(0, 2.5, 16, [], WALL),
  ...wallX(14, 2.5, 16, [], WALL),
  ...wallZ(16, 0, 14, [], WALL),
  { pos: [12, 0.45, 10], size: [1.6, 0.9, 0.9], color: '#1e1e1c' },
  { pos: [12, 0.45, 2.5], size: [1.6, 0.9, 0.9], color: '#1e1e1c' },
  // Console room behind a sealed door.
  ...wallX(-46, -8, 8, [], WALL),
  ...wallZ(-8, -46, -36, [], WALL),
  ...wallZ(8, -46, -36, [], WALL),
  ...wallX(-36, -8, -2.5, [], WALL),
  ...wallX(-36, 2.5, 8, [], WALL),
  { pos: [0, 1.6, -36], size: [5, 3.2, 0.3], color: '#262a26', emissive: '#1a0306', goneWhen: 'console_access' },
  { pos: [0, 0.5, -42.6], size: [0.6, 1, 0.6], color: '#1b1d1b' },
  { pos: [0, 0.5, -44.4], size: [2.4, 1, 0.8], color: '#1b1d1b' },
  { pos: [0, 1.4, -44.6], size: [1.2, 0.8, 0.1], color: '#2f5c3a', emissive: '#2f5c3a', solid: false },
  ...tubes,
]

export const UNDERLEVEL: ZoneDef = {
  id: 'underlevel',
  act: 3,
  title: 'UNDERLEVEL',
  subtitle: 'ACT III',
  fog: { color: '#070707', density: 0.07 },
  sky: '#070707',
  ambient: { color: '#6b706a', intensity: 0.26 },
  floorColor: '#101010',
  spawn: { pos: [0, 29], yaw: 0 },
  bounds: { minX: -16, maxX: 16, minZ: -46, maxZ: 31 },
  boxes,
  lights: [
    { pos: [0, 2.9, 15], color: '#d6d3c4', intensity: 3, distance: 13, flicker: true },
    { pos: [0, 2.9, -15], color: '#d6d3c4', intensity: 3, distance: 13, flicker: true },
    { pos: [0, 2.4, -42], color: '#5fae6e', intensity: 3, distance: 9 },
  ],
  interactables: [
    {
      id: 'u_tester_data',
      kind: 'read',
      verb: 'READ',
      label: 'ARCHIVE INDEX',
      pos: [12, 0.95, 10],
      model: 'note',
      effects: [
        { t: 'clue', id: 'c_tester_data' },
        { t: 'flag', key: 'loop_broken' },
        { t: 'notice', text: 'THE CORRIDOR HAS AN END NOW.' },
        { t: 'checkpoint' },
      ],
    },
    {
      id: 'u_terminal',
      kind: 'puzzle',
      verb: 'USE',
      label: 'ADMIN TERMINAL',
      pos: [12, 1.1, 2.5],
      model: 'terminal',
      rot: Math.PI / 2,
      effects: [{ t: 'puzzle', id: 'admin_terminal' }],
    },
    {
      id: 'u_locker_a',
      kind: 'hide',
      verb: 'HIDE',
      label: 'LOCKER',
      pos: [-15.3, 1, 11],
      rot: -Math.PI / 2,
      model: 'locker',
      effects: [{ t: 'hide' }],
    },
    {
      id: 'u_locker_b',
      kind: 'hide',
      verb: 'HIDE',
      label: 'LOCKER',
      pos: [15.3, 1, 7],
      rot: Math.PI / 2,
      model: 'locker',
      effects: [{ t: 'hide' }],
    },
    ...ghostInteractables,
    {
      id: 'u_console',
      kind: 'use',
      verb: 'USE',
      label: 'SERVER CONSOLE',
      pos: [0, 1.25, -44],
      model: 'console',
      requires: { flags: ['console_access'] },
      lockedHint: 'SESSION NOT ATTACHED.',
      effects: [{ t: 'console' }],
    },
  ],
  ghosts: GHOSTS.map((g) => ({ name: g.name, pos: g.pos, flag: ghostFlag(g.name) })),
  portals: [{ area: { minX: -2.5, maxX: 2.5, minZ: -31, maxZ: -29 }, to: [0, 28], until: 'loop_broken' }],
  triggers: [
    { id: 'u_ghost_room', area: { minX: -16, maxX: -2.6, minZ: 0, maxZ: 14 }, effects: [{ t: 'chat', id: 'a3_ghosts' }] },
    { id: 'u_loop', area: { minX: -2.5, maxX: 2.5, minZ: 26, maxZ: 27.5 }, effects: [] },
    {
      id: 'u_console_room',
      area: { minX: -8, maxX: 8, minZ: -46, maxZ: -36.3 },
      effects: [{ t: 'chat', id: 'a3_console' }, { t: 'checkpoint' }],
    },
  ],
  watchPoints: [
    [0, 20],
    [0, -20],
    [-9, 7],
    [9, 7],
    [0, -6],
    [0, 12],
    [-12, 12],
    [13, 5],
  ],
  ambience: 'amb.underlevel',
  onEnter: [{ t: 'chat', id: 'a3_enter' }],
  objectives: [
    { until: 'loop_broken', text: 'THE CORRIDOR LOOPS. FIND OUT WHY' },
    { until: 'console_access', text: 'ATTACH THE GUEST SESSION' },
    { until: 'ending', text: 'REACH THE CONSOLE' },
  ],
}

