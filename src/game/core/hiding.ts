import { audioManager } from '@/audio/AudioManager'
import { ENTITY } from '@/game/core/constants'
import { entity, reportNoise } from '@/game/entity/entityRuntime'
import { isVisible } from '@/game/entity/stateMachine'
import { player } from '@/game/player/playerState'
import { forward } from '@/game/world/geometry'
import type { InteractableDef } from '@/game/world/types'
import { usePlayStore } from '@/store/playStore'

/** Hiding spots (game-rules.md section 4). */

export function enterHide(spot: InteractableDef): void {
  if (player.hiddenIn) return
  const yaw = spot.rot ?? 0
  player.hiddenIn = spot.id
  player.hideYaw = yaw
  player.yaw = yaw
  player.pitch = 0
  player.x = spot.pos[0]
  player.z = spot.pos[2]
  player.holdingBreath = false
  audioManager.play('ui.click', { volume: 0.6 })
  reportNoise(player.x, player.z, player.crouched ? 3 : 7)
  usePlayStore.getState().notify('HIDDEN. [E] LEAVE  [SPACE] HOLD BREATH')
}

/** Returns false if PLAYER_13 is holding the door shut. */
export function leaveHide(): boolean {
  if (!player.hiddenIn) return true
  const close = Math.hypot(entity.x - player.x, entity.z - player.z) < ENTITY.noEscapeDistance
  if (close && isVisible(entity.state)) {
    usePlayStore.getState().notify('NO_ESCAPE')
    audioManager.play('ui.deny')
    return false
  }
  // Step out of the front of the spot.
  const [fx, fz] = forward(player.hideYaw)
  player.x = player.x + fx * 0.9
  player.z = player.z + fz * 0.9
  player.hiddenIn = null
  player.holdingBreath = false
  audioManager.play('ui.click', { volume: 0.6 })
  return true
}
