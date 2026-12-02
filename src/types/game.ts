export type ZoneId = 'hollow' | 'stationNine' | 'underlevel'

/** 0 = lobby/prologue, 1 = The Hollow, 2 = Station Nine, 3 = Underlevel. */
export type ActId = 0 | 1 | 2 | 3

export type Vec3 = readonly [x: number, y: number, z: number]

export type FlagValue = boolean | number | string

export type EvidenceTag =
  | 'E_ORIGIN'
  | 'E_SHUTDOWN'
  | 'E_SLOT13'
  | 'E_TESTER'
  | 'E_YOU'
  | 'E_RELEASE_KEY'

export type EndingId = 'END_RELEASE' | 'END_REPLACE' | 'END_DISCONNECT'

export type Mood = 'friendly' | 'confused' | 'threatening' | 'familiar'

export type EntityState =
  | 'Dormant'
  | 'Unseen'
  | 'Watching'
  | 'Stalking'
  | 'Hunting'
  | 'Searching'
  | 'Retreating'

export type Quality = 'low' | 'medium' | 'high'

export interface Checkpoint {
  id: string
  zone: ZoneId
  position: Vec3
}

export interface DecisionRecord {
  choice: string
  act: ActId
}

export interface Axes {
  trust: number
  empathy: number
  curiosity: number
  fear: number
}
