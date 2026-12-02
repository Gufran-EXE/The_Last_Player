import { ErrorBoundary } from '@/app/ErrorBoundary'
import { SceneRouter } from '@/app/SceneRouter'
import { CrtOverlay } from '@/components/horror/CrtOverlay'
import { DebugOverlay } from '@/features/diagnostics/DebugOverlay'
import { useApplySettings } from '@/hooks/useApplySettings'

export function App() {
  useApplySettings()
  return (
    <>
      <ErrorBoundary>
        <SceneRouter />
      </ErrorBoundary>
      <CrtOverlay />
      {import.meta.env.DEV && <DebugOverlay />}
    </>
  )
}
