import { create } from 'zustand'
import type { SceneId, TransitionName } from '@/types/scene'

/** Current scene state. Written only by the SceneManager. Not persisted. */
export interface SceneState {
  current: SceneId
  previous: SceneId | null
  transition: TransitionName
}

export const useSceneStore = create<SceneState>()(() => ({
  current: 'contentWarning',
  previous: null,
  transition: 'cut',
}))
