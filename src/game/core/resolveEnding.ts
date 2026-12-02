import { CLUES } from '@/data/clues'
import type { EndingId, EvidenceTag } from '@/types/game'

/** The ending resolver (game-rules.md section 10). Pure. */

export const RELEASE_EVIDENCE: readonly EvidenceTag[] = ['E_ORIGIN', 'E_SLOT13', 'E_TESTER', 'E_YOU', 'E_RELEASE_KEY']
export const RELEASE_EMPATHY = 2
export const CONSOLE_CATCH_LIMIT = 3

export type ConsoleCommand = 'RELEASE' | 'REPLACE' | 'DISCONNECT'

export interface EndingInput {
  command: ConsoleCommand | null
  evidence: ReadonlySet<EvidenceTag>
  empathy: number
  trust: number
  consoleCatches: number
}

export type EndingResult =
  | { ok: true; ending: EndingId }
  | { ok: false; missing: EvidenceTag[]; empathyShort: boolean }

export function resolveEnding(i: EndingInput): EndingResult {
  if (i.consoleCatches >= CONSOLE_CATCH_LIMIT && i.trust >= 2) return { ok: true, ending: 'END_REPLACE' }
  switch (i.command) {
    case 'REPLACE':
      return { ok: true, ending: 'END_REPLACE' }
    case 'DISCONNECT':
      return { ok: true, ending: 'END_DISCONNECT' }
    case 'RELEASE': {
      const missing = RELEASE_EVIDENCE.filter((tag) => !i.evidence.has(tag))
      const empathyShort = i.empathy < RELEASE_EMPATHY
      if (missing.length > 0 || empathyShort) return { ok: false, missing, empathyShort }
      return { ok: true, ending: 'END_RELEASE' }
    }
    default:
      return { ok: false, missing: [], empathyShort: false }
  }
}

/** Evidence tags carried by the clues the player has collected. */
export function evidenceFrom(collected: Iterable<string>): Set<EvidenceTag> {
  const out = new Set<EvidenceTag>()
  for (const id of collected) {
    const tag = CLUES[id]?.evidence
    if (tag) out.add(tag)
  }
  return out
}

/** Vague descriptions for missing keys. The console never spells out the solution. */
export const EVIDENCE_HINTS: Readonly<Record<EvidenceTag, string>> = {
  E_SHUTDOWN: 'why the server was stopped',
  E_ORIGIN: 'where the thirteenth came from',
  E_SLOT13: 'who reserved the seat',
  E_TESTER: 'what is left of the twelve',
  E_YOU: 'whose seat it is',
  E_RELEASE_KEY: "the engineer's key",
}
