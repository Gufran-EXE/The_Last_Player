/**
 * Central, local-only error reporting. Nothing is sent over the network.
 * Errors are kept in a small in-memory ring buffer and fanned out to subscribers
 * (for example the dev debug overlay).
 */

export interface ReportedError {
  id: number
  source: string
  message: string
  fatal: boolean
}

type ErrorListener = (error: ReportedError) => void

const MAX_LOG = 50
const log: ReportedError[] = []
const listeners = new Set<ErrorListener>()
let nextId = 1

function toMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  if (typeof error === 'string') return error
  try {
    return JSON.stringify(error)
  } catch {
    return 'Unknown error'
  }
}

export function reportError(source: string, error: unknown, fatal = false): ReportedError {
  const entry: ReportedError = { id: nextId++, source, message: toMessage(error), fatal }
  log.push(entry)
  if (log.length > MAX_LOG) log.shift()
  if (import.meta.env.DEV) {
    // eslint-disable-next-line no-console
    console.error(`[${source}]`, error)
  }
  for (const listener of [...listeners]) {
    try {
      listener(entry)
    } catch {
      // A broken listener must never break error reporting.
    }
  }
  return entry
}

export function getErrorLog(): readonly ReportedError[] {
  return log
}

export function clearErrorLog(): void {
  log.length = 0
}

export function subscribeToErrors(listener: ErrorListener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Route uncaught errors and unhandled rejections into reportError. Returns a cleanup function. */
export function installGlobalErrorHandlers(target: Window = window): () => void {
  const onError = (event: ErrorEvent) => {
    reportError('window.onerror', event.error ?? event.message)
  }
  const onRejection = (event: PromiseRejectionEvent) => {
    reportError('unhandledrejection', event.reason)
  }
  target.addEventListener('error', onError)
  target.addEventListener('unhandledrejection', onRejection)
  return () => {
    target.removeEventListener('error', onError)
    target.removeEventListener('unhandledrejection', onRejection)
  }
}
