import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { BackSide, type Group, type Mesh } from 'three'
import { player } from '@/game/player/playerState'
import { PALETTE } from '@/game/world/palette'
import { makeLabelTexture } from '@/game/world/labels'
import type { ZoneDef } from '@/game/world/types'
import { useGameStore } from '@/store/gameStore'
import { usePlayStore } from '@/store/playStore'
import { useSettingsStore } from '@/store/settingsStore'
import { createRng } from '@/utils/rng'
import { entity } from './entityRuntime'
import { stepEntity } from './entityTick'
import { isVisible } from './stateMachine'

/**
 * PLAYER_13 in the world (design.md section 7): a near-black figure with a small head on a long
 * neck and arms past the knees. Unlit material, so the flashlight never shows it fully; a thin
 * crimson rim; animated in steps at 10 fps; a name tag only up close.
 */

interface Part {
  pos: [number, number, number]
  size: [number, number, number]
  sphere?: boolean
}

const BODY: Part[] = [
  { pos: [0, 1.45, 0], size: [0.34, 0.85, 0.18] }, // torso
  { pos: [0, 2.05, 0], size: [0.07, 0.42, 0.07] }, // neck
  { pos: [0, 2.36, 0], size: [0.12, 0.12, 0.12], sphere: true }, // head, too small
  { pos: [-0.12, 0.55, 0.04], size: [0.11, 1.1, 0.11] }, // legs
  { pos: [0.12, 0.55, 0.04], size: [0.11, 1.1, 0.11] },
]
const ARMS: Part[] = [
  { pos: [-0.25, 1.15, 0], size: [0.07, 1.45, 0.07] },
  { pos: [0.25, 1.15, 0], size: [0.07, 1.45, 0.07] },
]

function Limb({ part, rim }: { part: Part; rim: boolean }) {
  const scale = rim ? 1.18 : 1
  return (
    <mesh position={part.pos} scale={[part.size[0] * scale, part.size[1] * (rim ? 1.04 : 1), part.size[2] * scale]}>
      {part.sphere ? <sphereGeometry args={[1, 10, 8]} /> : <boxGeometry args={[1, 1, 1]} />}
      {rim ? (
        <meshBasicMaterial color={PALETTE.entityRim} side={BackSide} transparent opacity={0.55} />
      ) : (
        <meshBasicMaterial color={PALETTE.entity} />
      )}
    </mesh>
  )
}

export function Player13({ zone }: { zone: ZoneDef }) {
  const group = useRef<Group>(null)
  const leftArm = useRef<Group>(null)
  const rightArm = useRef<Group>(null)
  const tag = useRef<Mesh>(null)
  const anim = useRef({ step: 0, jx: 0, jz: 0, tilt: 0, swing: 0 })
  const seed = useGameStore((s) => s.seed)
  const rng = useMemo(() => createRng((seed ^ 0x5eed13) >>> 0), [seed])
  const label = useMemo(() => makeLabelTexture('PLAYER_13', PALETTE.tag), [])

  useEffect(() => () => label.dispose(), [label])

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1)
    const overlay = usePlayStore.getState().overlay
    const settings = useSettingsStore.getState()
    stepEntity(dt, {
      zone,
      lethal: zone.act >= 2,
      rng,
      busy: overlay !== null && overlay.type !== 'journal',
      assist: settings.assist,
    })

    const g = group.current
    if (!g) return
    const shown = isVisible(entity.state)
    g.visible = shown
    if (!shown) return

    // Stepped animation: the pose only updates ten times a second.
    const a = anim.current
    a.step += dt
    if (a.step >= 0.1) {
      a.step = 0
      const still = settings.reduceMotion ? 0.3 : 1
      a.jx = rng.range(-0.03, 0.03) * still
      a.jz = rng.range(-0.03, 0.03) * still
      a.tilt = rng.range(-0.08, 0.08) * still
      a.swing = entity.state === 'Hunting' || entity.state === 'Stalking' ? Math.sin(entity.clock * 9) * 0.5 : rng.range(-0.05, 0.05)
    }
    g.position.set(entity.x + a.jx, 0, entity.z + a.jz)
    g.rotation.set(0, entity.yaw, a.tilt)
    if (leftArm.current) leftArm.current.rotation.x = a.swing
    if (rightArm.current) rightArm.current.rotation.x = -a.swing
    if (tag.current) tag.current.visible = Math.hypot(entity.x - player.x, entity.z - player.z) < 5
  })

  return (
    <group ref={group} visible={false}>
      {BODY.map((part, i) => (
        <group key={i}>
          <Limb part={part} rim={false} />
          <Limb part={part} rim />
        </group>
      ))}
      {ARMS.map((part, i) => (
        <group key={i} ref={i === 0 ? leftArm : rightArm} position={[0, 1.9, 0]}>
          <group position={[0, -1.9, 0]}>
            <Limb part={part} rim={false} />
            <Limb part={part} rim />
          </group>
        </group>
      ))}
      <mesh ref={tag} position={[0, 2.68, 0]} visible={false}>
        <planeGeometry args={[0.7, 0.13]} />
        <meshBasicMaterial map={label} transparent depthWrite={false} />
      </mesh>
    </group>
  )
}
