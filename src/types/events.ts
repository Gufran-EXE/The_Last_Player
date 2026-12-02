import type { ActId, EndingId, EntityState, Vec3 } from './game'
import type { SceneId, TransitionName } from './scene'

/**
 * Catalog of every event on the game event bus.
 * Add new events here first; the compiler then enforces payloads everywhere.
 */
export interface GameEvents {
  'scene:changed': { from: SceneId; to: SceneId; transition: TransitionName }
  'audio:unlocked': undefined
  noise: { pos: Vec3; radius: number; source: string }
  'clue:collected': { id: string }
  'item:added': { id: string }
  'door:unlocked': { id: string }
  'puzzle:solved': { id: string }
  'entity:state': { from: EntityState; to: EntityState }
  'player:caught': { zone: string }
  'decision:made': { id: string; choice: string }
  'beat:fired': { id: string }
  'act:changed': { act: ActId }
  'sanity:tier': { tier: number }
  'checkpoint:saved': { id: string }
  'ending:resolved': { id: EndingId }
}

export type GameEventName = keyof GameEvents
