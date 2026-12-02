import { useEffect, useState } from 'react'
import { ITEM_NAMES } from '@/data/clues'
import { ZONES } from '@/data/zones'
import { isLocked as needsSomething } from '@/game/interaction/interact'
import { useGameStore } from '@/store/gameStore'
import { useInventoryStore } from '@/store/inventoryStore'
import { usePlayStore } from '@/store/playStore'
import { useSanityStore } from '@/store/sanityStore'

const NOTICE_MS = 4500
const LOCKED_MS = 2800

/** Bottom- and corner-anchored HUD (design.md section 4). DOM, not 3D. */
export function Hud() {
  const zoneId = useGameStore((s) => s.zone)
  const flags = useGameStore((s) => s.flags)
  const hud = usePlayStore((s) => s.hud)
  const target = usePlayStore((s) => s.target)
  const notices = usePlayStore((s) => s.notices)
  const lockedHint = usePlayStore((s) => s.lockedHint)
  const overlay = usePlayStore((s) => s.overlay)
  const items = useInventoryStore((s) => s.items)
  const sanity = useSanityStore((s) => s.value)
  const [now, setNow] = useState(0)

  useEffect(() => {
    const id = window.setInterval(() => setNow(performance.now()), 400)
    return () => window.clearInterval(id)
  }, [])

  const zone = ZONES[zoneId]
  const objective = zone.objectives.find((o) => !flags[o.until])
  const def = zone.interactables.find((i) => i.id === target)
  const prompt = hud.hidden ? '[E] LEAVE   [SPACE] HOLD BREATH' : def ? `[E] ${def.verb}  >  ${def.label}` : null
  const locked = def && !hud.hidden && needsSomething(def)
  const recent = notices.filter((n) => now - n.at < NOTICE_MS)
  const hint = lockedHint && now - lockedHint.at < LOCKED_MS ? lockedHint.text : null
  const segments = Math.round(hud.stamina / 10)
  const bars = Math.round(hud.battery / 12.5)

  return (
    <div className="pointer-events-none absolute inset-0 z-10 font-term text-term select-none">
      {/* Edge vignette rises as it gets close. Dark red, slow, never a flash. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 transition-opacity duration-700"
        style={{
          opacity: hud.threat * 0.75,
          background: 'radial-gradient(ellipse at center, transparent 50%, rgba(138,16,24,0.55) 100%)',
        }}
      />

      {/* Inside a locker: a narrow slit to look through. */}
      {hud.hidden && (
        <div aria-hidden="true" className="absolute inset-0">
          <div className="absolute inset-x-0 top-0 h-[38%] bg-void" />
          <div className="absolute inset-x-0 bottom-0 h-[38%] bg-void" />
          <div className="absolute inset-y-0 left-0 w-[12%] bg-void" />
          <div className="absolute inset-y-0 right-0 w-[12%] bg-void" />
        </div>
      )}

      {/* Crosshair: a dot, a ring with ticks over something usable. */}
      {!overlay && (
        <div aria-hidden="true" className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          {def && !hud.hidden ? (
            <div className="crosshair-ring h-3 w-3 border border-bone/70" />
          ) : (
            <div className="h-1 w-1 bg-bone/60" />
          )}
        </div>
      )}

      {objective && (
        <p className="absolute top-3 left-4 max-w-[70%] text-lg tracking-widest text-term-dim uppercase sm:text-xl">
          <span className="text-term">&gt;</span> {objective.text}
        </p>
      )}

      {items.length > 0 && (
        <ul className="absolute top-3 right-4 text-right text-base text-fog uppercase">
          {items.map((id) => (
            <li key={id}>[{ITEM_NAMES[id] ?? id}]</li>
          ))}
        </ul>
      )}

      <div role="status" aria-live="polite" className="absolute top-[60%] left-1/2 w-full max-w-xl -translate-x-1/2 text-center">
        {!overlay && prompt && (
          <p className="text-xl tracking-widest text-bone uppercase">{locked ? '[E] LOCKED' : prompt}</p>
        )}
        {hint && <p className="mt-1 text-lg text-amber uppercase">{hint}</p>}
      </div>

      <ul aria-live="polite" className="absolute right-4 bottom-24 flex flex-col items-end gap-1 text-lg uppercase">
        {recent.map((n) => (
          <li key={n.id} className="notice-new bg-void/70 px-2 text-term-hot">
            {n.text}
          </li>
        ))}
      </ul>

      <div className="absolute right-4 bottom-4 flex flex-col items-end gap-1 text-lg">
        <div className="flex items-center gap-2" aria-label={`Stamina ${hud.stamina}%`}>
          <span className="text-term-dim">STAMINA</span>
          <span className="flex gap-[2px]" aria-hidden="true">
            {Array.from({ length: 10 }, (_, i) => (
              <span key={i} className={`inline-block h-3 w-2 ${i < segments ? 'bg-term' : 'bg-ash'}`} />
            ))}
          </span>
        </div>
        <div aria-label={`Flashlight battery ${hud.battery}%`} className={hud.battery < 20 ? 'text-amber' : 'text-term'}>
          <span className="text-term-dim">LIGHT </span>[{'|'.repeat(bars).padEnd(8, ' ')}]{hud.flashlightOn ? '' : ' OFF'}
        </div>
        <div className="flex items-center gap-2 text-term-dim" aria-label={`Sanity ${Math.round(sanity)}`}>
          <span>SIGNAL</span>
          <span aria-hidden="true" className={sanity < 40 ? 'text-blood-hot' : 'text-term'}>
            {sanity >= 70 ? '( o )' : sanity >= 40 ? '( - )' : sanity >= 15 ? '( / )' : '(   )'}
          </span>
          {hud.crouched && <span className="text-fog">CROUCH</span>}
        </div>
        {hud.hidden && hud.breath > 0 && (
          <div className="text-fog">BREATH [{'#'.repeat(Math.round((1 - hud.breath) * 8)).padEnd(8, '.')}]</div>
        )}
      </div>
    </div>
  )
}
