import { Howl } from 'howler'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { App } from '@/app/App'
import { audioManager } from '@/audio/AudioManager'
import { createInitialRun, useGameStore } from '@/store/gameStore'
import { useInventoryStore } from '@/store/inventoryStore'
import { useJournalStore } from '@/store/journalStore'
import { useSanityStore } from '@/store/sanityStore'
import { useSceneStore } from '@/store/sceneStore'
import { getDefaultSettings, useSettingsStore } from '@/store/settingsStore'
import { useUiStore } from '@/store/uiStore'

const MockHowl = Howl as unknown as { instances: { playCount: number }[]; reset(): void }
const totalPlays = () => MockHowl.instances.reduce((sum, h) => sum + h.playCount, 0)

function seedSave() {
  useGameStore.setState({
    ...createInitialRun(),
    act: 2,
    zone: 'stationNine',
    handle: 'TESTER',
    stats: { playMs: 120_000, catches: 0, deaths: 0 },
    contentWarningAccepted: true,
  })
}

function renderLauncher() {
  useSceneStore.setState({ current: 'menu', previous: null, transition: 'cut' })
  return render(<App />)
}

const menuItem = (name: RegExp) => screen.getByRole('menuitem', { name })

beforeEach(() => {
  MockHowl.reset()
  audioManager.dispose()
  useGameStore.setState({ ...createInitialRun(), endingsSeen: [], contentWarningAccepted: true })
  useInventoryStore.getState().reset()
  useJournalStore.getState().reset()
  useSanityStore.getState().reset()
  // Reduced motion keeps transitions short and deterministic in jsdom.
  useSettingsStore.setState({ ...getDefaultSettings(), reduceMotion: true })
  useUiStore.getState().reset()
})

describe('launcher display', () => {
  it('shows logo, developer, version, connection status and last played for a new player', async () => {
    renderLauncher()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/the last player/i)
    expect(screen.getAllByText(/hollowlight interactive/i).length).toBeGreaterThan(0)
    expect(screen.getByText(/DUSTLINE CLIENT v1\.04/)).toBeInTheDocument()
    expect(screen.getByText(/CONNECTION: NO SIGNAL/)).toBeInTheDocument()
    expect(screen.getByText('2004-11-13 02:46')).toBeInTheDocument()
    expect(await screen.findByText('NO RESPONSE', undefined, { timeout: 3000 })).toBeInTheDocument()
  })

  it('shows Start, Settings, Credits and Exit, and hides Continue without a valid save', () => {
    renderLauncher()
    expect(menuItem(/start game/i)).toBeInTheDocument()
    expect(menuItem(/settings/i)).toBeInTheDocument()
    expect(menuItem(/credits/i)).toBeInTheDocument()
    expect(menuItem(/exit simulation/i)).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: /continue game/i })).not.toBeInTheDocument()
  })

  it('shows Continue with the save details, and an in-fiction last played time, for a valid save', () => {
    seedSave()
    renderLauncher()
    expect(menuItem(/continue game/i)).toHaveTextContent(/TESTER · ACT II · STATION NINE/)
    expect(screen.getByText('2004-11-13 02:48')).toBeInTheDocument()
  })

  it('does not offer Continue for a corrupt save', () => {
    useGameStore.setState({ ...createInitialRun(), act: 2, handle: 'bad handle!' })
    renderLauncher()
    expect(screen.queryByRole('menuitem', { name: /continue game/i })).not.toBeInTheDocument()
  })

  it('shows a hint line on hover and plays hover and click sounds', () => {
    audioManager.unlock()
    renderLauncher()
    const start = menuItem(/start game/i)
    const before = totalPlays()
    fireEvent.pointerEnter(start)
    expect(screen.getByText('> Connect to Dustline Server 04.')).toBeInTheDocument()
    expect(totalPlays()).toBeGreaterThan(before)
    const afterHover = totalPlays()
    fireEvent.click(start)
    expect(totalPlays()).toBeGreaterThan(afterHover)
  })

  it('moves focus with the arrow keys, starting on the main action', () => {
    renderLauncher()
    expect(menuItem(/start game/i)).toHaveFocus()
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'ArrowDown' })
    expect(menuItem(/settings/i)).toHaveFocus()
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'ArrowUp' })
    expect(menuItem(/start game/i)).toHaveFocus()
  })
})

describe('start and continue', () => {
  it('Start game begins a new run and goes to the lobby when there is no save', () => {
    renderLauncher()
    fireEvent.click(menuItem(/start game/i))
    expect(useSceneStore.getState().current).toBe('lobby')
  })

  it('Start game asks before replacing a save, and Cancel keeps it', () => {
    seedSave()
    renderLauncher()
    fireEvent.click(menuItem(/start game/i))
    const dialog = screen.getByRole('alertdialog', { name: /start a new game/i })
    fireEvent.click(within(dialog).getByRole('button', { name: /cancel/i }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(useGameStore.getState().act).toBe(2)
    expect(useSceneStore.getState().current).toBe('menu')
  })

  it('Replace save starts over and goes to the lobby', () => {
    seedSave()
    renderLauncher()
    fireEvent.click(menuItem(/start game/i))
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: /replace save/i }))
    expect(useGameStore.getState().act).toBe(0)
    expect(useSceneStore.getState().current).toBe('lobby')
  })

  it('Continue goes straight into the game without touching the save', () => {
    seedSave()
    renderLauncher()
    fireEvent.click(menuItem(/continue game/i))
    expect(useSceneStore.getState().current).toBe('game')
    expect(useGameStore.getState().act).toBe(2)
  })
})

