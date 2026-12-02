import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { PointLight } from 'three'
import { entity } from '@/game/entity/entityRuntime'
import { isVisible } from '@/game/entity/stateMachine'
import { useSettingsStore } from '@/store/settingsStore'
import type { LightDef } from './types'

const LEVELS = [1, 1, 1, 0.6, 1, 0.6, 0, 1] as const

/**
 * A local light. Flickering ones step between 1.0, 0.6 and 0 at irregular 30 to 400 ms intervals
 * (design.md section 6), faster while PLAYER_13 is around. Never a sine wave, never a strobe.
 */
function ZoneLight({ def }: { def: LightDef }) {
  const ref = useRef<PointLight>(null)
  const state = useRef({ next: 0, level: 1 })

  useFrame(({ clock }) => {
    const l = ref.current
    if (!l) return
    if (!def.flicker || useSettingsStore.getState().reduceFlashing) {
      l.intensity = def.intensity
      return
    }
    const s = state.current
    const now = clock.elapsedTime
    if (now >= s.next) {
      const nervous = isVisible(entity.state)
      s.level = LEVELS[Math.floor(Math.random() * LEVELS.length)] ?? 1
      // Off moments are short; gaps are long. Well under three flashes a second.
      const gap = s.level === 0 ? 0.03 + Math.random() * 0.08 : (nervous ? 0.35 : 0.6) + Math.random() * (nervous ? 0.6 : 2.4)
      s.next = now + gap
    }
    l.intensity = def.intensity * s.level
  })

  return (
    <pointLight
      ref={ref}
      position={[def.pos[0], def.pos[1], def.pos[2]]}
      color={def.color}
      intensity={def.intensity}
      distance={def.distance}
      decay={1}
    />
  )
}

export function ZoneLights({ lights }: { lights: readonly LightDef[] }) {
  // Budget: at most 3 local lights plus the flashlight (tech.md section 7).
  return (
    <>
      {lights.slice(0, 3).map((def, i) => (
        <ZoneLight key={i} def={def} />
      ))}
    </>
  )
}
