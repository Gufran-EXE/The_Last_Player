import type { Effect } from '@/game/world/types'

/** Puzzle definitions. Every answer is found in-game (game-rules.md section 5). */

export type PuzzleId = 'relay_freq' | 'elevator_code' | 'admin_terminal'

interface PuzzleBase {
  id: PuzzleId
  title: string
  onSolve: Effect[]
  /** Three tiers: a nudge, the clue to look for, the answer path. */
  hints: readonly [string, string, string]
}

export interface FrequencyPuzzle extends PuzzleBase {
  type: 'frequency'
  min: number
  max: number
  step: number
  target: number
  tolerance: number
  /** What the radio says when tuned in. */
  transmission: string
}

export interface CodePuzzle extends PuzzleBase {
  type: 'code'
  code: string
}

export interface TerminalFile {
  body: string
  effects?: Effect[]
}

export interface TerminalPuzzle extends PuzzleBase {
  type: 'terminal'
  files: Readonly<Record<string, TerminalFile>>
  sessionId: string
}

export type PuzzleDef = FrequencyPuzzle | CodePuzzle | TerminalPuzzle

export const PUZZLES: Readonly<Record<PuzzleId, PuzzleDef>> = {
  relay_freq: {
    id: 'relay_freq',
    type: 'frequency',
    title: 'RELAY BEACON NORTH: TUNER',
    min: 30,
    max: 50,
    step: 0.1,
    target: 40.7,
    tolerance: 0.15,
    transmission: 'warden relay north... keep a seat for everyone... slot thirteen... keep a seat...',
    onSolve: [
      { t: 'flag', key: 'relay_online' },
      { t: 'notice', text: 'RELAY ONLINE. THE MILL GATE HAS POWER.' },
      { t: 'chat', id: 'a1_relay' },
      { t: 'entity', command: 'retreat' },
      { t: 'checkpoint' },
    ],
    hints: [
      'Somebody tuned this relay before you. Look around the beacon.',
      "Wren left a note about the needle. Check the journal's logs.",
      'The note says 40-point-something. Tune slowly past 40.',
    ],
  },
  elevator_code: {
    id: 'elevator_code',
    type: 'code',
    title: 'LIFT B: ACCESS CODE',
    code: '0247',
    onSolve: [
      { t: 'notice', text: 'LIFT B: DESCENDING' },
      { t: 'zone', zone: 'underlevel' },
    ],
    hints: [
      'Mara set the code. She left a note in the locker room.',
      'The minute everything went quiet is in the server log.',
      'Find when slots 01-12 disconnected. Drop the colon.',
    ],
  },
  admin_terminal: {
    id: 'admin_terminal',
    type: 'terminal',
    title: 'SERVER-04 ADMIN',
    sessionId: 'S04-13',
    files: {
      'readme.txt': {
        body: 'UNDERLEVEL ARCHIVE TERMINAL\nsessions are listed in sessions.log\nto attach a session to the console: connect <session id>',
      },
      'sessions.log': {
        body: '{SESSION_LOG}',
        effects: [{ t: 'clue', id: 'c_session_log' }],
      },
      'mvoss.txt': {
        body: "if you got this far: connect the guest session. not mine. theirs.\nthe console only opens for slot 13.\n- M",
      },
    },
    onSolve: [
      { t: 'flag', key: 'console_access' },
      { t: 'notice', text: 'SESSION S04-13 ATTACHED. CONSOLE ROOM UNLOCKED.' },
      { t: 'chat', id: 'a3_you' },
      { t: 'checkpoint' },
    ],
    hints: [
      'Type help to see what this terminal can do.',
      'One of the files lists sessions. Read it.',
      'The guest session has an id. Connect to it.',
    ],
  },
}
