export interface RosterEntry {
  handle: string
  /** In-fiction last-seen stamp. Never a real date. */
  lastSeen: string
  /** Their last chat line on Server 04 (narrative.md section 8). */
  tagline: string
}

const LAST_SEEN = '2004-11-13 02:47'

const TWELVE: readonly (readonly [handle: string, tagline: string])[] = [
  ['NIGHTJAR', 'check on everyone first.'],
  ['RUNTIME', 'skip the cutscene, trust me.'],
  ['LONGHAUL', "i'll be there in ten."],
  ['MOTHBOX', 'listen, did you hear that?'],
  ['CROWBAR_JO', 'give it a good kick.'],
  ['PENNYWISER', "it's free, so it's good."],
  ['SALTLINE', 'the light goes round.'],
  ['KILOBYTE', 'can we play one more.'],
  ['STATIC_WREN', 'tune it slow.'],
  ['OLD_GOLD', 'log everything.'],
  ['VANTA', 'rules exist for a reason.'],
  ['PAPER_SAINT', 'somebody should remember.'],
]

/** The Twelve: the last registered testers of Server 04. Slot i (1-based) was theirs. */
export const THE_TWELVE: readonly RosterEntry[] = TWELVE.map(([handle, tagline]) => ({
  handle,
  tagline,
  lastSeen: LAST_SEEN,
}))
