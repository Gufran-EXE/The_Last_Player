import { useLayoutEffect } from 'react'
import { Player13 } from '@/game/entity/Player13'
import { InteractionScanner } from '@/game/interaction/InteractionScanner'
import { Flashlight } from '@/game/player/Flashlight'
import { PlayerController } from '@/game/player/PlayerController'
import { useGameStore } from '@/store/gameStore'
import { Ghosts } from './Ghosts'
import { Props } from './Props'
import type { ZoneDef } from './types'
import { ZoneGeometry } from './ZoneGeometry'
import { ZoneLights } from './ZoneLights'
import { clearWorld, loadWorld } from './worldState'

/** One zone: fog, light, geometry, props, the player, and PLAYER_13. Mandatory FogExp2 (tech.md). */
export function ZoneScene({ zone }: { zone: ZoneDef }) {
  const flags = useGameStore((s) => s.flags)

  // Collision data follows the story: opened doors stop blocking.
  useLayoutEffect(() => {
    loadWorld(zone, flags)
  }, [zone, flags])
  useLayoutEffect(() => () => clearWorld(), [])

  return (
    <>
      <color attach="background" args={[zone.sky]} />
      <fogExp2 attach="fog" args={[zone.fog.color, zone.fog.density]} />
      <ambientLight color={zone.ambient.color} intensity={zone.ambient.intensity} />
      <hemisphereLight args={[zone.ambient.color, '#000000', 0.15]} />
      <ZoneGeometry zone={zone} />
      <ZoneLights lights={zone.lights} />
      <Props interactables={zone.interactables} />
      {zone.ghosts && <Ghosts ghosts={zone.ghosts} />}
      <PlayerController zone={zone} />
      <Flashlight />
      <Player13 zone={zone} />
      <InteractionScanner zone={zone} />
    </>
  )
}
