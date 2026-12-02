import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import { App } from '@/app/App'
import { audioManager } from '@/audio/AudioManager'
import { PROFILE_TOTAL_MS } from '@/data/player13'
import { ARRIVAL_DELAY_MS, ARRIVAL_TOTAL_MS, FREEZE_MS, JOIN_MESSAGE } from '@/game/systems/arrivalSchedule'
import { createInitialRun, useGameStore } from '@/store/gameStore'
import { useIntruderStore } from '@/store/intruderStore'
import { useLobbyStore } from '@/store/lobbyStore'
import { useSceneStore } from '@/store/sceneStore'
import { getDefaultSettings, useSettingsStore } from '@/store/settingsStore'
import { useUiStore } from '@/store/uiStore'

const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms)
  })

const CONNECT_MS = 4500
/** Connect, then wait out the quiet period so the scene starts. Time is now scene time 0. */
const reachSceneStart = () => {
  advance(CONNECT_MS)
  advance(ARRIVAL_DELAY_MS)
}

const serverLog = () => screen.getByRole('log', { name: 'Server log' })
const chat = () => screen.getByRole('log', { name: 'Chat' })
const playerCount = () => screen.getByTestId('player-count')
const status = () => screen.getByTestId('server-status')
const lobbyRoot = () => document.querySelector('main[data-arrival]') as HTMLElement
const intruderSlot = () => screen.getByRole('button', { name: /^Slot 13, PLAYER_13/ })

function renderLobby(settings: Partial<ReturnType<typeof getDefaultSettings>> = {}) {
  useSettingsStore.setState({ ...getDefaultSettings(), reduceMotion: true, ...settings })
  useSceneStore.setState({ current: 'lobby', previous: null, transition: 'cut' })
  return render(<App />)
}

let playSpy: MockInstance<typeof audioManager.play>

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] })
  audioManager.dispose()
  audioManager.unlock()
  playSpy = vi.spyOn(audioManager, 'play')
  useGameStore.setState({ ...createInitialRun(), endingsSeen: [], contentWarningAccepted: true })
  useUiStore.getState().reset()
})

afterEach(() => {
  playSpy.mockRestore()
  vi.useRealTimers()
})

const played = (id: string) => playSpy.mock.calls.some(([sound]) => sound === id)

