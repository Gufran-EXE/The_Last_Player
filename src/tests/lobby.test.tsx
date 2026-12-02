import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '@/app/App'
import { audioManager } from '@/audio/AudioManager'
import { createInitialRun, useGameStore } from '@/store/gameStore'
import { useLobbyStore } from '@/store/lobbyStore'
import { useSceneStore } from '@/store/sceneStore'
import { getDefaultSettings, useSettingsStore } from '@/store/settingsStore'
import { useUiStore } from '@/store/uiStore'

const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms)
  })

/** Long enough for the first-visit connection sequence (about 4.1 s). */
const connect = () => advance(4500)

function renderLobby() {
  useSceneStore.setState({ current: 'lobby', previous: null, transition: 'cut' })
  return render(<App />)
}

const slotButton = (name: RegExp) => screen.getByRole('button', { name })
const readyButton = () => screen.getByRole('button', { name: /^\[ ready \]$/i })
const startButton = () => screen.getByRole('button', { name: /start match/i })
const serverLog = () => screen.getByRole('log', { name: 'Server log' })

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] })
  audioManager.dispose()
  useGameStore.setState({ ...createInitialRun(), endingsSeen: [], contentWarningAccepted: true })
  useSettingsStore.setState({ ...getDefaultSettings(), reduceMotion: true })
  useUiStore.getState().reset()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('lobby: abandoned at first', () => {
  it('opens with twelve empty slots, nobody online, and a connection in progress', () => {
    renderLobby()
    expect(screen.getAllByRole('button', { name: /^Slot \d+, open$/ })).toHaveLength(12)
    expect(screen.getByLabelText('0 of 12 players')).toBeInTheDocument()
    expect(screen.getByText('CONNECTING...')).toBeInTheDocument()
    expect(readyButton()).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByRole('textbox', { name: 'Chat message' })).toBeDisabled()
  })

  it('shows the server details on the left', () => {
    renderLobby()
    const server = screen.getByRole('region', { name: 'Server' })
    expect(within(server).getByText('Dustline Server 04')).toBeInTheDocument()
    expect(within(server).getByText('DL_HOLLOW')).toBeInTheDocument()
    expect(within(server).getByText('QUALITY')).toBeInTheDocument()
    expect(within(server).getByText('PING')).toBeInTheDocument()
  })

  it('connects, and the player takes the first slot', () => {
    renderLobby()
    connect()
    expect(slotButton(/^Slot 1, GUEST_04, you, not ready$/)).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /^Slot \d+, open$/ })).toHaveLength(11)
    expect(screen.getByLabelText('1 of 12 players')).toBeInTheDocument()
    expect(screen.getByText('ONLINE - IDLE')).toBeInTheDocument()
    expect(within(serverLog()).getByText('Slot assigned.')).toBeInTheDocument()
    expect(within(serverLog()).getByText('Player connected: GUEST_04')).toBeInTheDocument()
    expect(within(screen.getByRole('log', { name: 'Chat' })).getByText(/Welcome to Dustline Server 04/)).toBeInTheDocument()
  })

  it('connects faster for a returning player', () => {
    useGameStore.setState({ flags: { lobbySeen: true } })
    renderLobby()
    advance(2000)
    expect(slotButton(/^Slot 1, GUEST_04, you/)).toBeInTheDocument()
  })

  it('posts a background server message now and then', () => {
    renderLobby()
    connect()
    const before = within(serverLog()).getAllByRole('listitem').length
    advance(15_000)
    expect(within(serverLog()).getAllByRole('listitem').length).toBeGreaterThan(before)
  })

  it('filters the log by channel', () => {
    renderLobby()
    connect()
    fireEvent.click(screen.getByRole('tab', { name: 'SYSTEM' }))
    expect(within(serverLog()).getByText('Slot assigned.')).toBeInTheDocument()
    expect(within(serverLog()).queryByText('Player connected: GUEST_04')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: 'ACTIVITY' }))
    expect(within(serverLog()).getByText('Player connected: GUEST_04')).toBeInTheDocument()
    expect(within(serverLog()).queryByText('Slot assigned.')).not.toBeInTheDocument()
  })
})

describe('lobby: inspecting slots', () => {
  it('shows who last sat in an empty slot', () => {
    renderLobby()
    connect()
    // Slot N belonged to the Nth of the Twelve. The 4th was MOTHBOX.
    fireEvent.click(slotButton(/^Slot 4, open$/))
    const inspector = screen.getByRole('region', { name: 'Inspect slot' })
    expect(within(inspector).getByText('OPEN')).toBeInTheDocument()
    expect(within(inspector).getByText('MOTHBOX')).toBeInTheDocument()
    expect(within(inspector).getByText('"listen, did you hear that?"')).toBeInTheDocument()
    expect(slotButton(/^Slot 4, open$/)).toHaveAttribute('aria-pressed', 'true')
  })

  it('shows your own slot and who sat there before you', () => {
    renderLobby()
    connect()
    fireEvent.click(slotButton(/^Slot 1, GUEST_04/))
    const inspector = screen.getByRole('region', { name: 'Inspect slot' })
    expect(within(inspector).getByText('OCCUPIED (YOU)')).toBeInTheDocument()
    expect(within(inspector).getByText('NIGHTJAR')).toBeInTheDocument()
  })

  it('asks for a selection before one is made', () => {
    renderLobby()
    expect(screen.getByText('Select a slot to inspect it.')).toBeInTheDocument()
  })

  it('moves between slots with the arrow keys', () => {
    renderLobby()
    const first = slotButton(/^Slot 1, open$/)
    first.focus()
    fireEvent.keyDown(first, { key: 'ArrowRight' })
    expect(slotButton(/^Slot 2, open$/)).toHaveFocus()
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'ArrowDown' })
    expect(slotButton(/^Slot 6, open$/)).toHaveFocus()
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'End' })
    expect(slotButton(/^Slot 12, open$/)).toHaveFocus()
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'Home' })
    expect(slotButton(/^Slot 1, open$/)).toHaveFocus()
  })
})

