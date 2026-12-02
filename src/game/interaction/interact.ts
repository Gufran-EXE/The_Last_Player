import { audioManager } from '@/audio/AudioManager'
import { applyEffects } from '@/game/core/applyEffects'
import type { InteractableDef } from '@/game/world/types'
import { useGameStore } from '@/store/gameStore'
import { useInventoryStore } from '@/store/inventoryStore'
import { usePlayStore } from '@/store/playStore'

/** Whether an interactable currently exists in the world, given story progress. */
export function isActive(
  def: InteractableDef,
  flags: Readonly<Record<string, unknown>>,
  consumed: readonly string[],
): boolean {
  if (def.showWhen && !flags[def.showWhen]) return false
  if (def.hideWhen && flags[def.hideWhen]) return false
  if (def.once && consumed.includes(def.id)) return false
  return true
}

/** Requirements that are not met yet, if any. */
export function isLocked(def: InteractableDef): boolean {
  const flags = useGameStore.getState().flags
  const items = useInventoryStore.getState().items
  const missingFlag = def.requires?.flags?.some((f) => !flags[f]) ?? false
  const missingItem = def.requires?.items?.some((i) => !items.includes(i)) ?? false
  return missingFlag || missingItem
}

/** Press E on something. */
export function interact(def: InteractableDef): void {
  if (isLocked(def)) {
    usePlayStore.getState().showLocked(def.lockedHint ?? 'LOCKED.')
    audioManager.play('ui.deny')
    return
  }
  if (def.once) useGameStore.getState().markInteractableConsumed(def.id)
  applyEffects(def.effects, { source: def })
}
