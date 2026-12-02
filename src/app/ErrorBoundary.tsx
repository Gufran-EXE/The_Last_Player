import { Component, type ErrorInfo, type ReactNode } from 'react'
import { sceneManager } from '@/app/SceneManager'
import { Button, Window } from '@/components/ui'
import { reportError } from '@/utils/errors'

interface ErrorBoundaryProps {
  children: ReactNode
  /** Short name of the area, shown in the error window. */
  label?: string
}

interface ErrorBoundaryState {
  error: Error | null
}

/**
 * Catches render errors and shows an in-frame error window (never a native dialog).
 * "Return to title" recovers the app to the main menu.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    reportError(`ErrorBoundary:${this.props.label ?? 'app'}`, error, true)
    if (info.componentStack && import.meta.env.DEV) {
      reportError('ErrorBoundary.componentStack', info.componentStack)
    }
  }

  private recover = () => {
    this.setState({ error: null })
    sceneManager.recover()
  }

  override render(): ReactNode {
    if (!this.state.error) return this.props.children
    return (
      <main role="alert" className="flex h-full items-center justify-center bg-void p-6">
        <Window title="DUSTLINE CLIENT: error" tone="danger" role="alertdialog" className="w-full max-w-lg">
          <p className="text-blood-hot">The client hit an error in {this.props.label ?? 'the game'}.</p>
          <p className="mt-2 break-words text-grey">{this.state.error.message}</p>
          <div className="mt-6 flex justify-end">
            <Button autoFocus onClick={this.recover}>
              Return to title
            </Button>
          </div>
        </Window>
      </main>
    )
  }
}
