import { StaticNoise } from '@/components/horror/StaticNoise'
import { createRng } from '@/utils/rng'

/** A row of pine silhouettes, generated once. Deterministic, so it looks the same every launch. */
function buildTreeLine(): string {
  const rng = createRng(2004)
  const baseY = 200
  let d = ''
  for (let x = -20; x < 1220; x += rng.range(14, 34)) {
    const height = rng.range(70, 175)
    const width = rng.range(16, 30)
    const tiers = 4
    d += `M${x - width},${baseY} `
    for (let i = 0; i < tiers; i++) {
      const y = baseY - (height * (i + 1)) / tiers
      const w = width * (1 - i / (tiers + 0.5))
      d += `L${x - w * 0.55},${y + height / tiers / 2} L${x - w * 0.2},${y + height / tiers / 2} `
    }
    d += `L${x},${baseY - height} `
    for (let i = tiers - 1; i >= 0; i--) {
      const y = baseY - (height * (i + 1)) / tiers
      const w = width * (1 - i / (tiers + 0.5))
      d += `L${x + w * 0.2},${y + height / tiers / 2} L${x + w * 0.55},${y + height / tiers / 2} `
    }
    d += `L${x + width},${baseY} Z `
  }
  return d
}

const TREE_PATH = buildTreeLine()

interface LauncherBackdropProps {
  animated: boolean
}

/** Near-black scene: drifting fog, a far treeline, faint static. Purely decorative. */
export function LauncherBackdrop({ animated }: LauncherBackdropProps) {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden bg-[#030403]">
      {/* Cold glow low on the left, like a monitor in a dark room. */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_85%,rgba(47,92,58,0.28),transparent_55%)]" />

      <div className={`launcher-fog absolute -inset-x-1/4 top-[35%] h-[60%] ${animated ? 'launcher-fog-drift' : ''}`} />
      <div
        className={`launcher-fog launcher-fog-2 absolute -inset-x-1/4 top-[50%] h-[55%] ${animated ? 'launcher-fog-drift-rev' : ''}`}
      />

      <svg
        viewBox="0 0 1200 200"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-x-0 bottom-0 h-[38%] w-full"
      >
        <path d={TREE_PATH} fill="#060906" />
      </svg>
      <div className="absolute inset-x-0 bottom-0 h-[30%] bg-gradient-to-t from-[#030403] via-[#030403]/70 to-transparent" />

      <StaticNoise level={0.045} animated={animated} />
    </div>
  )
}
