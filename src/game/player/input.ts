/**
 * Keyboard and mouse state for the 3D loop. Module-level, not React state, so reading it every
 * frame costs nothing. Only movement keys are tracked here; one-shot keys live in useGameKeys.
 */

const down = new Set<string>()
let mouseX = 0
let mouseY = 0

function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')
}

export function attachInput(): () => void {
  const onDown = (e: KeyboardEvent) => {
    if (!isTyping(e.target)) down.add(e.code)
  }
  const onUp = (e: KeyboardEvent) => down.delete(e.code)
  const onBlur = () => down.clear()
  const onMove = (e: MouseEvent) => {
    if (!document.pointerLockElement) return
    mouseX += e.movementX
    mouseY += e.movementY
  }
  window.addEventListener('keydown', onDown)
  window.addEventListener('keyup', onUp)
  window.addEventListener('blur', onBlur)
  window.addEventListener('mousemove', onMove)
  return () => {
    window.removeEventListener('keydown', onDown)
    window.removeEventListener('keyup', onUp)
    window.removeEventListener('blur', onBlur)
    window.removeEventListener('mousemove', onMove)
    down.clear()
  }
}

export function isDown(code: string): boolean {
  return down.has(code)
}

/** Mouse movement since the last call. */
export function takeMouse(): [number, number] {
  const out: [number, number] = [mouseX, mouseY]
  mouseX = 0
  mouseY = 0
  return out
}

export { isTyping }
