import type { DecisionRecord } from '@/types/game'

/**
 * Fills placeholders in story text from this run only: the typed handle and in-game decisions.
 * Nothing about the real player is ever used (safety.md section 2).
 */

export interface TemplateContext {
  handle: string
  decisions: Readonly<Record<string, DecisionRecord>>
}

const DECISION_WORDS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  D_ANSWER_13: { yes: 'answered: yes', asked: 'asked who it was', ignored: 'said nothing' },
  D_GIVE_NAME: { real: 'gave the real handle', fake: 'lied' },
  D_FOLLOW_LIGHT: { follow: 'followed the lights', own: 'found its own way' },
  D_TAPE_HEARD: { full: 'listened to the end', stopped: 'stopped the tape' },
  D_SPARE_GHOSTS: { free: 'let them go', leave: 'left them' },
}

const KEYS: Readonly<Record<string, string>> = {
  answer: 'D_ANSWER_13',
  name: 'D_GIVE_NAME',
  light: 'D_FOLLOW_LIGHT',
  tape: 'D_TAPE_HEARD',
  ghosts: 'D_SPARE_GHOSTS',
}

export function describeDecision(id: string, ctx: TemplateContext): string {
  const choice = ctx.decisions[id]?.choice
  if (!choice) return 'pending (already logged)'
  return DECISION_WORDS[id]?.[choice] ?? choice
}

export function fillTemplate(text: string, ctx: TemplateContext): string {
  return text.replace(/\{(\w+)\}/g, (match, key: string) => {
    if (key === 'handle') return ctx.handle
    const decision = KEYS[key]
    return decision ? describeDecision(decision, ctx) : match
  })
}
