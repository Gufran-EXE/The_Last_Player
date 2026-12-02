import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

vi.mock('howler', () => import('./mocks/howler'))

// jsdom does not implement object URLs.
URL.createObjectURL = vi.fn(() => 'blob:mock')
URL.revokeObjectURL = vi.fn()

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})
