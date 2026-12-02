import type { ZoneDef } from '@/game/world/types'
import type { ZoneId } from '@/types/game'
import { HOLLOW } from './hollow'
import { STATION_NINE } from './stationNine'
import { UNDERLEVEL } from './underlevel'

export { GHOST_FLAGS } from './underlevel'

export const ZONES: Readonly<Record<ZoneId, ZoneDef>> = {
  hollow: HOLLOW,
  stationNine: STATION_NINE,
  underlevel: UNDERLEVEL,
}

export const ZONE_LIST: readonly ZoneDef[] = [HOLLOW, STATION_NINE, UNDERLEVEL]
