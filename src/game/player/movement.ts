import { NOISE_RADIUS, PLAYER, STAMINA } from '@/game/core/constants'

/** Pure movement rules (game-rules.md section 1). */

export interface MoveIntent {
  /** -1 back, +1 forward. */
  forward: number
  /** -1 left, +1 right. */
  strafe: number
  sprint: boolean
  crouched: boolean
}

export interface StaminaState {
  stamina: number
  exhausted: boolean
  delay: number
}

export function canSprint(s: StaminaState, intent: MoveIntent): boolean {
  return intent.sprint && !intent.crouched && !s.exhausted && intent.forward > 0
}

export function moveSpeed(intent: MoveIntent, sprinting: boolean): number {
  const base = intent.crouched ? PLAYER.crouchSpeed : sprinting ? PLAYER.sprintSpeed : PLAYER.walkSpeed
  return intent.forward < 0 ? base * PLAYER.backwardMultiplier : base
}

/** World-space velocity for an intent at a yaw (yaw 0 faces -Z). */
export function velocity(intent: MoveIntent, yaw: number, speed: number): [number, number] {
  const fx = -Math.sin(yaw)
  const fz = -Math.cos(yaw)
  const rx = Math.cos(yaw)
  const rz = -Math.sin(yaw)
  let vx = fx * intent.forward + rx * intent.strafe
  let vz = fz * intent.forward + rz * intent.strafe
  const len = Math.hypot(vx, vz)
  if (len < 1e-6) return [0, 0]
  vx = (vx / len) * speed
  vz = (vz / len) * speed
  return [vx, vz]
}

export function stepStamina(s: StaminaState, sprinting: boolean, dt: number): StaminaState {
  if (sprinting) {
    const stamina = Math.max(0, s.stamina - STAMINA.drainPerSec * dt)
    return { stamina, exhausted: stamina < STAMINA.exhaustedBelow, delay: STAMINA.recoverDelaySec }
  }
  if (s.delay > 0) return { ...s, delay: Math.max(0, s.delay - dt) }
  const stamina = Math.min(STAMINA.max, s.stamina + STAMINA.recoverPerSec * dt)
  const exhausted = s.exhausted && stamina < STAMINA.recoveredAbove
  return { stamina, exhausted, delay: 0 }
}

export function noiseRadius(moving: boolean, crouched: boolean, sprinting: boolean): number {
  if (!moving) return NOISE_RADIUS.still
  if (crouched) return NOISE_RADIUS.crouch
  return sprinting ? NOISE_RADIUS.sprint : NOISE_RADIUS.walk
}
