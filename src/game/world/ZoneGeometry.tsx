import { useLayoutEffect, useRef } from 'react'
import { Object3D, type InstancedMesh } from 'three'
import { useGameStore } from '@/store/gameStore'
import { PALETTE } from './palette'
import type { V2, ZoneDef } from './types'

/** Static geometry: floor, walls and props as boxes, and trees as two instanced meshes. */

function Trees({ trees }: { trees: readonly V2[] }) {
  const trunks = useRef<InstancedMesh>(null)
  const crowns = useRef<InstancedMesh>(null)

  useLayoutEffect(() => {
    const dummy = new Object3D()
    trees.forEach(([x, z], i) => {
      const h = 5 + ((i * 37) % 10) * 0.35
      dummy.position.set(x, h / 2, z)
      dummy.scale.set(1, h, 1)
      dummy.rotation.set(0, 0, 0)
      dummy.updateMatrix()
      trunks.current?.setMatrixAt(i, dummy.matrix)
      dummy.position.set(x, h * 0.55 + 2.2, z)
      dummy.scale.set(1.6 + (i % 3) * 0.25, h * 0.9, 1.6 + (i % 3) * 0.25)
      dummy.rotation.set(0, i * 1.3, 0)
      dummy.updateMatrix()
      crowns.current?.setMatrixAt(i, dummy.matrix)
    })
    if (trunks.current) trunks.current.instanceMatrix.needsUpdate = true
    if (crowns.current) crowns.current.instanceMatrix.needsUpdate = true
  }, [trees])

  return (
    <>
      <instancedMesh ref={trunks} args={[undefined, undefined, trees.length]}>
        <cylinderGeometry args={[0.13, 0.2, 1, 5]} />
        <meshLambertMaterial color={PALETTE.bark} />
      </instancedMesh>
      <instancedMesh ref={crowns} args={[undefined, undefined, trees.length]}>
        <coneGeometry args={[1, 1, 6]} />
        <meshLambertMaterial color={PALETTE.pine} flatShading />
      </instancedMesh>
    </>
  )
}

export function ZoneGeometry({ zone }: { zone: ZoneDef }) {
  const flags = useGameStore((s) => s.flags)
  const b = zone.bounds
  const w = b.maxX - b.minX + 40
  const d = b.maxZ - b.minZ + 40

  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(b.minX + b.maxX) / 2, 0, (b.minZ + b.maxZ) / 2]}>
        <planeGeometry args={[w, d]} />
        <meshLambertMaterial color={zone.floorColor} />
      </mesh>
      {zone.boxes.map((box, i) =>
        box.goneWhen && flags[box.goneWhen] ? null : (
          <mesh key={i} position={[box.pos[0], box.pos[1], box.pos[2]]}>
            <boxGeometry args={[box.size[0], box.size[1], box.size[2]]} />
            <meshLambertMaterial color={box.color} emissive={box.emissive ?? '#000000'} flatShading />
          </mesh>
        ),
      )}
      {zone.trees && zone.trees.length > 0 && <Trees trees={zone.trees} />}
    </>
  )
}