describe('settings panel', () => {
  const open = () => {
    renderLauncher()
    fireEvent.click(menuItem(/settings/i))
    return screen.getByRole('dialog', { name: /settings/i })
  }

  it('changes master, music and effects volume', () => {
    open()
    fireEvent.change(screen.getByLabelText('Master volume'), { target: { value: '0.3' } })
    fireEvent.change(screen.getByLabelText('Music volume'), { target: { value: '0.4' } })
    fireEvent.change(screen.getByLabelText('Effects volume'), { target: { value: '0.5' } })
    const { volume } = useSettingsStore.getState()
    expect(volume.master).toBe(0.3)
    expect(volume.ambience).toBe(0.4)
    expect(volume.sfx).toBe(0.5)
    expect(volume.ui).toBe(0.5)
    expect(screen.getByText('30%')).toBeInTheDocument()
  })

  it('changes mouse sensitivity', () => {
    open()
    fireEvent.change(screen.getByLabelText('Mouse sensitivity'), { target: { value: '2.5' } })
    expect(useSettingsStore.getState().sensitivity).toBe(2.5)
    expect(screen.getByText('2.5x')).toBeInTheDocument()
  })

  it('changes graphics quality and supports arrow keys', () => {
    open()
    fireEvent.click(screen.getByRole('radio', { name: 'HIGH' }))
    expect(useSettingsStore.getState().quality).toBe('high')
    fireEvent.keyDown(screen.getByRole('radiogroup'), { key: 'ArrowLeft' })
    expect(useSettingsStore.getState().quality).toBe('medium')
  })

  it('toggles motion effects and flicker effects', () => {
    open()
    const motion = screen.getByRole('switch', { name: /motion effects/i })
    expect(motion).toHaveAttribute('aria-checked', 'false')
    fireEvent.click(motion)
    expect(useSettingsStore.getState().reduceMotion).toBe(false)
    expect(motion).toHaveAttribute('aria-checked', 'true')

    fireEvent.click(screen.getByRole('switch', { name: /flicker effects/i }))
    expect(useSettingsStore.getState().reduceFlashing).toBe(true)
  })

  it('closes with Esc, the close button and the Close button', () => {
    const dialog = open()
    fireEvent.keyDown(dialog, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    fireEvent.click(menuItem(/settings/i))
    fireEvent.click(screen.getByRole('button', { name: /close settings/i }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    fireEvent.click(menuItem(/settings/i))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^\[ close \]$/i }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('returns focus to the Settings item after closing', () => {
    const dialog = open()
    fireEvent.keyDown(dialog, { key: 'Escape' })
    expect(menuItem(/settings/i)).toHaveFocus()
  })

  it('disables reset when there is no progress', () => {
    open()
    expect(screen.getByRole('button', { name: /reset progress/i })).toBeDisabled()
    expect(screen.getByText('NO SAVED PROGRESS')).toBeInTheDocument()
  })

  it('needs two confirmations to reset, then erases progress and hides Continue', () => {
    seedSave()
    useInventoryStore.getState().addItem('keycard')
    useGameStore.setState({ endingsSeen: ['END_RELEASE'] })
    useSettingsStore.getState().setVolume('master', 0.2)
    open()

    fireEvent.click(screen.getByRole('button', { name: /reset progress/i }))
    fireEvent.click(within(screen.getByRole('alertdialog', { name: /confirm reset/i })).getByRole('button', { name: /continue/i }))
    // Nothing is erased until the final confirmation.
    expect(useGameStore.getState().act).toBe(2)

    fireEvent.click(within(screen.getByRole('alertdialog', { name: /final confirmation/i })).getByRole('button', { name: /erase now/i }))
    expect(screen.getByRole('status')).toHaveTextContent('PROGRESS ERASED.')
    expect(useGameStore.getState().act).toBe(0)
    expect(useGameStore.getState().endingsSeen).toEqual([])
    expect(useInventoryStore.getState().items).toEqual([])
    // Settings are not progress.
    expect(useSettingsStore.getState().volume.master).toBe(0.2)

    fireEvent.click(screen.getByRole('button', { name: /close settings/i }))
    expect(screen.queryByRole('menuitem', { name: /continue game/i })).not.toBeInTheDocument()
  })

  it('cancelling a reset keeps progress', () => {
    seedSave()
    open()
    fireEvent.click(screen.getByRole('button', { name: /reset progress/i }))
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: /cancel/i }))
    expect(useGameStore.getState().act).toBe(2)
    expect(screen.getByRole('button', { name: /reset progress/i })).toBeEnabled()
  })
})

describe('credits and exit', () => {
  it('opens and closes the credits', () => {
    renderLauncher()
    fireEvent.click(menuItem(/credits/i))
    const dialog = screen.getByRole('dialog', { name: /credits/i })
    expect(within(dialog).getByText(/Elias Ward/)).toBeInTheDocument()
    expect(within(dialog).getByText(/PLAYER_13 .* NOT FOUND/)).toBeInTheDocument()
    fireEvent.keyDown(dialog, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('Exit simulation confirms, shows the terminated screen, and can reconnect', () => {
    renderLauncher()
    fireEvent.click(menuItem(/exit simulation/i))
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: /^\[ exit \]$/i }))
    expect(screen.getByText('Session terminated.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /reconnect/i }))
    expect(screen.queryByText('Session terminated.')).not.toBeInTheDocument()
    expect(menuItem(/start game/i)).toHaveFocus()
  })

  it('Stay keeps the player in the launcher', () => {
    renderLauncher()
    fireEvent.click(menuItem(/exit simulation/i))
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: /stay/i }))
    expect(screen.queryByText('Session terminated.')).not.toBeInTheDocument()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })
})
