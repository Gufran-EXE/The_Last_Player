import type { TerminalFile } from '@/data/puzzles'
import type { Effect } from '@/game/world/types'

/** Pure puzzle rules (game-rules.md section 5). */

export function isFrequencyLocked(value: number, target: number, tolerance: number): boolean {
  return Math.abs(value - target) <= tolerance + 1e-9
}

/** 0 = pure static, 1 = clear signal. */
export function signalStrength(value: number, target: number, spread = 3): number {
  return Math.max(0, Math.min(1, 1 - Math.abs(value - target) / spread))
}

export const CODE_MAX_TRIES = 5
export const CODE_LOCKOUT_MS = 20_000

export function checkCode(input: string, code: string): boolean {
  return input.length === code.length && input === code
}

export interface TerminalResult {
  output: string[]
  effects: Effect[]
  solved: boolean
  clear?: boolean
}

const HELP = [
  'commands:',
  '  help            this list',
  '  ls              list files',
  '  read <file>     print a file',
  '  connect <id>    attach a session to the console',
  '  clear           clear the screen',
]

/** Runs one line on the fictional terminal. It reads only the in-game files passed in. */
export function runTerminalCommand(
  line: string,
  files: Readonly<Record<string, TerminalFile>>,
  sessionId: string,
): TerminalResult {
  const [rawCmd = '', ...args] = line.trim().split(/\s+/)
  const cmd = rawCmd.toLowerCase()
  const arg = args.join(' ')
  const none: TerminalResult = { output: [], effects: [], solved: false }

  switch (cmd) {
    case '':
      return none
    case 'help':
      return { ...none, output: HELP }
    case 'ls':
      return { ...none, output: Object.keys(files) }
    case 'read':
    case 'cat': {
      if (!arg) return { ...none, output: ['usage: read <file>'] }
      const file = files[arg.toLowerCase()]
      if (!file) return { ...none, output: [`read: ${arg}: no such file`] }
      return { output: file.body.split('\n'), effects: file.effects ?? [], solved: false }
    }
    case 'login':
      return { ...none, output: ['LOGIN IS DISABLED ON THIS TERMINAL.', 'this terminal never asks for a password.', 'use: connect <session id>'] }
    case 'connect': {
      if (!arg) return { ...none, output: ['usage: connect <session id>'] }
      if (arg.toUpperCase() !== sessionId.toUpperCase()) return { ...none, output: [`connect: ${arg}: no such session`] }
      return { output: [`attaching ${sessionId}...`, 'SESSION ATTACHED. CONSOLE ROOM UNLOCKED.'], effects: [], solved: true }
    }
    case 'clear':
      return { ...none, clear: true }
    default:
      return { ...none, output: [`${rawCmd}: unknown command. type help.`] }
  }
}

/**
 * Looks like someone typing a real password (letters and digits, no spaces, not a command).
 * The terminal then reminds them it never needs one (safety.md section 2).
 */
export function looksLikePassword(input: string): boolean {
  const s = input.trim()
  if (s.length < 8 || /\s/.test(s)) return false
  if (/^(help|ls|clear|read|connect|login|cat)$/i.test(s)) return false
  return /[a-z]/i.test(s) && /\d/.test(s) && !/^s04-/i.test(s)
}
