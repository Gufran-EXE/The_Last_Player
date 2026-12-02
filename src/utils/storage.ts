import type { StateStorage } from 'zustand/middleware'

/**
 * Safe localStorage wrapper for game saves.
 * - Never throws (private mode, quota, disabled storage).
 * - Falls back to memory so the game keeps running; `isPersistent()` tells the UI.
 * - Moves unparseable data aside instead of deleting it.
 */

export const SAVE_NAMESPACE = 'thelastplayer'
export const SAVE_VERSION = 1

const memory = new Map<string, string>()
let persistent: boolean | null = null

function probe(): boolean {
  try {
    const key = `${SAVE_NAMESPACE}:probe`
    window.localStorage.setItem(key, '1')
    window.localStorage.removeItem(key)
    return true
  } catch {
    return false
  }
}

export function isPersistent(): boolean {
  if (persistent === null) persistent = probe()
  return persistent
}

/** Test helper: forget the cached availability probe and in-memory fallback. */
export function resetStorageState(): void {
  persistent = null
  memory.clear()
}

export function saveKey(name: string): string {
  return `${SAVE_NAMESPACE}:v${SAVE_VERSION}:${name}`
}

let quarantineCount = 0

function quarantine(key: string, raw: string): void {
  try {
    quarantineCount += 1
    window.localStorage.setItem(`${SAVE_NAMESPACE}:corrupt:${quarantineCount}:${key}`, raw)
    window.localStorage.removeItem(key)
  } catch {
    // Nothing more we can do. The game starts fresh.
  }
}

function readRaw(key: string): string | null {
  if (!isPersistent()) return memory.get(key) ?? null
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

export const safeStorage: StateStorage = {
  getItem(key) {
    const raw = readRaw(key)
    if (raw === null) return null
    try {
      JSON.parse(raw)
    } catch {
      quarantine(key, raw)
      return null
    }
    return raw
  },
  setItem(key, value) {
    if (isPersistent()) {
      try {
        window.localStorage.setItem(key, value)
        return
      } catch {
        persistent = false
      }
    }
    memory.set(key, value)
  },
  removeItem(key) {
    memory.delete(key)
    try {
      window.localStorage.removeItem(key)
    } catch {
      // ignore
    }
  },
}

/** Remove every key in the game's namespace (including quarantined data). Nothing else is touched. */
export function clearSaveNamespace(): void {
  memory.clear()
  try {
    const keys: string[] = []
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i)
      if (key?.startsWith(`${SAVE_NAMESPACE}:`)) keys.push(key)
    }
    keys.forEach((key) => window.localStorage.removeItem(key))
  } catch {
    // ignore
  }
}
