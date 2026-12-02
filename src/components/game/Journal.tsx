import { useState } from 'react'
import { CLUE_LIST, IMPORTANT_CLUES, KIND_LABEL } from '@/data/clues'
import { PUZZLES } from '@/data/puzzles'
import { THE_TWELVE } from '@/data/roster'
import { ZONES } from '@/data/zones'
import { EVIDENCE_HINTS, evidenceFrom, RELEASE_EVIDENCE } from '@/game/core/resolveEnding'
import { fillTemplate } from '@/game/systems/template'
import { useGameStore } from '@/store/gameStore'
import { useJournalStore } from '@/store/journalStore'
import { GameWindow } from './GameWindow'

type Tab = 'logs' | 'players' | 'evidence' | 'hints'

const TABS: readonly { id: Tab; label: string }[] = [
  { id: 'logs', label: 'LOGS' },
  { id: 'players', label: 'PLAYERS' },
  { id: 'evidence', label: 'EVIDENCE' },
  { id: 'hints', label: 'HINTS' },
]

/** The investigation journal (game-rules.md section 6). Opens with J or Tab. */
export function Journal() {
  const [tab, setTab] = useState<Tab>('logs')
  const collected = useJournalStore((s) => s.collected)
  const ids = Object.keys(collected)
  const important = IMPORTANT_CLUES.filter((id) => id in collected).length
  const percent = Math.round((important / IMPORTANT_CLUES.length) * 100)

  return (
    <GameWindow title={`JOURNAL  ${percent}%`} className="max-w-3xl">
      <div role="tablist" aria-label="Journal sections" className="mb-3 flex flex-wrap gap-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`px-3 text-lg tracking-widest ${tab === t.id ? 'bg-term text-void' : 'text-term-dim hover:text-term-hot'}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel">
        {tab === 'logs' && <Logs ids={ids} />}
        {tab === 'players' && <Players />}
        {tab === 'evidence' && <Evidence ids={ids} />}
        {tab === 'hints' && <Hints />}
      </div>
    </GameWindow>
  )
}

function Logs({ ids }: { ids: string[] }) {
  const handle = useGameStore((s) => s.handle)
  const decisions = useGameStore((s) => s.decisions)
  const clues = CLUE_LIST.filter((c) => ids.includes(c.id))
  const [open, setOpen] = useState<string | null>(clues[clues.length - 1]?.id ?? null)
  const current = clues.find((c) => c.id === open)

  if (clues.length === 0) return <p className="text-xl text-term-dim">Nothing collected yet.</p>
  return (
    <div className="grid gap-4 sm:grid-cols-[14rem_1fr]">
      <ul className="flex flex-col gap-1 text-lg">
        {clues.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              onClick={() => setOpen(c.id)}
              className={`w-full px-1 text-left ${open === c.id ? 'bg-term text-void' : 'text-term hover:text-term-hot'}`}
            >
              {KIND_LABEL[c.kind]}: {c.title}
            </button>
          </li>
        ))}
      </ul>
      {current && (
        <article>
          <p className="text-base text-term-dim">{current.date}</p>
          <pre className="mt-1 font-term text-lg leading-6 whitespace-pre-wrap text-bone">
            {fillTemplate(current.body, { handle, decisions })}
          </pre>
        </article>
      )}
    </div>
  )
}

function Players() {
  const flags = useGameStore((s) => s.flags)
  return (
    <ul className="grid gap-x-6 gap-y-1 text-lg sm:grid-cols-2">
      {THE_TWELVE.map((p, i) => {
        const freed = Boolean(flags[`ghost_${p.handle.toLowerCase()}`])
        return (
          <li key={p.handle} className="flex flex-col">
            <span className={freed ? 'text-term-hot' : 'text-bone'}>
              {String(i + 1).padStart(2, '0')} {p.handle} {freed && <span className="text-term">[RELEASED]</span>}
            </span>
            <span className="text-term-dim">last seen {p.lastSeen} - "{p.tagline}"</span>
          </li>
        )
      })}
    </ul>
  )
}

function Evidence({ ids }: { ids: string[] }) {
  const found = evidenceFrom(ids)
  const empathy = useGameStore((s) => s.axes.empathy)
  return (
    <div className="text-xl">
      <p className="mb-2 text-term-dim">What the console will need to know:</p>
      <ul className="flex flex-col gap-1">
        {RELEASE_EVIDENCE.map((tag) => (
          <li key={tag} className={found.has(tag) ? 'text-term' : 'text-grey'}>
            {found.has(tag) ? '[X]' : '[ ]'} {EVIDENCE_HINTS[tag]}
          </li>
        ))}
        <li className={empathy >= 2 ? 'text-term' : 'text-grey'}>
          {empathy >= 2 ? '[X]' : '[ ]'} how you treated the twelve
        </li>
      </ul>
    </div>
  )
}

function Hints() {
  const zone = useGameStore((s) => s.zone)
  const solved = useGameStore((s) => s.solvedPuzzles)
  const flags = useGameStore((s) => s.flags)
  const setFlag = useGameStore((s) => s.setFlag)
  const objective = ZONES[zone].objectives.find((o) => !flags[o.until])
  const puzzles = Object.values(PUZZLES).filter((p) => !solved.includes(p.id) && hintZone(p.id) === zone)

  return (
    <div className="text-xl">
      {objective && <p className="mb-3 text-term">CURRENT: {objective.text}</p>}
      {puzzles.length === 0 && <p className="text-term-dim">No open puzzles here.</p>}
      {puzzles.map((p) => {
        const key = `hints_${p.id}`
        const tier = Number(flags[key] ?? 0)
        return (
          <section key={p.id} className="mb-3">
            <h3 className="text-term-dim">{p.title}</h3>
            <ol className="ml-4 list-decimal text-bone">
              {p.hints.slice(0, tier).map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ol>
            {tier < p.hints.length && (
              <button type="button" onClick={() => setFlag(key, tier + 1)} className="mt-1 text-lg text-term hover:text-term-hot">
                [ SHOW HINT {tier + 1} OF {p.hints.length} ]
              </button>
            )}
          </section>
        )
      })}
    </div>
  )
}

function hintZone(id: string): string {
  if (id === 'relay_freq') return 'hollow'
  if (id === 'elevator_code') return 'stationNine'
  return 'underlevel'
}
