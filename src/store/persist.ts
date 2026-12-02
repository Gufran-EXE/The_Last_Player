import { createJSONStorage, type PersistOptions } from 'zustand/middleware'
import { SAVE_VERSION, safeStorage, saveKey } from '@/utils/storage'

interface PersistConfig<S, P> {
  /** Select the data to save. Defaults to the whole state (functions are dropped by JSON). */
  partialize?: (state: S) => P
  /** Migrate older saves. Without it, older saves are loaded as-is (never silently discarded). */
  migrate?: (persisted: unknown, version: number) => P
}

/**
 * Standard persist options for every store: namespaced key, versioning, safe storage.
 * Keys look like `thelastplayer:v1:<name>`.
 */
export function persistOptions<S, P = S>(
  name: string,
  config: PersistConfig<S, P> = {},
): PersistOptions<S, P> {
  return {
    name: saveKey(name),
    version: SAVE_VERSION,
    storage: createJSONStorage(() => safeStorage),
    partialize: config.partialize ?? ((state) => state as unknown as P),
    migrate: config.migrate ?? ((persisted) => persisted as P),
  }
}
