import { useState } from 'react'
import { sceneManager } from '@/app/SceneManager'
import { Button, FictionFooter, Modal, Window } from '@/components/ui'
import { SettingsPanel } from '@/features/settings/SettingsPanel'
import { manualSave } from '@/game/core/checkpoint'
import { isPersistent } from '@/utils/storage'
import { resumeGame } from './overlayControls'

/**
 * Esc pause menu (safety.md section 4): Resume, Settings, Save, Return to title. Progress is
 * auto-saved, so Return to title needs no confirmation.
 */
export function PauseMenu() {
  const [settings, setSettings] = useState(false)
  const [saved, setSaved] = useState(false)

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-void/80 p-6" onClick={(e) => e.stopPropagation()}>
      <div className="w-full max-w-sm">
        <Window title="Paused">
          <div className="flex flex-col items-stretch gap-3">
            <Button autoFocus onClick={resumeGame}>
              Resume
            </Button>
            <Button onClick={() => setSettings(true)}>Settings</Button>
            <Button
              onClick={() => {
                manualSave()
                setSaved(true)
              }}
            >
              {saved ? 'Saved' : 'Save'}
            </Button>
            <Button onClick={() => sceneManager.go('menu')}>Return to title</Button>
          </div>
          {!isPersistent() && <p className="mt-4 text-amber">Progress will not be saved.</p>}
        </Window>
        <FictionFooter className="mt-3" />
      </div>
      {settings && (
        <Modal title="Settings" onClose={() => setSettings(false)} className="max-w-2xl">
          <SettingsPanel onClose={() => setSettings(false)} />
        </Modal>
      )}
    </div>
  )
}
