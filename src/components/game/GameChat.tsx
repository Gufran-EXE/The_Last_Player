import { useMemo } from 'react'
import { fillTemplate } from '@/game/systems/template'
import { useChatStore, type ChatMessage } from '@/store/chatStore'
import { useGameStore } from '@/store/gameStore'
import { corruptText } from '@/utils/corrupt'
import { createRng } from '@/utils/rng'

const VISIBLE = 7

function Line({ m }: { m: ChatMessage }) {
  const entity = m.tone === 'entity'
  // PLAYER_13 is the only author in blood, with a light fixed corruption (design.md section 1).
  const shown = useMemo(() => (entity ? corruptText(m.text, createRng(m.id * 131), 0.05) : m.text), [entity, m.id, m.text])
  return (
    <li className={`notice-new ${entity ? 'bg-void/90' : ''}`}>
      <span className={entity ? 'text-blood-hot' : m.tone === 'system' ? 'text-term' : 'text-fog'}>{m.from}: </span>
      <span className={entity ? 'text-glow-red text-blood-hot' : m.tone === 'system' ? 'text-term' : 'text-bone'}>
        <span aria-hidden={shown !== m.text || undefined}>{shown}</span>
        {shown !== m.text && <span className="sr-only">{m.text}</span>}
      </span>
    </li>
  )
}

/** Bottom-left simulated chat (design.md section 4). Choices: click or press 1 to 3. */
export function GameChat() {
  const messages = useChatStore((s) => s.messages)
  const active = useChatStore((s) => s.active)
  const pick = useChatStore((s) => s.pick)
  const handle = useGameStore((s) => s.handle)
  const decisions = useGameStore((s) => s.decisions)

  const choices = active?.showingChoices ? (active.script.choices ?? []) : []
  const timeout = active?.script.timeoutMs
  const left = active?.deadlineMs ?? null

  return (
    <section aria-label="Chat" className="absolute bottom-4 left-4 z-20 w-[min(30rem,calc(100%-2rem))] font-term text-lg">
      <ul role="log" aria-live="polite" className="flex flex-col gap-0.5 bg-void/70 p-2 leading-6">
        {messages.length === 0 && <li className="text-term-dim">chat: (quiet)</li>}
        {messages.slice(-VISIBLE).map((m) => (
          <Line key={m.id} m={m} />
        ))}
      </ul>
      {choices.length > 0 && (
        <div className="mt-1 flex flex-col gap-1 bg-void/85 p-2">
          {choices.map((c, i) => (
            <button
              key={c.label}
              type="button"
              onClick={() => pick(i)}
              className="text-left text-bone hover:text-term-hot focus-visible:text-term-hot"
            >
              [{i + 1}] {fillTemplate(c.label, { handle, decisions })}
            </button>
          ))}
          {timeout && left !== null && (
            <div aria-label="Time to answer" className="mt-1 h-1 w-full bg-ash">
              <div className="h-full bg-blood" style={{ width: `${(left / timeout) * 100}%` }} />
            </div>
          )}
        </div>
      )}
    </section>
  )
}
