/**
 * Pointer lock for mouse look (tech.md section 7). The cursor is only captured after a click on
 * the game view, and is always released for menus, logs and puzzles (design.md section 5).
 */

let target: HTMLElement | null = null
let expectRelease = false
let enabled = true

/** Development-only (automated tests): never capture the mouse. */
export function setPointerLockEnabled(value: boolean): void {
  enabled = value
}

export function setPointerTarget(el: HTMLElement | null): void {
  target = el
}

export function isLocked(): boolean {
  return document.pointerLockElement !== null && document.pointerLockElement === target
}

/** Must be called from a user gesture (a click or key press). Failures are ignored. */
export function lockPointer(): void {
  if (!enabled || !target || isLocked()) return
  try {
    const result: unknown = target.requestPointerLock()
    if (result instanceof Promise) result.catch(() => undefined)
  } catch {
    // Not supported or refused. The game stays playable with the keyboard.
  }
}

/** Release on purpose (for a menu or log). The release is then not treated as "pause". */
export function releasePointer(): void {
  if (!document.pointerLockElement) return
  expectRelease = true
  document.exitPointerLock()
}

/** True once if the last release was ours, not the player pressing Esc. */
export function consumeExpectedRelease(): boolean {
  const value = expectRelease
  expectRelease = false
  return value
}
