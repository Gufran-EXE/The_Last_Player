import { describe, expect, it } from 'vitest'
import { DEFAULT_HANDLE, isValidHandle, sanitizeHandle } from '@/utils/handle'
import { createRng } from '@/utils/rng'
import { clearSaveNamespace, resetStorageState, safeStorage } from '@/utils/storage'

describe('rng', () => {
  it('is deterministic for the same seed', () => {
    const a = createRng(42)
    const b = createRng(42)
    expect(Array.from({ length: 5 }, () => a.next())).toEqual(Array.from({ length: 5 }, () => b.next()))
  })

  it('stays within range', () => {
    const rng = createRng(1)
    for (let i = 0; i < 200; i++) {
      const v = rng.range(2, 5)
      expect(v).toBeGreaterThanOrEqual(2)
      expect(v).toBeLessThan(5)
      const n = rng.int(1, 3)
      expect(n).toBeGreaterThanOrEqual(1)
      expect(n).toBeLessThanOrEqual(3)
    }
  })

  it('throws on pick from an empty array', () => {
    expect(() => createRng(1).pick([])).toThrow()
  })
})

describe('handle', () => {
  it('accepts valid handles and the default', () => {
    expect(isValidHandle('GUEST_04')).toBe(true)
    expect(isValidHandle(DEFAULT_HANDLE)).toBe(true)
  })

  it('rejects empty, long and unsafe handles', () => {
    expect(isValidHandle('')).toBe(false)
    expect(isValidHandle('a'.repeat(17))).toBe(false)
    expect(isValidHandle('bad name')).toBe(false)
    expect(isValidHandle('<script>')).toBe(false)
  })

  it('sanitizes input while typing', () => {
    expect(sanitizeHandle('he llo!@#_-')).toBe('hello_-')
    expect(sanitizeHandle('a'.repeat(30))).toHaveLength(16)
  })
})

describe('safeStorage', () => {
  it('quarantines unparseable data instead of returning it', () => {
    resetStorageState()
    window.localStorage.setItem('thelastplayer:v1:game', '{not json')
    expect(safeStorage.getItem('thelastplayer:v1:game')).toBeNull()
    expect(window.localStorage.getItem('thelastplayer:v1:game')).toBeNull()
    const quarantined = Object.keys(window.localStorage).filter((k) => k.startsWith('thelastplayer:corrupt:'))
    expect(quarantined).toHaveLength(1)
  })

  it('clearSaveNamespace removes only game keys', () => {
    resetStorageState()
    window.localStorage.setItem('thelastplayer:v1:game', '{}')
    window.localStorage.setItem('other:key', 'keep')
    clearSaveNamespace()
    expect(window.localStorage.getItem('thelastplayer:v1:game')).toBeNull()
    expect(window.localStorage.getItem('other:key')).toBe('keep')
  })
})
