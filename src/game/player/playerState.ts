import { FLASHLIGHT, STAMINA } from '@/game/core/constants'

/**
 * Per-frame player state. A plain mutable object, never a React store (tech.md section 5):
 * the 3D loop writes it every frame and the HUD reads a 4 Hz copy from the play store.
 */
export const player = {
  x: 0,
  z: 0,
  yaw: 0,
  pitch: 0,
  crouched: false,
  stamina: STAMINA.max as number,
  exhausted: false,
  staminaDelay: 0,
  battery: FLASHLIGHT.max as number,
  flashlightOn: true,
  moving: false,
  sprinting: false,
  bobPhase: 0,
  /** Id of the hiding spot the player is in, or null. */
  hiddenIn: null as string | null,
  hideYaw: 0,
  holdingBreath: false,
  breath: 0,
  breathCooldown: 0,
}

export function placePlayer(x: number, z: number, yaw: number): void {
  player.x = x
  player.z = z
  player.yaw = yaw
  player.pitch = 0
  player.hiddenIn = null
  player.holdingBreath = false
  player.moving = false
  player.sprinting = false
}

export function resetPlayerVitals(): void {
  player.stamina = STAMINA.max
  player.exhausted = false
  player.staminaDelay = 0
  player.battery = FLASHLIGHT.max
  player.flashlightOn = true
  player.crouched = false
  player.breath = 0
  player.breathCooldown = 0
}
