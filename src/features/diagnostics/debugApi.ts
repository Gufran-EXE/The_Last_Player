import { ZONES } from '@/data/zones'
import { entity } from '@/game/entity/entityRuntime'
import { interact } from '@/game/interaction/interact'
import { placePlayer, player } from '@/game/player/playerState'
import { setPointerLockEnabled } from '@/game/player/pointerLock'
import { useGameStore } from '@/store/gameStore'
import { usePlayStore } from '@/store/playStore'

/**
 * Development-only hooks for automated playthroughs (e2e/playthrough.spec.ts).
 * Installed only when import.meta.env.DEV is true, so production builds never include it.
 */
export interface DebugApi {
  /** Headless browsers drop pointer lock at once, which reads as "pause". Tests turn it off. */
  noPointerLock: () => void
  teleport: (x: number, z: number, yaw?: number) => void
  use: (id: string) => void
  calm: () => void
  state: () => {
    zone: string
    act: number
    flags: Record<string, unknown>
    entity: string
    overlay: string | null
    player: { x: number; z: number; hidden: string | null }
  }
}

declare global {
  interface Window {
    __tlp?: DebugApi
  }
}

export function installDebugApi(): () => void {
  if (!import.meta.env.DEV) return () => undefined
  window.__tlp = {
    noPointerLock: () => setPointerLockEnabled(false),
    teleport: (x, z, yaw = 0) => placePlayer(x, z, yaw),
    use: (id) => {
      const def = ZONES[useGameStore.getState().zone].interactables.find((i) => i.id === id)
      if (!def) throw new Error(`No interactable ${id} here`)
      interact(def)
    },
    calm: () => {
      entity.pending = 'retreat'
      entity.lastHuntEnd = entity.clock + 600
      entity.lastSighting = entity.clock + 600
    },
    state: () => {
      const game = useGameStore.getState()
      return {
        zone: game.zone,
        act: game.act,
        flags: { ...game.flags },
        entity: entity.state,
        overlay: usePlayStore.getState().overlay?.type ?? null,
        player: { x: player.x, z: player.z, hidden: player.hiddenIn },
      }
    },
  }
  return () => {
    delete window.__tlp
  }
}
