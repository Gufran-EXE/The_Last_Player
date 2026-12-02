import { wallX, wallZ } from '@/game/world/geometry'
import type { Box, ZoneDef } from '@/game/world/types'

/** Act II: the studio's server annex. Lobby, offices, lockers, the server hall, and the lift down. */

const WALL = { color: '#1a1d1a' }
const RACK = '#101410'

const racks: Box[] = [7, 11].flatMap((x) =>
  [-11, -6.5, -2, 9.5].map((z) => ({ pos: [x, 1.1, z], size: [1, 2.2, 3], color: RACK, emissive: '#06120a' }) as Box),
)

/** Red emergency strips along the corridor floor. Decoration only. */
const strips: Box[] = [-2.75, 2.75].map((x) => ({
  pos: [x, 0.03, -2],
  size: [0.08, 0.04, 30],
  color: '#8a1018',
  emissive: '#8a1018',
  solid: false,
}))

const boxes: Box[] = [
  // Outer shell.
  ...wallX(24, -14, 14, [], WALL),
  ...wallX(-26, -14, 14, [], WALL),
  ...wallZ(-14, -26, 24, [], WALL),
  ...wallZ(14, -26, 24, [], WALL),
  // Lobby back wall, open in the middle to the corridor.
  ...wallX(14, -14, -3, [], WALL),
  ...wallX(14, 3, 14, [], WALL),
  // Corridor walls with doors: office (z 6-8), lockers (z -7..-5), server hall (z 4-6).
  ...wallZ(-3, -14, 14, [
    [6, 8],
    [-7, -5],
  ], WALL),
  ...wallZ(3, -14, 14, [[4, 6]], WALL),
  { pos: [3, 1.6, 5], size: [0.3, 3.2, 2], color: '#2a2216', goneWhen: 'door_server_open' },
  // Office and locker room divider; rooms' far walls.
  ...wallX(0, -14, -3, [], WALL),
  ...wallX(-14, -14, -3, [], WALL),
  ...wallX(-14, 3, 14, [], WALL),
  // Lift doors.
  { pos: [0, 1.6, -25.6], size: [2.6, 3.2, 0.3], color: '#3a3d38', emissive: '#050605' },
  // Office desks.
  { pos: [-9, 0.45, 10], size: [2, 0.9, 1], color: '#262219' },
  { pos: [-8, 0.45, 3], size: [2, 0.9, 1], color: '#262219' },
  // Cardboard cut-outs of player avatars, in a row. Not solid; they wobble when you pass.
  { pos: [-12.6, 0.9, 6], size: [0.05, 1.8, 0.6], color: '#4a4c43', solid: false },
  { pos: [-12.6, 0.9, 7.2], size: [0.05, 1.8, 0.6], color: '#4a4c43', solid: false },
  { pos: [-12.6, 0.9, 8.4], size: [0.05, 1.8, 0.6], color: '#4a4c43', solid: false },
  // Locker room bench.
  { pos: [-8, 0.45, -11], size: [2.5, 0.9, 0.8], color: '#262219' },
  // Server hall.
  ...racks,
  { pos: [12.8, 0.5, 4.5], size: [1, 1, 1.4], color: '#202420' },
  // Lamps.
  { pos: [0, 3.15, 19], size: [1.6, 0.08, 0.3], color: '#b88a2a', emissive: '#b88a2a', solid: false },
  ...strips,
]

