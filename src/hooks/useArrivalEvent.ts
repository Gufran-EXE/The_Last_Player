import { useCallback, useEffect, useRef } from 'react'
import { audioManager } from '@/audio/AudioManager'
import {
  ARRIVAL_DELAY_MS,
  ARRIVAL_SCHEDULE,
  ENTITY_NAME,
  filterForSettings,
  KICK_SCHEDULE,
  type ArrivalAction,
  type KickAction,
} from '@/game/systems/arrivalSchedule'
import { useGameStore } from '@/store/gameStore'
import { useIntruderStore } from '@/store/intruderStore'
import { useLobbyStore } from '@/store/lobbyStore'
import { useSceneStore } from '@/store/sceneStore'
import { useSettingsStore } from '@/store/settingsStore'

function runArrival(action: ArrivalAction): void {
  const intruder = useIntruderStore.getState()
  switch (action.type) {
    case 'stage':
      intruder.setStage(action.stage)
      return
    case 'fade':
      audioManager.fadeTo(action.id, action.volume, action.ms)
      return
    case 'play':
      audioManager.play(action.id, {
        ...(action.volume !== undefined && { volume: action.volume }),
        ...(action.rate !== undefined && { rate: action.rate }),
        ...(action.fadeInMs !== undefined && { fadeInMs: action.fadeInMs }),
      })
      return
    case 'stop':
      audioManager.stop(action.id, action.fadeMs)
      return
    case 'notice':
      useLobbyStore.getState().notify(action.channel, action.kind, action.text, action.author)
      return
    case 'count':
      intruder.setCountOverride(action.value)
      return
    case 'slot':
      intruder.setSlot(action.state)
      return
    case 'glitch':
      intruder.glitchFor(action.ms)
      return
    case 'banner':
      intruder.setBanner(action.text)
      return
    case 'seen':
      useGameStore.getState().setFlag('player13Seen', true)
      return
  }
}

function runKick(action: KickAction): void {
  const intruder = useIntruderStore.getState()
  switch (action.type) {
    case 'kick':
      intruder.setKick(action.stage)
      return
    case 'notice':
      useLobbyStore.getState().notify('system', action.kind, action.text)
      return
    case 'play':
      audioManager.play(action.id, action.volume !== undefined ? { volume: action.volume } : {})
      return
    case 'glitch':
      intruder.glitchFor(action.ms)
      return
    case 'revealHost':
      intruder.revealHost()
      return
  }
}

function currentOptions() {
  const { reduceMotion, reduceFlashing } = useSettingsStore.getState()
  return { reduceMotion, reduceFlashing }
}

export interface ArrivalControls {
  /** Try to kick PLAYER_13. It plays the refusal and never removes anyone. */
  kick: () => void
}

/**
 * Directs PLAYER_13's arrival in the lobby. After the player has had time to look around, it plays
 * `ARRIVAL_SCHEDULE` step by step. Every timer belongs to this hook and is cleared when the lobby
 * closes, so leaving mid-scene stops the scene cleanly.
 */
export function useArrivalEvent(): ArrivalControls {
  const phase = useLobbyStore((s) => s.phase)
  const stage = useIntruderStore((s) => s.stage)
  const started = useIntruderStore((s) => s.started)
  const kickTimers = useRef(new Set<number>())

  // Quiet time before it happens.
  useEffect(() => {
    if (phase === 'connecting' || stage !== 'none' || started) return
    const id = window.setTimeout(() => useIntruderStore.getState().begin(), ARRIVAL_DELAY_MS)
    return () => window.clearTimeout(id)
  }, [phase, stage, started])

  // The scene itself. It also stops the moment the player leaves the lobby, even while the lobby
  // is still on screen for its exit transition.
  useEffect(() => {
    if (!started) return
    const ids = filterForSettings(ARRIVAL_SCHEDULE, currentOptions()).map((step) =>
      window.setTimeout(() => runArrival(step.action), step.at),
    )
    const stopAll = () => ids.forEach((id) => window.clearTimeout(id))
    const unsubscribe = useSceneStore.subscribe((s) => {
      if (s.current !== 'lobby') stopAll()
    })
    return () => {
      unsubscribe()
      stopAll()
    }
  }, [started])

  useEffect(() => {
    const timers = kickTimers.current
    const stopAll = () => {
      timers.forEach((id) => window.clearTimeout(id))
      timers.clear()
    }
    const unsubscribe = useSceneStore.subscribe((s) => {
      if (s.current !== 'lobby') stopAll()
    })
    return () => {
      unsubscribe()
      stopAll()
    }
  }, [])

  const kick = useCallback(() => {
    const intruder = useIntruderStore.getState()
    if (intruder.stage !== 'present' || (intruder.kick !== 'idle' && intruder.kick !== 'done')) return
    const attempt = intruder.countKick()
    useGameStore.getState().setFlag('kickAttempts', attempt)
    useLobbyStore.getState().notify('activity', 'info', `Vote kick started on ${ENTITY_NAME} (1/1 votes)`)
    for (const step of filterForSettings(KICK_SCHEDULE, currentOptions())) {
      // The first line shows at once, on the click itself.
      if (step.at === 0) {
        runKick(step.action)
        continue
      }
      const id = window.setTimeout(() => {
        kickTimers.current.delete(id)
        runKick(step.action)
      }, step.at)
      kickTimers.current.add(id)
    }
  }, [])

  return { kick }
}
