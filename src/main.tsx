import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/vt323/latin-400.css'
import '@fontsource/cormorant-sc/latin-600.css'
import '@fontsource/cormorant-sc/latin-700.css'
import { App } from '@/app/App'
import { startSceneManager } from '@/app/SceneManager'
import { audioManager } from '@/audio/AudioManager'
import { installGlobalErrorHandlers } from '@/utils/errors'
import '@/styles/index.css'

installGlobalErrorHandlers()
audioManager.bindSettings()
startSceneManager()

// Browsers only allow sound after a user gesture. Returning players skip the content warning,
// so unlock audio on their first click or key press, wherever it happens.
const unlockAudio = () => {
  audioManager.unlock()
  window.removeEventListener('pointerdown', unlockAudio)
  window.removeEventListener('keydown', unlockAudio)
}
window.addEventListener('pointerdown', unlockAudio)
window.addEventListener('keydown', unlockAudio)

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
