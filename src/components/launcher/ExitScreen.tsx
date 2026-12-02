import { useEffect } from 'react'
import { audioManager } from '@/audio/AudioManager'
import { Button } from '@/components/ui'

/**
 * "Exit Simulation" end state. The game never closes the tab or navigates away on its own
 * (safety.md), so this is an in-fiction goodbye with a way back in.
 */
export function ExitScreen({ onReconnect }: { onReconnect: () => void }) {
  useEffect(() => {
    audioManager.play('fx.static', { volume: 0.5 })
  }, [])

  return (
    <main className="fixed inset-0 z-30 flex flex-col items-center justify-center gap-6 bg-black p-6 text-center">
      <p role="status" className="text-glow-green text-3xl tracking-[0.3em] text-term uppercase">
        Session terminated.
      </p>
      <p className="max-w-md text-xl text-term-dim">
        Connection closed by host. Your progress is saved. You can close this tab at any time.
      </p>
      <Button autoFocus onClick={onReconnect}>
        Reconnect
      </Button>
    </main>
  )
}
