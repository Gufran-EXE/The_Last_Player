import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { applyEffects } from '@/game/core/applyEffects'
import { INTERACT } from '@/game/core/constants'
import { player } from '@/game/player/playerState'
import { forward, inAABB } from '@/game/world/geometry'
import type { ZoneDef } from '@/game/world/types'
import { useGameStore } from '@/store/gameStore'
import { usePlayStore } from '@/store/playStore'
import { isActive } from './interact'

/**
 * Runs at 10 Hz (game-rules.md section 2): finds what the player is looking at within 2.2 m,
 * and fires one-shot trigger areas the player walks into.
 */
export function InteractionScanner({ zone }: { zone: ZoneDef }) {
  const acc = useRef(0)

  useFrame(({ camera }, dt) => {
    acc.current += dt
    if (acc.current < INTERACT.scanIntervalSec) return
    acc.current = 0

    const game = useGameStore.getState()
    const play = usePlayStore.getState()

    for (const trigger of zone.triggers ?? []) {
      const key = `trigger_${trigger.id}`
      if (game.flags[key] || !inAABB(player.x, player.z, trigger.area)) continue
      game.setFlag(key, true)
      applyEffects(trigger.effects)
    }

    if (play.overlay) return
    if (player.hiddenIn) {
      play.setTarget(player.hiddenIn)
      return
    }

    const [fx, fz] = forward(player.yaw)
    const cp = Math.cos(player.pitch)
    const dir = [fx * cp, Math.sin(player.pitch), fz * cp] as const
    const eyeY = camera.position.y
    let best: string | null = null
    let bestScore = -Infinity
    for (const def of zone.interactables) {
      if (!isActive(def, game.flags, game.consumedInteractables)) continue
      const dx = def.pos[0] - player.x
      const dy = def.pos[1] - eyeY
      const dz = def.pos[2] - player.z
      const dist = Math.hypot(dx, dy, dz)
      if (dist > INTERACT.range + 0.4) continue
      const dot = dist < 0.01 ? 1 : (dx * dir[0] + dy * dir[1] + dz * dir[2]) / dist
      // Very close objects get a wider cone, so small props are easy to pick.
      if (dot < (dist < 1.1 ? 0.6 : INTERACT.coneCos)) continue
      const score = dot - dist * 0.08
      if (score > bestScore) {
        bestScore = score
        best = def.id
      }
    }
    play.setTarget(best)
  })

  return null
}
