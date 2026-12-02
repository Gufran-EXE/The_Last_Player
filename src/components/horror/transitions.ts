import type { TargetAndTransition, Variants } from 'framer-motion'
import type { TransitionName } from '@/types/scene'

/**
 * Screen transitions from design.md section 10.
 * Motion is stepped or cut: linear easing only, no springs, no slide-ins.
 */
interface Motion {
  initial: TargetAndTransition
  animate: TargetAndTransition
  exit: TargetAndTransition
}

const linear = 'linear' as const

const MOTION: Record<TransitionName, Motion> = {
  cut: {
    initial: { opacity: 1 },
    animate: { opacity: 1, transition: { duration: 0 } },
    exit: { opacity: 0, transition: { duration: 0 } },
  },
  tvOn: {
    initial: { opacity: 0, scaleY: 0.02 },
    animate: { opacity: 1, scaleY: 1, transition: { duration: 0.25, ease: linear } },
    exit: { opacity: 0, transition: { duration: 0.1, ease: linear } },
  },
  tvOff: {
    initial: { opacity: 0 },
    animate: { opacity: 1, transition: { duration: 0.4, ease: linear } },
    exit: { opacity: 0, scaleY: 0.02, transition: { duration: 0.2, ease: linear } },
  },
  glitchCut: {
    initial: { opacity: 0, x: 0 },
    animate: {
      opacity: 1,
      x: [0, -10, 6, -3, 0],
      transition: { duration: 0.22, ease: linear, times: [0, 0.25, 0.5, 0.75, 1] },
    },
    exit: { opacity: 0, x: [0, 8, -6, 0], transition: { duration: 0.12, ease: linear } },
  },
  fadeDark: {
    initial: { opacity: 0 },
    animate: { opacity: 1, transition: { duration: 1.2, ease: linear } },
    exit: { opacity: 0, transition: { duration: 1.2, ease: linear } },
  },
  reduced: {
    initial: { opacity: 0 },
    animate: { opacity: 1, transition: { duration: 0.15, ease: linear } },
    exit: { opacity: 0, transition: { duration: 0.15, ease: linear } },
  },
}

/** Framer Motion variants driven by `custom={transitionName}`. */
export const sceneVariants: Variants = {
  initial: (name: TransitionName) => MOTION[name].initial,
  animate: (name: TransitionName) => MOTION[name].animate,
  exit: (name: TransitionName) => MOTION[name].exit,
}
