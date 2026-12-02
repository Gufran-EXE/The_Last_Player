import { useGameStore, createInitialRun } from './gameStore'
import { useInventoryStore } from './inventoryStore'
import { useJournalStore } from './journalStore'
import { useSanityStore } from './sanityStore'

/**
 * Whole-game progress actions that span several stores.
 * Settings and the content-warning acceptance are never touched here.
 */

/** Begin a fresh run. Keeps the endings the player has already seen. */
export function startNewRun(): void {
  useGameStore.getState().startNewGame()
  useInventoryStore.getState().reset()
  useJournalStore.getState().reset()
  useSanityStore.getState().reset()
}

/** Erase all saved progress, including seen endings. */
export function resetAllProgress(): void {
  useGameStore.setState({ ...createInitialRun(), endingsSeen: [] })
  useInventoryStore.getState().reset()
  useJournalStore.getState().reset()
  useSanityStore.getState().reset()
}

/** True if there is anything for "reset progress" to erase. */
export function hasAnyProgress(): boolean {
  const game = useGameStore.getState()
  return (
    game.act > 0 ||
    game.checkpoint !== null ||
    game.endingsSeen.length > 0 ||
    useInventoryStore.getState().items.length > 0 ||
    Object.keys(useJournalStore.getState().collected).length > 0
  )
}
