import { ZONES } from '@/data/zones'
import { placePlayer, player } from '@/game/player/playerState'
import { useGameStore } from '@/store/gameStore'
import { usePlayStore } from '@/store/playStore'

let checkpointCount = 0

/** Save where the player stands now. Never while hidden (you'd respawn in a locker). */
export function saveCheckpoint(): void {
  if (player.hiddenIn) return
  const game = useGameStore.getState()
  checkpointCount += 1
  game.setFlag('checkpointYaw', player.yaw)
  game.setCheckpoint({ id: `cp_${game.zone}_${checkpointCount}`, zone: game.zone, position: [player.x, 0, player.z] })
}

/** Put the player at the last checkpoint in this zone, or at the zone start. */
export function respawnPlayer(): void {
  const game = useGameStore.getState()
  const zone = ZONES[game.zone]
  const cp = game.checkpoint
  const yaw = typeof game.flags['checkpointYaw'] === 'number' ? game.flags['checkpointYaw'] : zone.spawn.yaw
  if (cp && cp.zone === game.zone) placePlayer(cp.position[0], cp.position[2], yaw)
  else placePlayer(zone.spawn.pos[0], zone.spawn.pos[1], zone.spawn.yaw)
}

/** Manual save from the pause menu. */
export function manualSave(): void {
  saveCheckpoint()
  usePlayStore.getState().notify('PROGRESS SAVED.')
}
