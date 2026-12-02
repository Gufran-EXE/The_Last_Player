export const SCENE_IDS = ['contentWarning', 'boot', 'menu', 'lobby', 'game', 'ending'] as const

export type SceneId = (typeof SCENE_IDS)[number]

/** Named screen transitions from the design system. */
export type TransitionName = 'cut' | 'tvOn' | 'tvOff' | 'glitchCut' | 'fadeDark' | 'reduced'
