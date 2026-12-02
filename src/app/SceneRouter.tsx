import { AnimatePresence, motion } from 'framer-motion'
import type { ComponentType } from 'react'
import { BootSequence } from '@/components/launcher/BootSequence'
import { ContentWarning } from '@/components/launcher/ContentWarning'
import { MainMenu } from '@/components/launcher/MainMenu'
import { EndingScreen } from '@/components/game/EndingScreen'
import { GameScreen } from '@/components/game/GameScreen'
import { sceneVariants } from '@/components/horror/transitions'
import { LobbyScreen } from '@/components/lobby/LobbyScreen'
import { useSceneStore } from '@/store/sceneStore'
import type { SceneId } from '@/types/scene'

/** Scene id to screen component. Adding a scene means adding it here and in SCENE_GRAPH. */
const SCREENS: Record<SceneId, ComponentType> = {
  contentWarning: ContentWarning,
  boot: BootSequence,
  menu: MainMenu,
  lobby: LobbyScreen,
  game: GameScreen,
  ending: EndingScreen,
}

/** Renders the current scene with the transition chosen by the SceneManager. */
export function SceneRouter() {
  const current = useSceneStore((s) => s.current)
  const transition = useSceneStore((s) => s.transition)
  const Screen = SCREENS[current]

  return (
    <AnimatePresence mode="wait" custom={transition}>
      <motion.div
        key={current}
        custom={transition}
        variants={sceneVariants}
        initial="initial"
        animate="animate"
        exit="exit"
        className="h-full w-full"
      >
        <Screen />
      </motion.div>
    </AnimatePresence>
  )
}