describe('lobby: ready, start, leave', () => {
  it('cannot ready up before connecting', () => {
    renderLobby()
    fireEvent.click(readyButton())
    expect(within(serverLog()).getByText('Still connecting to the server.')).toBeInTheDocument()
  })

  it('toggles ready', () => {
    renderLobby()
    connect()
    fireEvent.click(readyButton())
    expect(slotButton(/^Slot 1, GUEST_04, you, ready$/)).toBeInTheDocument()
    expect(readyButton()).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('All players ready.')).toBeInTheDocument()
    fireEvent.click(readyButton())
    expect(slotButton(/not ready$/)).toBeInTheDocument()
  })

  it('explains why Start does nothing until you are ready', () => {
    renderLobby()
    connect()
    expect(startButton()).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(startButton())
    expect(within(serverLog()).getByText(/Cannot start: Ready up first/)).toBeInTheDocument()
    expect(useSceneStore.getState().current).toBe('lobby')
    expect(useLobbyStore.getState().countdown).toBeNull()
  })

  it('counts down 3, 2, 1 and then starts the game', () => {
    // PLAYER_13 has already arrived (see intruder.test.tsx for the first-time case).
    useGameStore.setState({ flags: { player13Seen: true } })
    renderLobby()
    connect()
    fireEvent.click(readyButton())
    fireEvent.click(startButton())
    expect(useLobbyStore.getState().countdown).toBe(3)
    expect(screen.getByText('MATCH STARTING 3')).toBeInTheDocument()

    advance(1000)
    expect(useLobbyStore.getState().countdown).toBe(2)
    advance(1000)
    expect(useLobbyStore.getState().countdown).toBe(1)
    expect(useSceneStore.getState().current).toBe('lobby')
    advance(1000)

    expect(useSceneStore.getState().current).toBe('game')
    expect(useGameStore.getState().act).toBe(1)
    expect(useGameStore.getState().flags['lobbySeen']).toBe(true)
  })

  it('aborts the countdown if you un-ready', () => {
    useGameStore.setState({ flags: { player13Seen: true } })
    renderLobby()
    connect()
    fireEvent.click(readyButton())
    fireEvent.click(startButton())
    advance(1000)
    fireEvent.click(readyButton())
    expect(useLobbyStore.getState().countdown).toBeNull()
    expect(within(serverLog()).getByText('Match start aborted.')).toBeInTheDocument()
    advance(5000)
    expect(useSceneStore.getState().current).toBe('lobby')
  })

  it('leaves the server and returns to the launcher', () => {
    renderLobby()
    connect()
    fireEvent.click(screen.getByRole('button', { name: /leave server/i }))
    expect(useSceneStore.getState().current).toBe('menu')
  })
})

describe('lobby: handle and chat', () => {
  it('rejects an invalid handle and cannot ready with it', () => {
    renderLobby()
    connect()
    const input = screen.getByLabelText('Handle')
    fireEvent.change(input, { target: { value: '' } })
    expect(screen.getByRole('alert')).toBeInTheDocument()
    fireEvent.click(readyButton())
    expect(within(serverLog()).getByText('Your handle is not valid.')).toBeInTheDocument()
    expect(slotButton(/^Slot 1, GUEST_04, you, not ready$/)).toBeInTheDocument()
  })

  it('strips unsafe characters and renames your slot live', () => {
    renderLobby()
    connect()
    fireEvent.change(screen.getByLabelText('Handle'), { target: { value: 'new name!' } })
    expect(screen.getByLabelText('Handle')).toHaveValue('newname')
    expect(slotButton(/^Slot 1, newname, you/)).toBeInTheDocument()
    expect(useGameStore.getState().handle).toBe('newname')
  })

  it('locks the handle while ready', () => {
    renderLobby()
    connect()
    fireEvent.click(readyButton())
    expect(screen.getByLabelText('Handle')).toBeDisabled()
  })

  it('sends chat locally, and nobody answers', () => {
    renderLobby()
    connect()
    const box = screen.getByRole('textbox', { name: 'Chat message' })
    fireEvent.change(box, { target: { value: 'hello?' } })
    fireEvent.submit(box.closest('form') as HTMLFormElement)
    const chat = screen.getByRole('log', { name: 'Chat' })
    expect(within(chat).getByText('hello?')).toBeInTheDocument()
    expect(within(chat).getByText(/GUEST_04:/)).toBeInTheDocument()
    expect(box).toHaveValue('')

    advance(1000)
    expect(within(serverLog()).getByText('Chat relay: delivered to 0 players.')).toBeInTheDocument()
  })

  it('ignores empty chat messages', () => {
    renderLobby()
    connect()
    const box = screen.getByRole('textbox', { name: 'Chat message' })
    fireEvent.change(box, { target: { value: '   ' } })
    fireEvent.submit(box.closest('form') as HTMLFormElement)
    expect(within(screen.getByRole('log', { name: 'Chat' })).queryByText(/GUEST_04:/)).not.toBeInTheDocument()
  })
})
