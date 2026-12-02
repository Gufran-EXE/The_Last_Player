export const DEFAULT_HANDLE = 'GUEST_04'
export const HANDLE_MAX_LENGTH = 16

const HANDLE_PATTERN = /^[A-Za-z0-9_-]{1,16}$/

export function isValidHandle(value: string): boolean {
  return HANDLE_PATTERN.test(value)
}

/** Strip disallowed characters and clamp length. Used while typing. */
export function sanitizeHandle(value: string): string {
  return value.replace(/[^A-Za-z0-9_-]/g, '').slice(0, HANDLE_MAX_LENGTH)
}
