import { Canvas } from '@react-three/fiber'
import { ZONES } from '@/data/zones'
import { useSettingsStore } from '@/store/settingsStore'
import type { ZoneId } from '@/types/game'
import { setPointerTarget } from './player/pointerLock'
import { QUALITY_PRESETS } from './quality'
import { ZoneScene } from './world/ZoneScene'

interface GameCanvasProps {
  zone: ZoneId
  paused: boolean
}

/** The single 3D canvas. Lazy-loaded so the menus never pay for Three.js (tech.md section 4). */
export default function GameCanvas({ zone, paused }: GameCanvasProps) {
  const quality = useSettingsStore((s) => s.quality)
  const fov = useSettingsStore((s) => s.fov)

  return (
    <Canvas
      aria-label="Game view: a first-person 3D scene. Objectives and prompts are shown as text."
      dpr={QUALITY_PRESETS[quality].dpr}
      frameloop={paused ? 'never' : 'always'}
      gl={{ antialias: quality === 'high', powerPreference: 'high-performance' }}
      camera={{ fov, near: 0.05, far: 140, position: [0, 1.7, 0] }}
      onCreated={({ gl }) => setPointerTarget(gl.domElement)}
    >
      <ZoneScene key={zone} zone={ZONES[zone]} />
    </Canvas>
  )
}
