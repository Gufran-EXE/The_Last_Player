import { isActive } from '@/game/interaction/interact'
import { useGameStore } from '@/store/gameStore'
import { usePlayStore } from '@/store/playStore'
import { PALETTE } from './palette'
import type { InteractableDef, PropModel } from './types'

/** Simple primitive models for interactables. They glow faintly so they read in the dark. */

interface ModelSpec {
  size: [number, number, number]
  color: string
  glow: string
  offsetY?: number
}

const MODELS: Record<Exclude<PropModel, 'ghost'>, ModelSpec> = {
  note: { size: [0.34, 0.02, 0.26], color: PALETTE.propPaper, glow: '#1c1f1a' },
  poster: { size: [0.8, 1.1, 0.03], color: PALETTE.propPaper, glow: '#141612' },
  radio: { size: [0.5, 0.3, 0.3], color: PALETTE.propDark, glow: '#2f5c3a' },
  locker: { size: [0.9, 2, 0.6], color: '#262a26', glow: '#0a0c0a' },
  terminal: { size: [0.5, 0.4, 0.45], color: PALETTE.propDark, glow: PALETTE.propScreen },
  console: { size: [1.2, 0.3, 0.6], color: PALETTE.propDark, glow: PALETTE.propScreen },
  battery: { size: [0.12, 0.22, 0.12], color: PALETTE.propAmber, glow: '#3a2a08' },
  keycard: { size: [0.18, 0.02, 0.12], color: PALETTE.propRed, glow: '#3a060a' },
  tape: { size: [0.36, 0.14, 0.26], color: '#3a3d38', glow: '#2a0408' },
  panel: { size: [0.25, 0.35, 0.08], color: '#262a26', glow: '#3a2a08' },
}

function Prop({ def, highlighted }: { def: InteractableDef; highlighted: boolean }) {
  if (def.model === 'ghost') return null
  const m = MODELS[def.model]
  return (
    <mesh position={[def.pos[0], def.pos[1] + (m.offsetY ?? 0), def.pos[2]]} rotation={[0, def.rot ?? 0, 0]}>
      <boxGeometry args={m.size} />
      <meshLambertMaterial color={m.color} emissive={highlighted ? PALETTE.highlight : m.glow} emissiveIntensity={highlighted ? 0.35 : 1} />
    </mesh>
  )
}

export function Props({ interactables }: { interactables: readonly InteractableDef[] }) {
  const flags = useGameStore((s) => s.flags)
  const consumed = useGameStore((s) => s.consumedInteractables)
  const target = usePlayStore((s) => s.target)
  return (
    <>
      {interactables.map((def) =>
        isActive(def, flags, consumed) ? <Prop key={def.id} def={def} highlighted={target === def.id} /> : null,
      )}
    </>
  )
}
