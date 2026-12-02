import { useEffect, useMemo, useState } from 'react'
import { sceneManager } from '@/app/SceneManager'
import { audioManager } from '@/audio/AudioManager'
import { Button, FictionFooter } from '@/components/ui'
import { IMPORTANT_CLUES } from '@/data/clues'
import { ENDINGS, type CardTone } from '@/data/endings'
import { describeDecision, fillTemplate } from '@/game/systems/template'
import { useGameStore } from '@/store/gameStore'
import { useJournalStore } from '@/store/journalStore'
import { startNewRun } from '@/store/progress'
import { useSettingsStore } from '@/store/settingsStore'
import type { EndingId } from '@/types/game'

const TONE: Record<CardTone, string> = {
  system: 'text-term tracking-[0.2em]',
  entity: 'text-blood-hot text-glow-red lowercase',
  title: 'font-title text-bone tracking-[0.35em]',
  plain: 'text-bone',
}

const DECISIONS = ['D_ANSWER_13', 'D_GIVE_NAME', 'D_FOLLOW_LIGHT', 'D_TAPE_HEARD', 'D_SPARE_GHOSTS', 'D_FINAL_COMMAND']

function isEnding(value: unknown): value is EndingId {
  return value === 'END_RELEASE' || value === 'END_REPLACE' || value === 'END_DISCONNECT'
}

function formatTime(ms: number): string {
  const total = Math.floor(ms / 1000)
  return `${Math.floor(total / 60)}m ${String(total % 60).padStart(2, '0')}s`
}

/** One of three endings, then credits with this run's stats (game-rules.md section 10). */
export function EndingScreen() {
  const raw = useGameStore((s) => s.flags['ending'])
  const ending = ENDINGS[isEnding(raw) ? raw : 'END_DISCONNECT']
  const reduceMotion = useSettingsStore((s) => s.reduceMotion)
  const [index, setIndex] = useState(0)
  const done = index >= ending.cards.length

  // Freeze this run's stats now; the run is cleared when the player leaves.
  const [stats] = useState(() => {
    const game = useGameStore.getState()
    const collected = useJournalStore.getState().collected
    return {
      handle: game.handle,
      time: formatTime(game.stats.playMs),
      clues: `${IMPORTANT_CLUES.filter((id) => id in collected).length}/${IMPORTANT_CLUES.length}`,
      catches: game.stats.catches,
      decisions: DECISIONS.map((id) => ({ id, text: describeDecision(id, game) })),
      seen: game.endingsSeen,
    }
  })

  useEffect(() => {
    audioManager.play('boot.logo', { volume: 0.8 })
    return () => audioManager.stop('boot.logo', 600)
  }, [])

  useEffect(() => {
    if (done) return
    const id = window.setTimeout(() => setIndex((i) => i + 1), ending.cards[index]?.ms ?? 3000)
    return () => window.clearTimeout(id)
  }, [index, done, ending.cards])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') setIndex(ending.cards.length)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [ending.cards.length])

  const card = ending.cards[index]
  const text = useMemo(() => (card ? fillTemplate(card.text, { handle: stats.handle, decisions: {} }) : ''), [card, stats.handle])

  const leave = (to: 'menu' | 'lobby') => {
    startNewRun()
    sceneManager.go(to)
  }

  if (!done && card) {
    return (
      <main className="relative flex h-full flex-col items-center justify-center bg-void p-6 text-center" onClick={() => setIndex((i) => i + 1)}>
        <p key={index} className={`${reduceMotion ? '' : 'ending-card'} max-w-3xl text-2xl leading-10 whitespace-pre-line sm:text-4xl ${TONE[card.tone]}`}>
          {text}
        </p>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            setIndex(ending.cards.length)
          }}
          className="absolute right-6 bottom-5 text-lg tracking-widest text-term-dim uppercase hover:text-term-hot"
        >
          [ Esc ] Skip
        </button>
      </main>
    )
  }

  return (
    <main className="flex h-full flex-col items-center justify-center gap-6 overflow-y-auto bg-void p-6 text-center">
      <p className="text-xl tracking-[0.5em] text-term-dim uppercase">{ending.subtitle}</p>
      <h1 className="font-title text-5xl tracking-[0.35em] text-bone uppercase sm:text-6xl">{ending.title}</h1>
      <dl className="grid grid-cols-[auto_auto] gap-x-6 gap-y-1 text-left text-xl">
        <dt className="text-term-dim">HANDLE</dt>
        <dd className="text-term">{stats.handle}</dd>
        <dt className="text-term-dim">TIME</dt>
        <dd className="text-term">{stats.time}</dd>
        <dt className="text-term-dim">EVIDENCE</dt>
        <dd className="text-term">{stats.clues}</dd>
        <dt className="text-term-dim">CAUGHT</dt>
        <dd className="text-term">{stats.catches}</dd>
      </dl>
      <ul className="text-lg text-fog">
        {stats.decisions.map((d) => (
          <li key={d.id}>
            {d.id.replace('D_', '').replaceAll('_', ' ')}: {d.text}
          </li>
        ))}
      </ul>
      <p className="text-xl text-term" aria-label="Endings seen">
        ENDINGS{' '}
        {(['END_RELEASE', 'END_REPLACE', 'END_DISCONNECT'] as const).map((id) => (
          <span key={id} className={`mx-1 ${stats.seen.includes(id) ? 'text-bone' : 'text-ash'}`}>
            [{ENDINGS[id].glyph}]
          </span>
        ))}
      </p>
      <p className="max-w-xl text-lg text-term-dim">
        Created for Kiroween. Hollowlight Interactive, DUSTLINE and everyone in it are fictional.
      </p>
      <div className="flex flex-wrap justify-center gap-4">
        <Button autoFocus onClick={() => leave('lobby')}>
          New session
        </Button>
        <Button onClick={() => leave('menu')}>Return to title</Button>
      </div>
      <FictionFooter />
    </main>
  )
}
