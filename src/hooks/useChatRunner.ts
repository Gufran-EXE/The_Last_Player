import { useEffect, useRef } from 'react'
import { audioManager } from '@/audio/AudioManager'
import { CHAT_SCRIPTS, P13, SYSTEM, type ChatLine, type ChatOutcome } from '@/data/chatScripts'
import { applyEffects } from '@/game/core/applyEffects'
import { fillTemplate } from '@/game/systems/template'
import { useChatStore, type ChatTone } from '@/store/chatStore'
import { useGameStore } from '@/store/gameStore'
import { usePlayStore } from '@/store/playStore'

const TICK_MS = 100
const AFTER_SCRIPT_MS = 1500

function tone(from: string): ChatTone {
  if (from === P13) return 'entity'
  if (from === SYSTEM) return 'system'
  return 'player'
}

function speak(line: ChatLine): void {
  const game = useGameStore.getState()
  const text = fillTemplate(line.text, { handle: game.handle, decisions: game.decisions })
  const t = tone(line.from)
  useChatStore.getState().say({ from: line.from, text, tone: t })
  audioManager.play(t === 'entity' ? 'ui.ping13' : 'ui.ping', { volume: t === 'entity' ? 0.65 : 0.45 })
}

/**
 * Plays chat scripts one at a time (game-rules.md section 7): typed line by line, choices with
 * optional timers, decisions recorded once. Scripts wait during a hunt instead of being dropped.
 * Time only moves while the game is not paused.
 */
export function useChatRunner(paused: boolean): void {
  const pausedRef = useRef(paused)
  useEffect(() => {
    pausedRef.current = paused
  }, [paused])

  useEffect(() => {
    let wait = 0

    const resolve = (outcome: ChatOutcome | undefined, label: string | null) => {
      const chat = useChatStore.getState()
      const a = chat.active
      if (!a) return
      const game = useGameStore.getState()
      if (label !== null) {
        chat.say({ from: game.handle, text: fillTemplate(label, { handle: game.handle, decisions: game.decisions }), tone: 'player' })
      } else {
        chat.say({ from: SYSTEM, text: '(no reply)', tone: 'system' })
      }
      if (outcome?.decision) game.recordDecision(outcome.decision.id, outcome.decision.choice)
      if (outcome?.effects) applyEffects(outcome.effects)
      chat.setActive({ ...a, pending: [...(outcome?.reply ?? [])], showingChoices: false, answered: true, deadlineMs: null })
      wait = outcome?.reply?.[0]?.delayMs ?? 400
    }

    const tick = () => {
      if (pausedRef.current) return
      const chat = useChatStore.getState()
      const a = chat.active

      if (!a) {
        if (wait > 0) {
          wait -= TICK_MS
          return
        }
        const id = chat.queue[0]
        if (!id) return
        const script = CHAT_SCRIPTS[id]
        const game = useGameStore.getState()
        if (!script || game.flags[`chat_${id}`]) {
          chat.drop(id)
          return
        }
        if (usePlayStore.getState().entityState === 'Hunting' && id !== 'a2_chase') return
        game.setFlag(`chat_${id}`, true)
        chat.begin(script)
        wait = script.lines[0]?.delayMs ?? 0
        return
      }

      if (a.showingChoices) {
        if (a.picked !== null) {
          const choice = a.script.choices?.[a.picked]
          if (choice) resolve(choice, choice.label)
          else chat.setActive({ ...a, picked: null })
          return
        }
        if (a.deadlineMs !== null) {
          const left = a.deadlineMs - TICK_MS
          if (left <= 0) resolve(a.script.ignored, null)
          else chat.setActive({ ...a, deadlineMs: left })
        }
        return
      }

      if (wait > 0) {
        wait -= TICK_MS
        return
      }

      const [line, ...rest] = a.pending
      if (line) {
        speak(line)
        chat.setActive({ ...a, pending: rest })
        wait = rest[0]?.delayMs ?? 300
        return
      }

      if (a.script.choices && !a.answered) {
        chat.setActive({ ...a, showingChoices: true, deadlineMs: a.script.timeoutMs ?? null })
        return
      }

      chat.setActive(null)
      wait = AFTER_SCRIPT_MS
    }

    const id = window.setInterval(tick, TICK_MS)
    return () => window.clearInterval(id)
  }, [])
}