describe('PLAYER_13 arrives', () => {
  it('waits while the player looks around first', () => {
    renderLobby()
    advance(CONNECT_MS)
    advance(ARRIVAL_DELAY_MS - 1000)
    expect(useIntruderStore.getState().stage).toBe('none')
    expect(screen.queryByRole('button', { name: /^Slot 13/ })).not.toBeInTheDocument()
    expect(playerCount()).toHaveAccessibleName('1 of 12 players')
  })

  it('plays the whole sequence in order', () => {
    const fadeSpy = vi.spyOn(audioManager, 'fadeTo')
    renderLobby()
    reachSceneStart()

    // 1. The room dims, and the ambience fades down.
    expect(useIntruderStore.getState().stage).toBe('dim')
    expect(lobbyRoot()).toHaveClass('lobby-hush')

    // 2. The status stops being sure of itself (it flickers between two readings).
    advance(3_100)
    expect(fadeSpy).toHaveBeenCalledWith('amb.lobby', expect.any(Number), expect.any(Number))
    expect(useIntruderStore.getState().stage).toBe('flicker')
    expect(status().textContent).toMatch(/^(INCOMING\.\.\.|ONLINE - IDLE)$/)

    // 3. Incoming connection.
    advance(2_200)
    expect(within(serverLog()).getByText('INCOMING CONNECTION')).toBeInTheDocument()

    // 4. The count changes to numbers that make no sense.
    advance(1_600)
    expect(playerCount()).toHaveAccessibleName('7 of 12 players')
    advance(900)
    expect(playerCount()).toHaveAccessibleName('0 of 12 players')

    // 5. A thirteenth slot appears.
    advance(1_000)
    expect(screen.getByRole('button', { name: 'Slot 13, incoming connection' })).toBeInTheDocument()

    // 6. 13/12.
    advance(1_200)
    expect(intruderSlot()).toBeInTheDocument()
    expect(playerCount()).toHaveAccessibleName('13 of 12 players')
    expect(within(serverLog()).getByText('ERR_SLOT_OVERFLOW (13/12)')).toBeInTheDocument()

    // 7. Freeze: silence, the clock stops, the readout jams.
    expect(played('ent.arrive')).toBe(false)
    advance(1_000)
    expect(useIntruderStore.getState().stage).toBe('frozen')
    expect(lobbyRoot()).toHaveClass('boot-frozen', 'lobby-frozen')
    expect(screen.getByText('9999 ms')).toBeInTheDocument()
    expect(screen.getByText('100%')).toBeInTheDocument()
    // Scene time is now 11.0 s; the freeze runs from 10.8 s to 12.8 s.
    const clock = useLobbyStore.getState().elapsedSec
    advance(FREEZE_MS - 400)
    expect(useIntruderStore.getState().stage).toBe('frozen')
    expect(useLobbyStore.getState().elapsedSec).toBe(clock)
    expect(played('ent.arrive')).toBe(false)

    // 8. It lets go with a low, distorted sound.
    advance(300)
    expect(useIntruderStore.getState().stage).toBe('aftermath')
    expect(lobbyRoot()).not.toHaveClass('boot-frozen')
    expect(played('ent.arrive')).toBe(true)

    // 9. The message.
    advance(1_300)
    expect(screen.getByRole('alertdialog', { name: 'SERVER 04' })).toHaveTextContent(JOIN_MESSAGE)
    expect(within(serverLog()).getByText(JOIN_MESSAGE)).toBeInTheDocument()
    expect(within(chat()).getByText('* PLAYER_13 joined the game.')).toBeInTheDocument()
    expect(played('ui.ping13')).toBe(true)
    expect(useGameStore.getState().flags['player13Seen']).toBe(true)

    // It says hello, then the room settles into its new normal.
    advance(ARRIVAL_TOTAL_MS)
    expect(within(chat()).getByText("you're early.")).toBeInTheDocument()
    expect(useIntruderStore.getState().stage).toBe('present')
    expect(status()).toHaveTextContent('ONLINE - OVER CAPACITY')
    expect(screen.queryByRole('alertdialog', { name: 'SERVER 04' })).not.toBeInTheDocument()
    fadeSpy.mockRestore()
  })

  it('swaps the freeze for a slow dim when flashing is reduced', () => {
    renderLobby({ reduceFlashing: true })
    reachSceneStart()
    advance(10_900)
    expect(useIntruderStore.getState().stage).toBe('frozen')
    expect(lobbyRoot()).toHaveClass('lobby-dim')
    expect(lobbyRoot()).not.toHaveClass('boot-frozen')
  })

  it('holds the status text steady with reduced flashing', () => {
    renderLobby({ reduceFlashing: true })
    reachSceneStart()
    advance(3_100)
    const seen = new Set<string>()
    for (let i = 0; i < 10; i++) {
      advance(130)
      seen.add(status().textContent ?? '')
    }
    expect([...seen]).toEqual(['INCOMING...'])
  })

  it('flickers the status when flashing is allowed, but no faster than the safety cap', () => {
    renderLobby({ reduceMotion: false })
    reachSceneStart()
    advance(3_000)
    let changes = 0
    let last = status().textContent
    for (let i = 0; i < 100; i++) {
      advance(20)
      if (status().textContent !== last) {
        changes += 1
        last = status().textContent
      }
    }
    // 2 seconds: at most 3 flashes a second means at most 12 changes (one flash = two changes).
    expect(changes).toBeGreaterThan(0)
    expect(changes).toBeLessThanOrEqual(12)
  })

  it('pauses the background chatter while it happens', () => {
    renderLobby()
    reachSceneStart()
    const before = within(serverLog()).getAllByRole('listitem').length
    const scripted = 6 // incoming, handshake, resize, overflow, joined, (+ none from activity)
    advance(14_000)
    const added = within(serverLog()).getAllByRole('listitem').length - before
    expect(added).toBeLessThanOrEqual(scripted)
  })

  it('cannot start the match while it is connecting', () => {
    useGameStore.setState({ flags: {} })
    renderLobby()
    reachSceneStart()
    fireEvent.click(screen.getByRole('button', { name: /^\[ ready \]$/i }))
    fireEvent.click(screen.getByRole('button', { name: /start match/i }))
    expect(within(serverLog()).getByText('Cannot start: A player is connecting.')).toBeInTheDocument()
    expect(useLobbyStore.getState().countdown).toBeNull()
  })

  it('arrives early if the player tries to start before it has come', () => {
    renderLobby()
    advance(CONNECT_MS)
    fireEvent.click(screen.getByRole('button', { name: /^\[ ready \]$/i }))
    fireEvent.click(screen.getByRole('button', { name: /start match/i }))
    expect(useIntruderStore.getState().stage).toBe('dim')
    expect(useLobbyStore.getState().countdown).toBeNull()
    expect(within(serverLog()).getByText('Match start delayed: waiting for players...')).toBeInTheDocument()

    advance(ARRIVAL_TOTAL_MS + 100)
    expect(useIntruderStore.getState().stage).toBe('present')
    fireEvent.click(screen.getByRole('button', { name: /start match/i }))
    expect(useLobbyStore.getState().countdown).toBe(3)
  })

  it('stops cleanly if the player leaves in the middle of it', () => {
    renderLobby()
    reachSceneStart()
    advance(6_000)
    fireEvent.click(screen.getByRole('button', { name: /leave server/i }))
    expect(useSceneStore.getState().current).toBe('menu')
    const notices = useLobbyStore.getState().notices.length
    advance(30_000)
    expect(useLobbyStore.getState().notices.length).toBe(notices)
    // It never finished, so next time it plays again from the start.
    expect(useGameStore.getState().flags['player13Seen']).toBeUndefined()
  })
})

