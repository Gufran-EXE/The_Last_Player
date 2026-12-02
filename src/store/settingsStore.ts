import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Quality } from '@/types/game'
import { clamp } from '@/utils/math'
import { persistOptions } from './persist'

export interface VolumeSettings {
  master: number
  ambience: number
  sfx: number
  ui: number
  voice: number
}

export interface SettingsData {
  volume: VolumeSettings
  muted: boolean
  sensitivity: number
  invertY: boolean
  fov: number
  quality: Quality
  uiScale: number
  subtitles: boolean
  reduceMotion: boolean
  reduceFlashing: boolean
  assist: boolean
  keyHints: boolean
}

export interface SettingsState extends SettingsData {
  setVolume: (bus: keyof VolumeSettings, value: number) => void
  setMuted: (muted: boolean) => void
  update: (patch: Partial<Omit<SettingsData, 'volume'>>) => void
  resetToDefaults: () => void
}

function prefersReducedMotion(): boolean {
  try {
    return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

export function getDefaultSettings(): SettingsData {
  return {
    volume: { master: 0.7, ambience: 1, sfx: 1, ui: 1, voice: 1 },
    muted: false,
    sensitivity: 1,
    invertY: false,
    fov: 75,
    quality: 'medium',
    uiScale: 1,
    subtitles: true,
    reduceMotion: prefersReducedMotion(),
    reduceFlashing: false,
    assist: false,
    keyHints: true,
  }
}

function sanitize(patch: Partial<Omit<SettingsData, 'volume'>>): Partial<Omit<SettingsData, 'volume'>> {
  const next = { ...patch }
  if (next.fov !== undefined) next.fov = clamp(next.fov, 60, 100)
  if (next.uiScale !== undefined) next.uiScale = clamp(next.uiScale, 0.8, 1.5)
  if (next.sensitivity !== undefined) next.sensitivity = clamp(next.sensitivity, 0.2, 3)
  return next
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...getDefaultSettings(),
      setVolume: (bus, value) =>
        set((s) => ({ volume: { ...s.volume, [bus]: clamp(value, 0, 1) } })),
      setMuted: (muted) => set({ muted }),
      update: (patch) => set(sanitize(patch)),
      resetToDefaults: () => set(getDefaultSettings()),
    }),
    persistOptions<SettingsState, SettingsData>('settings', {
      partialize: (s) => ({
        volume: s.volume,
        muted: s.muted,
        sensitivity: s.sensitivity,
        invertY: s.invertY,
        fov: s.fov,
        quality: s.quality,
        uiScale: s.uiScale,
        subtitles: s.subtitles,
        reduceMotion: s.reduceMotion,
        reduceFlashing: s.reduceFlashing,
        assist: s.assist,
        keyHints: s.keyHints,
      }),
    }),
  ),
)
