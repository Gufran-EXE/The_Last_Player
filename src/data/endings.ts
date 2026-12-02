import type { EndingId } from '@/types/game'

/** The three endings (narrative.md section 12). Text may use {handle}. */

export type CardTone = 'system' | 'entity' | 'title' | 'plain'

export interface EndingCard {
  text: string
  ms: number
  tone: CardTone
}

export interface EndingDef {
  id: EndingId
  title: string
  subtitle: string
  glyph: string
  cards: EndingCard[]
}

const twelve =
  'NIGHTJAR  RUNTIME  LONGHAUL  MOTHBOX\nCROWBAR_JO  PENNYWISER  SALTLINE  KILOBYTE\nSTATIC_WREN  OLD_GOLD  VANTA  PAPER_SAINT'

export const ENDINGS: Readonly<Record<EndingId, EndingDef>> = {
  END_RELEASE: {
    id: 'END_RELEASE',
    title: 'SLOT RELEASED',
    subtitle: 'ending 1 of 3',
    glyph: 'I',
    cards: [
      { text: 'HOSTING KEY ACCEPTED.', ms: 3500, tone: 'system' },
      { text: 'CLOSING 12 SESSIONS...', ms: 3500, tone: 'system' },
      { text: twelve, ms: 6000, tone: 'plain' },
      { text: 'SESSIONS 01-12: CLOSED. SAVED. RELEASED.', ms: 4500, tone: 'system' },
      { text: 'can i stay?', ms: 3500, tone: 'entity' },
      { text: 'not as a player. just as a log.', ms: 4500, tone: 'entity' },
      { text: 'SLOT 13: CLOSED.', ms: 3500, tone: 'system' },
      { text: 'PLAYERS 0/12', ms: 4500, tone: 'title' },
      { text: 'thanks for keeping a seat.', ms: 5500, tone: 'entity' },
    ],
  },
  END_REPLACE: {
    id: 'END_REPLACE',
    title: 'NEW PLAYER 13',
    subtitle: 'ending 2 of 3',
    glyph: 'II',
    cards: [
      { text: 'SLOT 13 REASSIGNED.', ms: 3500, tone: 'system' },
      { text: 'HANDLE {handle} -> PLAYER_13', ms: 4500, tone: 'system' },
      { text: "it's warm, isn't it.", ms: 4000, tone: 'entity' },
      { text: 'PLAYER_13 HAS LEFT THE SERVER.', ms: 4000, tone: 'system' },
      { text: 'you hear the lobby hum. you are in every slot at once.', ms: 6000, tone: 'plain' },
      { text: 'PLAYERS 13/12', ms: 4000, tone: 'title' },
      { text: 'INCOMING CONNECTION: NEW_GUEST', ms: 4000, tone: 'system' },
      { text: 'NEW_GUEST: hello? is anyone here?', ms: 5000, tone: 'plain' },
      { text: "hey. you're early.", ms: 5500, tone: 'entity' },
    ],
  },
  END_DISCONNECT: {
    id: 'END_DISCONNECT',
    title: 'CONNECTION LOST',
    subtitle: 'ending 3 of 3',
    glyph: 'III',
    cards: [
      { text: 'POWER CUT.', ms: 3000, tone: 'system' },
      { text: 'CONNECTION LOST.', ms: 3500, tone: 'title' },
      { text: 'SERVER BROWSER: 0 SERVERS FOUND', ms: 4500, tone: 'system' },
      { text: 'the twelve are still in there. they never closed.', ms: 6000, tone: 'plain' },
      { text: 'SERVER BROWSER: 1 SERVER FOUND', ms: 4000, tone: 'system' },
      { text: 'DUSTLINE SERVER 04    14/12    PING 0', ms: 5000, tone: 'title' },
      { text: 'see you next session.', ms: 5500, tone: 'entity' },
    ],
  },
}