export const STATION_NINE: ZoneDef = {
  id: 'stationNine',
  act: 2,
  title: 'STATION NINE',
  subtitle: 'ACT II',
  fog: { color: '#0b0c0b', density: 0.04 },
  sky: '#0b0c0b',
  ambient: { color: '#9aa096', intensity: 0.32 },
  floorColor: '#141614',
  spawn: { pos: [0, 21.5], yaw: 0 },
  bounds: { minX: -14, maxX: 14, minZ: -26, maxZ: 24 },
  boxes,
  lights: [
    { pos: [0, 3, 19], color: '#b88a2a', intensity: 6, distance: 13 },
    { pos: [0, 2.8, -6], color: '#c01a26', intensity: 4, distance: 15, flicker: true },
    { pos: [8.5, 3, 1], color: '#8fd69a', intensity: 3.5, distance: 14, flicker: true },
  ],
  interactables: [
    {
      id: 's_poster',
      kind: 'read',
      verb: 'READ',
      label: 'FADED POSTER',
      pos: [-8, 1.7, 23.7],
      model: 'poster',
      effects: [{ t: 'clue', id: 'c_poster' }],
    },
    {
      id: 's_battery',
      kind: 'pickup',
      verb: 'TAKE',
      label: 'BATTERY',
      pos: [10, 0.25, 20],
      model: 'battery',
      once: true,
      effects: [{ t: 'battery' }],
    },
    {
      id: 's_okafor',
      kind: 'read',
      verb: 'READ',
      label: 'RESEARCH LOG',
      pos: [-9, 0.95, 10],
      model: 'note',
      effects: [{ t: 'clue', id: 'c_okafor_log' }],
    },
    {
      id: 's_keycard',
      kind: 'pickup',
      verb: 'TAKE',
      label: 'KEYCARD',
      pos: [-8, 0.95, 3],
      model: 'keycard',
      once: true,
      effects: [
        { t: 'item', id: 'keycard' },
        { t: 'chat', id: 'a2_light' },
      ],
    },
    {
      id: 's_tape',
      kind: 'talk',
      verb: 'PLAY',
      label: 'TAPE RECORDER',
      pos: [-8, 0.95, -11],
      model: 'tape',
      once: true,
      effects: [{ t: 'chat', id: 'a2_tape' }],
    },
    {
      id: 's_mara_note',
      kind: 'read',
      verb: 'READ',
      label: 'NOTE ON THE LOCKERS',
      pos: [-5, 1.5, -13.7],
      model: 'note',
      effects: [{ t: 'clue', id: 'c_mara_note' }],
    },
    {
      id: 's_locker_a',
      kind: 'hide',
      verb: 'HIDE',
      label: 'LOCKER',
      pos: [-13.3, 1, -3.5],
      rot: -Math.PI / 2,
      model: 'locker',
      effects: [{ t: 'hide' }],
    },
    {
      id: 's_locker_b',
      kind: 'hide',
      verb: 'HIDE',
      label: 'LOCKER',
      pos: [-13.3, 1, -9],
      rot: -Math.PI / 2,
      model: 'locker',
      effects: [{ t: 'hide' }],
    },
    {
      id: 's_server_door',
      kind: 'use',
      verb: 'SWIPE',
      label: 'SERVER HALL DOOR',
      pos: [2.75, 1.3, 5],
      model: 'panel',
      once: true,
      requires: { items: ['keycard'] },
      lockedHint: 'KEYCARD REQUIRED.',
      effects: [
        { t: 'flag', key: 'door_server_open' },
        { t: 'sound', id: 'ui.click' },
        { t: 'noise', radius: 8 },
        { t: 'notice', text: 'DOOR UNLOCKED' },
        { t: 'checkpoint' },
      ],
    },
    {
      id: 's_server_log',
      kind: 'read',
      verb: 'READ',
      label: 'SERVER CONSOLE',
      pos: [12.8, 1.15, 4.5],
      model: 'terminal',
      rot: Math.PI / 2,
      effects: [
        { t: 'clue', id: 'c_server_log' },
        { t: 'flag', key: 'chase_started' },
        { t: 'chat', id: 'a2_chase' },
        { t: 'entity', command: 'hunt' },
      ],
    },
    {
      id: 's_cabinet',
      kind: 'hide',
      verb: 'HIDE',
      label: 'CABLE CABINET',
      pos: [13.3, 1, 12],
      rot: Math.PI / 2,
      model: 'locker',
      effects: [{ t: 'hide' }],
    },
    {
      id: 's_lift',
      kind: 'puzzle',
      verb: 'USE',
      label: 'LIFT PANEL',
      pos: [2.6, 1.4, -24.8],
      model: 'panel',
      requires: { flags: ['first_chase_survived'] },
      lockedHint: 'LIFT LOCKED. SERVER HALL ACTIVITY DETECTED. CHECK THE SERVER LOG.',
      effects: [{ t: 'puzzle', id: 'elevator_code' }],
    },
  ],
  watchPoints: [
    [0, 10],
    [0, -12],
    [-9, 18],
    [9, 18],
    [8.5, -12.5],
    [-9, 7],
    [-9, -8],
    [12.5, 12],
    [5, -4],
  ],
  ambience: 'amb.station',
  onEnter: [{ t: 'chat', id: 'a2_enter' }],
  objectives: [
    { until: 'clue_c_okafor_log', text: 'SEARCH THE STUDIO OFFICES' },
    { until: 'door_server_open', text: 'FIND A WAY INTO THE SERVER HALL' },
    { until: 'clue_c_server_log', text: 'READ THE SERVER LOG' },
    { until: 'first_chase_survived', text: 'SURVIVE' },
    { until: 'act3', text: 'TAKE THE LIFT DOWN' },
  ],
}
