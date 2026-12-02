import { audioManager } from '@/audio/AudioManager'
import { PUZZLES, type PuzzleId } from '@/data/puzzles'
import { applyEffects } from '@/game/core/applyEffects'
import { lockPointer, releasePointer } from '@/game/player/pointerLock'
import { useGameStore } from '@/store/gameStore'
import { usePlayStore } from '@/store/playStore'
import { useUiStore } from '@/store/uiStore'

/** Glue between DOM buttons and the game: closing windows, pausing, solving puzzles. */

/** Close the open window. The click that does it is a user gesture, so mouse look comes back. */
export function closeOverlay(): void {
  usePlayStore.getState().closeOverlay()
  lockPointer()
}

export function pauseGame(): void {
  useUiStore.getState().pause()
  releasePointer()
}

export function resumeGame(): void {
  useUiStore.getState().resume()
  if (!usePlayStore.getState().overlay) lockPointer()
}

export function solvePuzzle(id: PuzzleId): void {
  const game = useGameStore.getState()
  if (game.solvedPuzzles.includes(id)) return
  game.markPuzzleSolved(id)
  audioManager.play('ui.ping')
  closeOverlay()
  applyEffects(PUZZLES[id].onSolve)
}
