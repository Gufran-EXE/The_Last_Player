import type { Effect } from '@/game/world/types'

/**
 * In-game chat. PLAYER_13 speaks lowercase, short, and asks more than it tells (narrative.md section 7).
 * It only ever refers to the typed handle and to choices made in this game. Text may use {handle}.
 */

export const P13 = 'PLAYER_13'
export const SYSTEM = 'SERVER'

export interface ChatLine {
  from: string
  text: string
  /** Wait before this line, in ms. */
  delayMs: number
}

export interface ChatOutcome {
  decision?: { id: string; choice: string }
  effects?: Effect[]
  reply?: ChatLine[]
}

export interface ChatChoice extends ChatOutcome {
  label: string
}

export interface ChatScript {
  id: string
  lines: ChatLine[]
  choices?: ChatChoice[]
  /** A visible timer. When it runs out, `ignored` happens. */
  timeoutMs?: number
  ignored?: ChatOutcome
}

const p = (text: string, delayMs = 1400): ChatLine => ({ from: P13, text, delayMs })
const s = (text: string, delayMs = 600): ChatLine => ({ from: SYSTEM, text, delayMs })

const LIST: ChatScript[] = [
  {
    id: 'a1_hello',
    lines: [p('you came in.', 2500), p("it's so dark out here. sorry."), p('can you see me?', 1800)],
    timeoutMs: 12_000,
    choices: [
      {
        label: 'yes.',
        decision: { id: 'D_ANSWER_13', choice: 'yes' },
        effects: [{ t: 'axis', axis: 'trust', delta: 1 }],
        reply: [p("good. don't look away.")],
      },
      {
        label: 'who are you?',
        decision: { id: 'D_ANSWER_13', choice: 'asked' },
        effects: [{ t: 'axis', axis: 'curiosity', delta: 1 }],
        reply: [p("i'm the one who stayed."), p('do i know you?', 2200)],
      },
    ],
    ignored: {
      decision: { id: 'D_ANSWER_13', choice: 'ignored' },
      effects: [{ t: 'axis', axis: 'trust', delta: -1 }],
      reply: [p("that's okay. i'm used to quiet.")],
    },
  },
  {
    id: 'a1_name',
    lines: [p('can i ask something.', 2000), p("what's your name? the real one.")],
    choices: [
      {
        label: '{handle}',
        decision: { id: 'D_GIVE_NAME', choice: 'real' },
        effects: [{ t: 'axis', axis: 'trust', delta: 1 }],
        reply: [p('{handle}.'), p('i knew that. why did i know that.', 2000)],
      },
      {
        label: 'GUEST.',
        decision: { id: 'D_GIVE_NAME', choice: 'fake' },
        effects: [{ t: 'axis', axis: 'trust', delta: -1 }],
        reply: [p("that's not it."), p('but okay. for now.', 1600)],
      },
    ],
  },
  {
    id: 'a1_hide',
    lines: [p('do you hear that?', 1500), p("you should hide. there's a cabinet in the old shed.", 1800)],
  },
  {
    id: 'a1_relay',
    lines: [s('RELAY BEACON NORTH: ONLINE'), p('the gate is open.', 2000), p("i can't go in there. i'm not allowed.", 1800)],
  },
  {
    id: 'a2_enter',
    lines: [p("it's warmer in here.", 2500), p('everyone used to sit in this room. i remember chairs.')],
  },
  {
    id: 'a2_light',
    lines: [p('the lights will show you the way to the lift.', 1800), p('follow them?')],
    choices: [
      {
        label: 'okay. show me.',
        decision: { id: 'D_FOLLOW_LIGHT', choice: 'follow' },
        effects: [{ t: 'axis', axis: 'trust', delta: 1 }],
        reply: [p('good. stay where i can see you.')],
      },
      {
        label: "i'll find my own way.",
        decision: { id: 'D_FOLLOW_LIGHT', choice: 'own' },
        effects: [{ t: 'axis', axis: 'trust', delta: -1 }],
        reply: [p('you always do.')],
      },
    ],
  },
  {
    id: 'a2_tape',
    lines: [s('TAPE INSERTED: MARA_FINAL.WAV (04:12)'), s('PLAYBACK READY')],
    choices: [
      {
        label: 'listen to all of it.',
        decision: { id: 'D_TAPE_HEARD', choice: 'full' },
        effects: [
          { t: 'axis', axis: 'empathy', delta: 1 },
          { t: 'item', id: 'mara_key' },
          { t: 'clue', id: 'c_mara_tape' },
        ],
        reply: [p('she sounded so tired.', 4000)],
      },
      {
        label: 'stop the tape.',
        decision: { id: 'D_TAPE_HEARD', choice: 'stopped' },
        effects: [
          { t: 'item', id: 'mara_key' },
          { t: 'clue', id: 'c_mara_tape' },
        ],
        reply: [p("you don't want to hear her?", 3000), p('okay.')],
      },
    ],
  },
  {
    id: 'a2_chase',
    lines: [p('you read it.', 900), p('you know what i am now.', 1200), p("don't hide. you're so loud when you hide.", 1500)],
  },
  {
    id: 'a2_survived',
    lines: [p("you're fast.", 2500), p('faster than last time.', 1600), s('LIFT: STANDBY')],
  },
  {
    id: 'a3_enter',
    lines: [s('MAP: DL_UNDERLEVEL (UNRELEASED)'), p('this map was never finished.', 2500), p('neither was i.', 1800)],
  },
  {
    id: 'a3_loop',
    lines: [p('you always check the left door first.', 1200), p('you came back. you always come back.', 1800)],
  },
  {
    id: 'a3_ghosts',
    lines: [s('4 GHOST SESSIONS DETECTED'), p("they're still playing. they don't know.", 1800), p('do you want to let them go?', 1800)],
    choices: [
      {
        label: 'let them go.',
        decision: { id: 'D_SPARE_GHOSTS', choice: 'free' },
        effects: [
          { t: 'axis', axis: 'empathy', delta: 1 },
          { t: 'flag', key: 'ghosts_free' },
        ],
        reply: [p('then go to each of them. say goodbye.', 1500)],
      },
      {
        label: 'leave them.',
        decision: { id: 'D_SPARE_GHOSTS', choice: 'leave' },
        effects: [{ t: 'axis', axis: 'empathy', delta: -1 }],
        reply: [p("okay. i'll keep them company.", 1500)],
      },
    ],
  },
  {
    id: 'a3_freed',
    lines: [s('GHOST SESSIONS: 0'), p("it's so quiet now.", 2200), p('thank you. i think.', 1600)],
  },
  {
    id: 'a3_you',
    lines: [p('you see it now.', 1500), p('you were slot 13.', 1800), p('you were always slot 13.', 2200)],
  },
  {
    id: 'a3_console',
    lines: [p("it's your chair.", 2000), p('it has been warm the whole time.', 1800), p('please choose carefully, {handle}.', 2400)],
  },
]

export const CHAT_SCRIPTS: Readonly<Record<string, ChatScript>> = Object.fromEntries(LIST.map((c) => [c.id, c]))
export const CHAT_SCRIPT_LIST: readonly ChatScript[] = LIST
