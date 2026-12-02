import { useCallback, useEffect, useRef } from 'react'
import { sceneManager } from '@/app/SceneManager'
import { audioManager } from '@/audio/AudioManager'
import { ACTIVITY_MESSAGES, MOTD, buildConnectSteps } from '@/data/lobby'
import { checkStartMatch, findYou } from '@/game/systems/lobbyModel'
import { isArrivalRunning } from '@/game/systems/arrivalSchedule'
import { nextActivityDelayMs, pickActivity } from '@/game/systems/lobbySim'
import { useGameStore } from '@/store/gameStore'
import { useIntruderStore } from '@/store/intruderStore'
import { useLobbyStore } from '@/store/lobbyStore'
import { isValidHandle, sanitizeHandle } from '@/utils/handle'
import { createRng } from '@/utils/rng'

/** Returning players get a shorter connection sequence. */
const RETURNING_SPEED = 0.45
const COUNTDOWN_SECONDS = 3
const MAX_CHAT_LENGTH = 120
/** How many chat messages get an "undelivered" system reply before it goes quiet. */
const RELAY_NOTICES = 3

export interface LobbySession {
  toggleReady: () => void
  startMatch: () => void
  leave: () => void
  sendChat: (text: string) => void
  changeHandle: (value: string) => void
}

function commitStart(): void {
  const game = useGameStore.getState()
  game.setZone('hollow')
  game.setAct(1)
  game.setFlag('act1', true)
  game.setFlag('lobbySeen', true)
  useLobbyStore.getState().notify('system', 'info', 'Loading map DL_HOLLOW...')
  sceneManager.go('game')
}

/**
 * Runs the whole simulated lobby: connection sequence, server clock and ping, background server
 * messages, ambient audio, and the match-start countdown. Everything is local; nothing touches a network.
 */