describe('PLAYER_13 for returning players', () => {
  it('is already there: no second scene', () => {
    useGameStore.setState({ flags: { player13Seen: true } })
    renderLobby()
    advance(CONNECT_MS)
    expect(intruderSlot()).toBeInTheDocument()
    expect(playerCount()).toHaveAccessibleName('13 of 12 players')
    expect(useIntruderStore.getState().stage).toBe('present')
    advance(ARRIVAL_DELAY_MS + ARRIVAL_TOTAL_MS)
    expect(within(serverLog()).queryByText('INCOMING CONNECTION')).not.toBeInTheDocument()
    expect(played('ent.arrive')).toBe(false)
  })
})

describe('PLAYER_13 profile and kick', () => {
  const arrive = () => {
    useGameStore.setState({ flags: { player13Seen: true } })
    renderLobby()
    advance(CONNECT_MS)
  }
  const profile = () => screen.getByLabelText('PLAYER_13 profile')

  it('reveals the profile gradually, strange details last', () => {
    arrive()
    fireEvent.click(intruderSlot())
    expect(screen.getByText(/RETRIEVING PROFILE/)).toBeInTheDocument()

    advance(350)
    expect(within(profile()).getByText('PLAYER_13')).toBeInTheDocument()
    expect(within(profile()).queryByText('OLDER THAN SERVER')).not.toBeInTheDocument()

    // Rows arrive at 0.3, 0.95, 1.6, 2.25 and 3.15 s; the strange ones only after 4.75 s.
    advance(2_900)
    expect(within(profile()).getByText('INVALID')).toBeInTheDocument()
    expect(within(profile()).getByText('UNKNOWN')).toBeInTheDocument()
    expect(within(profile()).getByText('OLDER THAN SERVER')).toBeInTheDocument()
    expect(within(profile()).queryByText('2,841 DAYS')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /kick player/i })).not.toBeInTheDocument()

    advance(PROFILE_TOTAL_MS)
    expect(within(profile()).getByText('2,841 DAYS')).toBeInTheDocument()
    expect(within(profile()).getByText('13 OF 12')).toBeInTheDocument()
    const inspector = screen.getByRole('region', { name: 'Inspect slot' })
    expect(within(inspector).getByRole('img', { name: 'Black humanoid silhouette' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /kick player/i })).toBeInTheDocument()
  })

  it('opens instantly the second time', () => {
    arrive()
    fireEvent.click(intruderSlot())
    advance(PROFILE_TOTAL_MS + 100)
    fireEvent.click(screen.getByRole('button', { name: /^Slot 1, / }))
    fireEvent.click(intruderSlot())
    expect(within(profile()).getByText('2,841 DAYS')).toBeInTheDocument()
  })

  it('refuses to be kicked, in three steps, and stays', () => {
    arrive()
    fireEvent.click(intruderSlot())
    advance(PROFILE_TOTAL_MS + 100)

    fireEvent.click(screen.getByRole('button', { name: /kick player/i }))
    const dialog = () => screen.getByRole('alertdialog', { name: 'SERVER 04: ADMIN' })
    expect(dialog()).toHaveTextContent('REMOVING PLAYER...')
    expect(dialog()).not.toHaveTextContent('ERROR')

    advance(1_850)
    expect(dialog()).toHaveTextContent('ERROR: PLAYER CANNOT BE REMOVED.')
    expect(dialog()).not.toHaveTextContent('HOST')

    advance(1_600)
    expect(dialog()).toHaveTextContent('YOU CANNOT REMOVE THE HOST.')
    expect(within(serverLog()).getByText('YOU CANNOT REMOVE THE HOST.')).toBeInTheDocument()

    // It is still here, and now the server admits what it is.
    expect(intruderSlot()).toHaveAccessibleName('Slot 13, PLAYER_13, host, connected')
    expect(playerCount()).toHaveAccessibleName('13 of 12 players')
    expect(within(profile()).getByText('HOST')).toBeInTheDocument()

    advance(900)
    fireEvent.click(within(dialog()).getByRole('button', { name: /ok/i }))
    expect(screen.queryByRole('alertdialog', { name: 'SERVER 04: ADMIN' })).not.toBeInTheDocument()
    expect(useGameStore.getState().flags['kickAttempts']).toBe(1)
  })

  it('ignores a second kick while the first is still running', () => {
    arrive()
    fireEvent.click(intruderSlot())
    advance(PROFILE_TOTAL_MS + 100)
    const kick = screen.getByRole('button', { name: /kick player/i })
    fireEvent.click(kick)
    fireEvent.click(kick)
    expect(useIntruderStore.getState().kickAttempts).toBe(1)
  })

  it('does not block leaving the server during the kick', () => {
    arrive()
    fireEvent.click(intruderSlot())
    advance(PROFILE_TOTAL_MS + 100)
    fireEvent.click(screen.getByRole('button', { name: /kick player/i }))
    advance(500)
    fireEvent.click(screen.getByRole('button', { name: /leave server/i }))
    expect(useSceneStore.getState().current).toBe('menu')
  })
})
