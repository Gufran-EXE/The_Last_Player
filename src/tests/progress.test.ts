import { beforeEach, describe, expect, it } from 'vitest'
import { createInitialRun, useGameStore } from '@/store/gameStore'
import { useInventoryStore } from '@/store/inventoryStore'
import { useJournalStore } from '@/store/journalStore'
import { hasAnyProgress, resetAllProgress, startNewRun } from '@/store/progress'
import { useSanityStore } from '@/store/sanityStore'
import { getDefaultSettings, useSettingsStore } from '@/store/settingsStore'

function seedProgress() {
  useGameStore.setState({
    ...createInitialRun(),
    act: 2,
    handle: 'TESTER',
    endingsSeen: ['END_RELEASE'],
    contentWarningAccepted: true,
  })
  useInventoryStore.getState().addItem('keycard')
  useJournalStore.getState().collectClue('log_01')
  useSanityStore.getState().set(40)
}

beforeEach(() => {
  useGameStore.setState({ ...createInitialRun(), endingsSeen: [], contentWarningAccepted: false })
  useInventoryStore.getState().reset()
  useJournalStore.getState().reset()
  useSanityStore.getState().reset()
  useSettingsStore.setState(getDefaultSettings())
})

describe('progress actions', () => {
  it('reports whether there is anything to erase', () => {
    expect(hasAnyProgress()).toBe(false)
    seedProgress()
    expect(hasAnyProgress()).toBe(true)
  })

  it('startNewRun clears the run but keeps seen endings', () => {
    seedProgress()
    startNewRun()
    expect(useGameStore.getState().act).toBe(0)
    expect(useInventoryStore.getState().items).toEqual([])
    expect(useJournalStore.getState().collected).toEqual({})
    expect(useSanityStore.getState().value).toBe(100)
    expect(useGameStore.getState().endingsSeen).toEqual(['END_RELEASE'])
  })

  it('resetAllProgress erases everything, but keeps settings and the content-warning choice', () => {
    seedProgress()
    useSettingsStore.getState().setVolume('master', 0.2)
    resetAllProgress()
    const game = useGameStore.getState()
    expect(game.act).toBe(0)
    expect(game.endingsSeen).toEqual([])
    expect(game.handle).toBe('GUEST_04')
    expect(game.contentWarningAccepted).toBe(true)
    expect(useSettingsStore.getState().volume.master).toBe(0.2)
    expect(hasAnyProgress()).toBe(false)
  })
})