export function useLobbySession(): LobbySession {
  // Session lifecycle: starts when the lobby opens, stops when it closes.
  useEffect(() => {
    const game = useGameStore.getState()
    useLobbyStore.getState().reset(game.handle)
    useIntruderStore.getState().reset()
    /** While PLAYER_13 arrives, the server's usual chatter holds its breath. */
    const sceneRunning = () => isArrivalRunning(useIntruderStore.getState().stage)

    const rng = createRng((game.seed ^ 0x13) >>> 0)
    const speed = game.flags['lobbySeen'] ? RETURNING_SPEED : 1
    const timers = new Set<number>()
    const later = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        timers.delete(id)
        fn()
      }, ms)
      timers.add(id)
    }

    let lastActivity: string | undefined
    const scheduleActivity = () =>
      later(() => {
        if (!sceneRunning()) {
          const pick = pickActivity(rng, ACTIVITY_MESSAGES, lastActivity)
          lastActivity = pick.text
          useLobbyStore.getState().notify('activity', pick.kind, pick.text)
          if (pick.kind !== 'info') audioManager.play('ui.warn', { volume: 0.6 })
        }
        scheduleActivity()
      }, nextActivityDelayMs(rng))

    const scheduleDistant = () =>
      later(() => {
        if (!sceneRunning()) audioManager.play('amb.distant', { volume: rng.range(0.4, 0.8) })
        scheduleDistant()
      }, Math.round(rng.range(25000, 50000)))

    for (const step of buildConnectSteps(game.handle)) {
      later(() => {
        const lobby = useLobbyStore.getState()
        lobby.notify('system', step.kind, step.text)
        if (!step.join) return
        const draft = lobby.draftHandle
        const name = isValidHandle(draft) ? draft : useGameStore.getState().handle
        lobby.join(name)
        lobby.setPhase('connected')
        lobby.notify('chat', 'info', MOTD)
        lobby.notify('chat', 'info', `* ${name} joined the game.`)
        lobby.notify('activity', 'info', `Player connected: ${name}`)
        useGameStore.getState().setFlag('lobbySeen', true)
        audioManager.play('ui.ping')
        // Returning players: it did not leave. No second scene, it is simply already here.
        if (useGameStore.getState().flags['player13Seen']) {
          useIntruderStore.getState().placeNow()
          lobby.notify('system', 'error', 'ERR_SLOT_OVERFLOW (13/12)')
          lobby.notify('activity', 'warn', 'Slot table verified: 13 entries')
        }
        scheduleActivity()
      }, step.at * speed)
    }
    scheduleDistant()

    // The server clock stops while the lobby is frozen.
    const clock = window.setInterval(() => {
      if (useIntruderStore.getState().stage !== 'frozen') useLobbyStore.getState().tick(rng)
    }, 1000)
    audioManager.play('amb.lobby', { fadeInMs: 2500 })

    return () => {
      timers.forEach((id) => window.clearTimeout(id))
      window.clearInterval(clock)
      audioManager.stop('amb.lobby', 400)
      audioManager.stop('amb.distant')
      audioManager.stop('ent.arrive', 200)
    }
  }, [])

  // Match countdown: 3, 2, 1, then load the game.
  const countdown = useLobbyStore((s) => s.countdown)
  useEffect(() => {
    if (countdown === null) return
    const id = window.setTimeout(() => {
      if (countdown <= 1) {
        commitStart()
        return
      }
      const lobby = useLobbyStore.getState()
      lobby.setCountdown(countdown - 1)
      lobby.notify('system', 'info', `Match starts in ${countdown - 1}...`)
      audioManager.play('ui.ping')
    }, 1000)
    return () => window.clearTimeout(id)
  }, [countdown])

  const deny = useCallback((text: string) => {
    useLobbyStore.getState().notify('system', 'warn', text)
    audioManager.play('ui.deny')
  }, [])

  const toggleReady = useCallback(() => {
    const lobby = useLobbyStore.getState()
    if (lobby.phase === 'connecting') return deny('Still connecting to the server.')
    if (!isValidHandle(lobby.draftHandle)) return deny('Your handle is not valid.')

    const you = findYou(lobby.slots)
    const occupant = lobby.slots[you]?.occupant
    if (!occupant) return deny('You are not in a slot.')

    const ready = !occupant.ready
    lobby.setReady(ready)
    lobby.notify('system', 'info', ready ? `${occupant.name} is ready.` : `${occupant.name} is no longer ready.`)
    audioManager.play('ui.ping')
    if (!ready && lobby.countdown !== null) {
      lobby.setCountdown(null)
      lobby.setPhase('connected')
      lobby.notify('system', 'warn', 'Match start aborted.')
    }
  }, [deny])

  const startMatch = useCallback(() => {
    const lobby = useLobbyStore.getState()
    const you = findYou(lobby.slots)
    const intruder = useIntruderStore.getState()
    const check = checkStartMatch({
      connected: lobby.phase !== 'connecting',
      ready: lobby.slots[you]?.occupant?.ready === true,
      handleValid: isValidHandle(lobby.draftHandle),
      countingDown: lobby.countdown !== null,
      joining: isArrivalRunning(intruder.stage),
    })
    if (!check.ok) return deny(`Cannot start: ${check.reason}`)
    // Nobody leaves before it arrives: an early start brings it forward instead.
    if (intruder.stage === 'none' && intruder.begin()) {
      lobby.notify('system', 'warn', 'Match start delayed: waiting for players...')
      return
    }
    lobby.setPhase('starting')
    lobby.setCountdown(COUNTDOWN_SECONDS)
    lobby.notify('system', 'info', `Match starts in ${COUNTDOWN_SECONDS}...`)
    audioManager.play('ui.ping')
  }, [deny])

  const leave = useCallback(() => {
    useLobbyStore.getState().notify('system', 'info', 'Disconnecting...')
    sceneManager.go('menu')
  }, [])

  const relayTimers = useRef(new Set<number>())
  useEffect(() => {
    const timers = relayTimers.current
    return () => timers.forEach((id) => window.clearTimeout(id))
  }, [])

  const sendChat = useCallback((text: string) => {
    const message = text.trim().slice(0, MAX_CHAT_LENGTH)
    const lobby = useLobbyStore.getState()
    if (!message || lobby.phase === 'connecting') return
    const you = findYou(lobby.slots)
    const name = lobby.slots[you]?.occupant?.name ?? useGameStore.getState().handle
    lobby.notify('chat', 'chat', message, name)
    audioManager.play('ui.type')
    if (lobby.countChatSent() <= RELAY_NOTICES) {
      const id = window.setTimeout(() => {
        relayTimers.current.delete(id)
        useLobbyStore.getState().notify('system', 'info', 'Chat relay: delivered to 0 players.')
      }, 900)
      relayTimers.current.add(id)
    }
  }, [])

  const changeHandle = useCallback((value: string) => {
    const clean = sanitizeHandle(value)
    const lobby = useLobbyStore.getState()
    lobby.setDraftHandle(clean)
    if (isValidHandle(clean)) {
      useGameStore.getState().setHandle(clean)
      lobby.renameYou(clean)
    }
  }, [])

  return { toggleReady, startMatch, leave, sendChat, changeHandle }
}
