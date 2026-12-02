/** Gameplay numbers from game-rules.md. Units are metres and seconds. Never hard-code these elsewhere. */

export const PLAYER = {
  eyeHeight: 1.7,
  crouchEyeHeight: 1.0,
  radius: 0.3,
  walkSpeed: 2.4,
  sprintSpeed: 4.6,
  crouchSpeed: 1.2,
  backwardMultiplier: 0.8,
  pitchLimit: (85 * Math.PI) / 180,
  radiansPerPixel: 0.0022,
} as const

export const STAMINA = {
  max: 100,
  drainPerSec: 22,
  recoverPerSec: 14,
  recoverDelaySec: 1,
  exhaustedBelow: 10,
  recoveredAbove: 30,
} as const

export const FLASHLIGHT = { max: 100, drainPerSec: 0.9, batteryRestore: 40, lowBelow: 20 } as const

export const NOISE_RADIUS = { still: 0, crouch: 2, walk: 7, sprint: 14, door: 8 } as const

export const INTERACT = { range: 2.2, scanIntervalSec: 0.1, coneCos: Math.cos((28 * Math.PI) / 180) } as const

export const ENTITY = {
  sightRange: 18,
  sightRangeCrouched: 9,
  viewConeDeg: 100,
  lightRange: 30,
  proximity: 2,
  catchDistance: 0.9,
  touchDistance: 1.4,
  huntSpeed: 3.6,
  stalkSpeed: 1.2,
  searchSpeed: 1.8,
  loseSightSec: 4,
  searchSec: 12,
  stalkMaxSec: 40,
  retreatSec: 45,
  watchMinDist: 15,
  watchMaxDist: 30,
  watchVanishLookSec: 1.5,
  watchVanishNear: 8,
  watchMaxSec: 16,
  checkChance: 0.35,
  brainIntervalSec: 1 / 15,
  lookConeCos: Math.cos((12 * Math.PI) / 180),
  noEscapeDistance: 3,
} as const

export const DIRECTOR = {
  sightingGapSec: 25,
  huntGapSec: 60,
  act1SightingEverySec: 55,
  act3HuntEverySec: 120,
  assistGapMultiplier: 1.5,
} as const

export const SANITY = { catchLoss: 10, touchLoss: 5, sightingLoss: 2 } as const

export const HIDE = { breathMaxSec: 5, breathRecoverSec: 4, lookArc: 0.35 } as const

export const CATCH_ASSIST = { after: 3, speedMultiplier: 0.9 } as const
export const ASSIST_SPEED = 0.8
