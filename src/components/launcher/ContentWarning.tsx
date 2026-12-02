import { FIRST_SCREEN, sceneManager } from '@/app/SceneManager'
import { audioManager } from '@/audio/AudioManager'
import { Button, FictionFooter, Window } from '@/components/ui'
import { useGameStore } from '@/store/gameStore'

const THEMES = [
  'Psychological horror and sustained tension',
  'Flickering lights and screen distortion',
  'Sudden loud sounds',
  'Themes of loss, disappearance and replaced identity',
]

/** First-launch warning. Accepting it also unlocks audio (a user gesture is required). */
export function ContentWarning() {
  const accept = () => {
    useGameStore.getState().acceptContentWarning()
    audioManager.unlock()
    sceneManager.go(FIRST_SCREEN)
  }

  return (
    <main className="flex h-full items-center justify-center bg-void p-6">
      <div className="w-full max-w-xl">
        <Window title="Content warning">
          <h1 className="font-title text-3xl uppercase tracking-[0.3em] text-bone">The Last Player</h1>
          <p className="mt-4 text-term">This game contains:</p>
          <ul className="mt-2 list-inside list-disc text-bone">
            {THEMES.map((theme) => (
              <li key={theme}>{theme}</li>
            ))}
          </ul>
          <p className="mt-4 text-grey">
            Press Esc at any time during play to pause. Settings for reduced motion and reduced flashing are
            available in the game.
          </p>
          <div className="mt-6 flex justify-end">
            <Button autoFocus onClick={accept}>
              I understand
            </Button>
          </div>
        </Window>
        <FictionFooter className="mt-4" />
      </div>
    </main>
  )
}
