import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { App } from '@/app/App'
import { sceneManager } from '@/app/SceneManager'
import { audioManager } from '@/audio/AudioManager'
import { createInitialRun, useGameStore } from '@/store/gameStore'
import { useSceneStore } from '@/store/sceneStore'
import { getDefaultSettings, useSettingsStore } from '@/store/settingsStore'
import { useUiStore } from '@/store/uiStore'

beforeEach(() => {
  useGameStore.setState({ ...createInitialRun(), endingsSeen: [], contentWarningAccepted: false })
  // Reduced motion keeps scene transitions short and deterministic in jsdom.
  useSettingsStore.setState({ ...getDefaultSettings(), reduceMotion: true })
  useUiStore.getState().reset()
  useSceneStore.setState({ current: 'contentWarning', previous: null, transition: 'cut' })
  audioManager.dispose()
})

describe('App shell', () => {
  it('shows the content warning first, then goes straight to the main menu with no intro', async () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: /the last player/i })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /i understand/i }))
    expect(await screen.findByRole('menuitem', { name: /start game/i }, { timeout: 2000 })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /skip intro/i })).not.toBeInTheDocument()
    expect(useGameStore.getState().contentWarningAccepted).toBe(true)
    expect(audioManager.isUnlocked).toBe(true)
  })

  it('lets the player skip the cinematic with Esc and reach the server browser menu', async () => {
    useSceneStore.setState({ current: 'boot' })
    render(<App />)
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(await screen.findByRole('menuitem', { name: /start game/i }, { timeout: 2000 })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: /continue game/i })).not.toBeInTheDocument()
  })

  it('lets the player skip with the Skip button', async () => {
    useSceneStore.setState({ current: 'boot' })
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /skip intro/i }))
    expect(await screen.findByRole('menuitem', { name: /start game/i }, { timeout: 2000 })).toBeInTheDocument()
  })

  it('starts on pure black and asks for a key press when audio is still locked', async () => {
    useSceneStore.setState({ current: 'boot' })
    render(<App />)
    expect(screen.getByText(/press any key/i)).toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'x' })
    expect(screen.queryByText(/press any key/i)).not.toBeInTheDocument()
    expect(audioManager.isUnlocked).toBe(true)
  })

  it('refuses illegal scene jumps without changing the screen', async () => {
    render(<App />)
    expect(sceneManager.go('game')).toBe(false)
    expect(useSceneStore.getState().current).toBe('contentWarning')
  })

  it('validates the handle in the lobby', async () => {
    useSceneStore.setState({ current: 'lobby' })
    render(<App />)
    const input = screen.getByLabelText('Handle')
    fireEvent.change(input, { target: { value: '' } })
    expect(screen.getByRole('alert')).toBeInTheDocument()
    fireEvent.change(input, { target: { value: 'bad name!' } })
    expect(input).toHaveValue('badname')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
