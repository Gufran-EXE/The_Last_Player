import type { EvidenceTag, ZoneId } from '@/types/game'
import { THE_TWELVE } from './roster'

/**
 * Every collectable clue. Fictional content (narrative.md). Bodies may contain placeholders that
 * are filled at read time from the player's own run: {handle} {answer} {name} {light} {tape} {ghosts}.
 */

export type ClueKind = 'email' | 'note' | 'log' | 'tape' | 'record'

export interface ClueDef {
  id: string
  kind: ClueKind
  title: string
  /** In-fiction date. Never the real date. */
  date: string
  zone: ZoneId
  body: string
  evidence?: EvidenceTag
  /** Counts towards journal completion. */
  important?: boolean
}

const roster = THE_TWELVE.map((p, i) => `SLOT ${String(i + 1).padStart(2, '0')}  ${p.handle}`).join('\n')

const LIST: ClueDef[] = [
  {
    id: 'c_ward_email',
    kind: 'email',
    title: 'Shutdown order',
    date: '2004-11-13 02:48',
    zone: 'hollow',
    evidence: 'E_SHUTDOWN',
    important: true,
    body: `FROM: e.ward@hollowlight.invalid
TO: all-staff@hollowlight.invalid
SENT: 2004-11-13 02:48

Pull Server 04. Now. Not a reboot, not a patch. Cut it.

Tell the community it's scheduled maintenance. Ruth has a statement ready. Use it word for word.

Nobody contacts the testers until we understand what happened to their sessions. Nobody.

Mara, if you're still in the annex, come up. Please.

- E

(sent from the car, sorry for typos)`,
  },
  {
    id: 'c_wren_note',
    kind: 'note',
    title: 'Relay tuning',
    date: '2004-11-12',
    zone: 'hollow',
    important: true,
    body: `North relay tuning: 40.7 on the dial.

Tune it slow. The needle sticks just past 40 and you'll think you lost it.

If Kai moves it to his speedrun channel AGAIN I am hiding his chair.

- Wren

p.s. if you hear voices on it, that's the voice relay bleeding through. probably.`,
  },
  {
    id: 'c_guest_list',
    kind: 'record',
    title: 'Final test roster',
    date: '2004-11-13 02:11',
    zone: 'hollow',
    important: true,
    body: `FINAL STRESS TEST - SERVER 04
SESSION START 02:11

${roster}

GUEST  {handle}
(no name on file. who signed this one in?)

[a coffee ring covers the bottom of the page]`,
  },
  {
    id: 'c_poster',
    kind: 'note',
    title: 'Lobby poster',
    date: '2003',
    zone: 'stationNine',
    body: `KEEP A SEAT FOR EVERYONE.
HOLLOWLIGHT INTERACTIVE

Someone has written underneath in marker:
"even the ones who left?"`,
  },
  {
    id: 'c_okafor_log',
    kind: 'log',
    title: 'Research log: FILL.D',
    date: '2004-11-09',
    zone: 'stationNine',
    evidence: 'E_ORIGIN',
    important: true,
    body: `RESEARCH LOG - DR. I. OKAFOR
2004-11-09

FILL.D now holds a population model for every regular on Server 04. When a slot empties, it fills it with someone who plays the way they played. Same routes. Same pauses. Same jokes in chat.

Today it filled a slot for a tester who was still online. It didn't wait for her to leave.

I told Elias this is how we keep the lights on for the community. I wrote that sentence in the grant.

I am less sure tonight. Third coffee. The machine is still warm.`,
  },
  {
    id: 'c_mara_tape',
    kind: 'tape',
    title: "Mara's final tape",
    date: '2004-11-13 02:44',
    zone: 'stationNine',
    evidence: 'E_RELEASE_KEY',
    important: true,
    body: `[TAPE: MARA_FINAL.WAV]

MARA: It's 02:44. Twelve on. Plus the guest. The filler is at ninety-eight percent and still climbing.
MARA: Elias wants me to pull the plug. If I do, twelve sessions stop mid-save. They never close.
MARA: [long pause]
MARA: I'm hiding the hosting key. It frees the slots properly. Closes them. Gently.
MARA: If you're hearing this, the key is on this reel. Take it to the console at the bottom of the cut map.
MARA: And whoever the guest is... I'm sorry. It kept asking for you by name.

[END OF TAPE]`,
  },
  {
    id: 'c_mara_note',
    kind: 'note',
    title: 'Note on the lockers',
    date: '2004-11-13',
    zone: 'stationNine',
    body: `The lift won't go down without the code.

I set it to the minute everything went quiet. It's in the server log. Four digits, no colon.

- M`,
  },
  {
    id: 'c_server_log',
    kind: 'record',
    title: 'Server 04 session log',
    date: '2004-11-13 02:47',
    zone: 'stationNine',
    evidence: 'E_SLOT13',
    important: true,
    body: `SERVER 04 / session.log

02:11:00  stress test started (12 + guest)
02:31:12  FILL.D population model: 12/12 complete
02:46:59  FILL.D population model: 13/12
02:47:00  slots 01-12 DISCONNECTED (reason: none)
02:47:00  sessions 01-12 not closed
02:47:01  slot 13 reserved
02:47:01    reserved by: SERVER
02:47:01    reserved for: [account 0x0D... record sealed]
02:48:10  shutdown requested (e.ward) ... IGNORED`,
  },
  {
    id: 'c_tester_data',
    kind: 'record',
    title: 'Residue index',
    date: '2004-11-13 02:47',
    zone: 'underlevel',
    evidence: 'E_TESTER',
    important: true,
    body: `ARCHIVE / RESIDUE.IDX

12 profiles found. Status: LOOPING.

Not players. Not people. What they left behind: routes, pauses, the way NIGHTJAR always checked on everyone first.

The sessions were never closed, so the map keeps them running. This corridor is their last match, on repeat.

NOTE (M.V.): the hosting key can close them properly. RELEASE, not DISCONNECT. Disconnect leaves them hanging.`,
  },
  {
    id: 'c_session_log',
    kind: 'record',
    title: 'Session S04-13',
    date: '2004-11-13 02:46',
    zone: 'underlevel',
    evidence: 'E_YOU',
    important: true,
    body: `SESSION S04-13 / GUEST / {handle}
logged 2004-11-13 02:46 (PREDICTED)

02:46  guest connects. walks the access road.
02:46  asked "can you see me?"      -> {answer}
02:46  asked for a name             -> {name}
02:46  offered the lights           -> {light}
02:46  mara's tape                  -> {tape}
02:46  the twelve                   -> {ghosts}

prediction accuracy: 100%
slot 13 reserved for: S04-13`,
  },
]

export const CLUES: Readonly<Record<string, ClueDef>> = Object.fromEntries(LIST.map((c) => [c.id, c]))
export const CLUE_LIST: readonly ClueDef[] = LIST
export const IMPORTANT_CLUES: readonly string[] = LIST.filter((c) => c.important).map((c) => c.id)

export const ITEM_NAMES: Readonly<Record<string, string>> = {
  keycard: 'SERVER HALL KEYCARD',
  mara_key: 'HOSTING KEY (TAPE REEL)',
}

export const KIND_LABEL: Readonly<Record<ClueKind, string>> = {
  email: 'EMAIL',
  note: 'NOTE',
  log: 'LOG',
  tape: 'TAPE',
  record: 'RECORD',
}
