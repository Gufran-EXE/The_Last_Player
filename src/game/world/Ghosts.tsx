import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import type { Group } from 'three'
import { useGameStore } from '@/store/gameStore'
import { useSettingsStore } from '@/store/settingsStore'
import { makeLabelTexture } from './labels'
import { PALETTE } from './palette'
import type { GhostDef } from './types'

/**
 * Ghost avatars of the Twelve (design.md section 7): translucent wireframe T-poses with floating
 * name tags and packet-lag jitter. They never move toward the player and never harm anyone.
 */
function Ghost({ def, index }: { def: GhostDef; index: number }) {
  const group = useRef<Group>(null)
  const lag = useRef({ next: 0 })
  const label = useMemo(() => makeLabelTexture(def.name, PALETTE.ghost), [def.name])
  useEffect(() => () => label.dispose(), [label])

  useFrame(({ clock }) => {
    const g = group.current
    if (!g) return
    const now = clock.elapsedTime
    if (now < lag.current.next) return
    // Desynced: it holds a pose, then snaps a little, like a late packet.
    const still = useSettingsStore.getState().reduceMotion
    lag.current.next = now + 0.4 + ((index * 0.37 + now) % 1.2)
    g.position.set(def.pos[0] + (still ? 0 : Math.sin(now * 3 + index) * 0.08), 0, def.pos[1] + (still ? 0 : Math.cos(now * 2 + index) * 0.08))
    g.rotation.y = index * 1.1 + (still ? 0 : Math.sin(now * 0.5) * 0.15)
  })

  const wire = <meshBasicMaterial color={PALETTE.ghost} wireframe transparent opacity={0.4} depthWrite={false} />
  return (
    <group ref={group} position={[def.pos[0], 0, def.pos[1]]}>
      <mesh position={[0, 1.35, 0]}>
        <boxGeometry args={[0.4, 0.8, 0.22]} />
        {wire}
      </mesh>
      <mesh position={[0, 1.95, 0]}>
        <sphereGeometry args={[0.16, 8, 6]} />
        {wire}
      </mesh>
      <mesh position={[0, 1.65, 0]}>
        <boxGeometry args={[1.5, 0.09, 0.09]} />
        {wire}
      </mesh>
      <mesh position={[-0.11, 0.48, 0]}>
        <boxGeometry args={[0.12, 0.95, 0.12]} />
        {wire}
      </mesh>
      <mesh position={[0.11, 0.48, 0]}>
        <boxGeometry args={[0.12, 0.95, 0.12]} />
        {wire}
      </mesh>
      <mesh position={[0, 2.35, 0]}>
        <planeGeometry args={[0.8, 0.15]} />
        <meshBasicMaterial map={label} transparent depthWrite={false} />
      </mesh>
    </group>
  )
}

export function Ghosts({ ghosts }: { ghosts: readonly GhostDef[] }) {
  const flags = useGameStore((s) => s.flags)
  return (
    <>
      {ghosts.map((def, i) => (flags[def.flag] ? null : <Ghost key={def.name} def={def} index={i} />))}
    </>
  )
}
