import { gameEvents, type EventManager } from '@/game/events/EventManager'
import { useGameStore } from '@/store/gameStore'
import { useSceneStore } from '@/store/sceneStore'
import { useSettingsStore } from '@/store/settingsStore'
import { useUiStore } from '@/store/uiStore'
import type { GameEvents } from '@/types/events'
import type { SceneId, TransitionName } from '@/types/scene'
import { reportError } from '@/utils/errors'

/**
 * Allowed scene graph. Each edge names the transition used (see design.md section 10).
 * Anything not listed here is rejected by `SceneManager.go`.
 */
/**
 * Play the boot cinematic (components/launcher/BootSequence.tsx) before the main menu.
 * Off: the game opens straight on the main menu. Set to true to bring the intro back.
 */
export const PLAY_INTRO = false

/** The first screen after the content warning (or on launch, once it has been accepted). */
export const FIRST_SCREEN: SceneId = PLAY_INTRO ? 'boot' : 'menu'

export const SCENE_GRAPH: Readonly<Record<SceneId, Readonly<Partial<Record<SceneId, TransitionName>>>>> = {
  contentWarning: { boot: 'tvOn', menu: 'tvOn' },
  boot: { menu: 'tvOn' },
  menu: { lobby: 'glitchCut', game: 'glitchCut' },
  lobby: { game: 'glitchCut', menu: 'tvOff' },
  game: { menu: 'tvOff', ending: 'fadeDark' },
  ending: { menu: 'fadeDark', lobby: 'fadeDark' },
}

export interface SceneManagerDeps {
  events: EventManager<GameEvents>
  getCurrent: () => SceneId
  /** True when the player or OS asked for reduced motion. */
  prefersReducedMotion: () => boolean
  commit: (next: SceneId, previous: SceneId, transition: TransitionName) => void
  /** Called after each successful change, e.g. to close the pause menu. */
  onChanged?: () => void
}

/**
 * The single owner of "which screen is showing".
 * Components call `sceneManager.go(...)`; they never write the scene store directly.
 */
export class SceneManager {
  constructor(private readonly deps: SceneManagerDeps) {}

  get current(): SceneId {
    return this.deps.getCurrent()
  }

  canGo(to: SceneId): boolean {
    return SCENE_GRAPH[this.current][to] !== undefined
  }

  /** Move to another scene. Returns false (and reports) if the edge is not allowed. */
  go(to: SceneId): boolean {
    const from = this.current
    const named = SCENE_GRAPH[from][to]
    if (!named) {
      reportError('SceneManager', new Error(`Illegal scene transition: ${from} -> ${to}`))
      return false
    }
    this.apply(from, to, named)
    return true
  }

  /**
   * Choose the first scene on application start.
   * Returning players skip the content warning and go straight to the first screen.
   */
  start(contentWarningAccepted: boolean): void {
    const from = this.current
    const to: SceneId = contentWarningAccepted ? FIRST_SCREEN : 'contentWarning'
    if (from === to) return
    this.apply(from, to, 'cut')
  }

  /** Unconditional escape hatch (error recovery). Always returns to the main menu. */
  recover(): void {
    const from = this.current
    this.apply(from, 'menu', 'cut')
  }

  private apply(from: SceneId, to: SceneId, named: TransitionName): void {
    const transition: TransitionName = this.deps.prefersReducedMotion() ? 'reduced' : named
    this.deps.commit(to, from, transition)
    this.deps.onChanged?.()
    this.deps.events.emit('scene:changed', { from, to, transition })
  }
}

export function createSceneManager(overrides: Partial<SceneManagerDeps> = {}): SceneManager {
  return new SceneManager({
    events: gameEvents,
    getCurrent: () => useSceneStore.getState().current,
    prefersReducedMotion: () => useSettingsStore.getState().reduceMotion,
    commit: (next, previous, transition) =>
      useSceneStore.setState({ current: next, previous, transition }),
    onChanged: () => useUiStore.getState().reset(),
    ...overrides,
  })
}

export const sceneManager = createSceneManager()

/** Convenience for startup wiring. */
export function startSceneManager(): void {
  sceneManager.start(useGameStore.getState().contentWarningAccepted)
}
