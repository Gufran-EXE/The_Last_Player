import { wallX, wallZ } from '@/game/world/geometry'
import type { Box, V2, ZoneDef } from '@/game/world/types'
import { createRng } from '@/utils/rng'

/** Act I: the wooded access road to the old mill. Foggy, green-black, a radio relay and a locked gate. */

const FENCE = { h: 1.3, t: 0.2, color: '#1b1f18' }
const MILL = { h: 7, t: 1, color: '#16140f' }

/** Spots kept clear of trees so props and paths stay reachable. */
const CLEARINGS: readonly (readonly [number, number, number])[] = [
  [-9, 2, 4.5], // shed
  [0, -8, 4.5], // relay beacon
  [-5, 12, 3], // mailbox
  [4, 6, 2.5], // battery
  [8, -17, 4], // guest list
  [0, -17, 4], // gate
]

function plantTrees(): V2[] {
  const rng = createRng(4040)
  const trees: V2[] = []
  for (let i = 0; i < 400 && trees.length < 115; i++) {
    const x = rng.range(-28.5, 28.5)
    const z = rng.range(-18, 28.5)
    if (Math.abs(x) < 3.6) continue
    if (CLEARINGS.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r)) continue
    if (trees.some(([tx, tz]) => Math.hypot(x - tx, z - tz) < 1.7)) continue
    trees.push([x, z])
  }
  return trees
}

const boxes: Box[] = [
  // Perimeter fence.
  ...wallX(29.6, -30, 30, [], FENCE),
  ...wallZ(-29.6, -20, 30, [], FENCE),
  ...wallZ(29.6, -20, 30, [], FENCE),
  // The mill: a long brick wall with a gate in the middle.
  ...wallX(-20, -30, 30, [[-2.5, 2.5]], MILL),
  { pos: [0, 2.2, -20], size: [5, 4.4, 0.4], color: '#20201a', emissive: '#0a0802' },
  // The shed: three walls and a roof, open toward the road.
  ...wallX(0.4, -10.6, -7.4, [], { h: 2.4, t: 0.2, color: '#1f1c16' }),
  ...wallZ(-10.6, 0.4, 3.6, [], { h: 2.4, t: 0.2, color: '#1f1c16' }),
  ...wallZ(-7.4, 0.4, 3.6, [], { h: 2.4, t: 0.2, color: '#1f1c16' }),
  { pos: [-9, 2.45, 2], size: [3.4, 0.12, 3.6], color: '#141210', solid: false },
  // Relay beacon: a mast, a red lamp and a table with the radio.
  { pos: [2.2, 3, -8.6], size: [0.3, 6, 0.3], color: '#262a26' },
  { pos: [2.2, 6.15, -8.6], size: [0.35, 0.3, 0.35], color: '#8a1018', emissive: '#8a1018', solid: false },
  { pos: [0.9, 0.45, -8], size: [1.2, 0.9, 0.7], color: '#262219' },
  { pos: [-1.2, 0.45, -8], size: [0.8, 0.9, 0.6], color: '#262219' },
  // Mailbox on its post.
  { pos: [-5, 0.6, 12], size: [0.5, 1.2, 0.5], color: '#2a2c28' },
  // Sodium lamp post by the gate.
  { pos: [-3.6, 2.2, -17.5], size: [0.15, 4.4, 0.15], color: '#262a26' },
  { pos: [-3.2, 4.4, -17.5], size: [0.8, 0.12, 0.3], color: '#b88a2a', emissive: '#b88a2a', solid: false },
]

export const HOLLOW: ZoneDef = {
  id: 'hollow',
  act: 1,
  title: 'THE HOLLOW',
  subtitle: 'ACT I',
  fog: { color: '#0c120d', density: 0.055 },
  sky: '#0c120d',
  ambient: { color: '#7f9486', intensity: 0.42 },
  floorColor: '#121811',
  spawn: { pos: [0, 26], yaw: 0 },
  bounds: { minX: -30, maxX: 30, minZ: -20, maxZ: 30 },
  boxes,
  trees: plantTrees(),
  lights: [
    { pos: [-3, 4.2, -17.5], color: '#b88a2a', intensity: 8, distance: 14, flicker: true },
    { pos: [2.2, 6, -8.2], color: '#c01a26', intensity: 2.5, distance: 9 },
    { pos: [-9, 2.2, 2.4], color: '#9aa096', intensity: 1.6, distance: 6, flicker: true },
  ],
  interactables: [
    {
      id: 'h_ward_email',
      kind: 'read',
      verb: 'READ',
      label: 'PRINTOUT IN THE MAILBOX',
      pos: [-5, 1.3, 12],
      model: 'note',
      effects: [
        { t: 'clue', id: 'c_ward_email' },
        { t: 'entity', command: 'watch' },
        { t: 'chat', id: 'a1_name' },
        { t: 'checkpoint' },
      ],
    },
    {
      id: 'h_battery',
      kind: 'pickup',
      verb: 'TAKE',
      label: 'BATTERY',
      pos: [4, 0.25, 6],
      model: 'battery',
      once: true,
      effects: [{ t: 'battery' }],
    },
    {
      id: 'h_wren_note',
      kind: 'read',
      verb: 'READ',
      label: 'NOTE TAPED TO A CRATE',
      pos: [-1.2, 0.95, -8],
      model: 'note',
      effects: [
        { t: 'clue', id: 'c_wren_note' },
        { t: 'entity', command: 'stalk' },
        { t: 'chat', id: 'a1_hide' },
      ],
    },
    {
      id: 'h_radio',
      kind: 'puzzle',
      verb: 'TUNE',
      label: 'RELAY RADIO',
      pos: [0.9, 1.05, -8],
      model: 'radio',
      hideWhen: 'relay_online',
      effects: [{ t: 'puzzle', id: 'relay_freq' }],
    },
    {
      id: 'h_cabinet',
      kind: 'hide',
      verb: 'HIDE',
      label: 'TOOL CABINET',
      pos: [-9, 1, 1.0],
      rot: Math.PI,
      model: 'locker',
      effects: [{ t: 'hide' }],
    },
    {
      id: 'h_guest_list',
      kind: 'read',
      verb: 'READ',
      label: 'PAGE NAILED TO THE MILL',
      pos: [8, 1.5, -19.4],
      model: 'note',
      effects: [{ t: 'clue', id: 'c_guest_list' }],
    },
    {
      id: 'h_gate',
      kind: 'exit',
      verb: 'OPEN',
      label: 'MILL GATE',
      pos: [0, 1.3, -19.6],
      model: 'panel',
      requires: { flags: ['relay_online'] },
      lockedHint: 'THE GATE HAS NO POWER. THE RELAY BEACON IS DEAD.',
      effects: [{ t: 'zone', zone: 'stationNine' }],
    },
  ],
  watchPoints: [
    [-12, -10],
    [14, -6],
    [-16, 8],
    [12, 14],
    [0, -15],
    [-7, -14],
    [18, 2],
    [-20, -3],
    [10, 22],
    [-14, 20],
  ],
  ambience: 'music.game',
  onEnter: [{ t: 'chat', id: 'a1_hello' }],
  objectives: [
    { until: 'clue_c_ward_email', text: 'FIND OUT WHAT HAPPENED ON THE ACCESS ROAD' },
    { until: 'relay_online', text: 'GET THE RELAY BEACON ONLINE' },
    { until: 'act2', text: 'GO THROUGH THE MILL GATE' },
  ],
}
