import { Howl, Howler } from 'howler'
import { gameEvents } from '@/game/events/EventManager'
import { useSettingsStore, type SettingsState } from '@/store/settingsStore'
import { reportError } from '@/utils/errors'
import { SOUNDS, type AudioBus, type SoundDef, type SoundId } from './sounds'
import { encodeWav } from './wav'

export interface PlayOptions {
  /** Multiplier on the registry volume (0..1). */
  volume?: number
  rate?: number
  /** Fade from silence to the target volume over this many ms. */
  fadeInMs?: number
}

const BUSES: readonly AudioBus[] = ['ambience', 'sfx', 'ui', 'voice']

/**
 * The only module that talks to Howler. Features:
 * - audio stays locked until `unlock()` is called from a user gesture
 * - per-bus volume plus master volume and mute, driven by the settings store
 * - a compressor on the master output to keep peaks under control
 * - lazily synthesized sounds, cached per id
 */
export class AudioManager {
  private unlocked = false
  private limiterInstalled = false
  private readonly howls = new Map<SoundId, Howl>()
  private readonly urls: string[] = []
  private readonly pendingStops = new Map<SoundId, number>()
  private busVolume: Record<AudioBus, number> = { ambience: 1, sfx: 1, ui: 1, voice: 1 }
  private unbind: (() => void) | null = null

  get isUnlocked(): boolean {
    return this.unlocked
  }

  /** Call from a click or key handler. Safe to call more than once. */
  unlock(): void {
    if (this.unlocked) return
    this.unlocked = true
    try {
      // Creating the first Howl initializes the shared AudioContext.
      this.getHowl('ui.click')
      const ctx = Howler.ctx
      if (ctx && ctx.state === 'suspended') void ctx.resume()
      this.installLimiter()
    } catch (error) {
      reportError('AudioManager.unlock', error)
    }
    gameEvents.emit('audio:unlocked')
  }

  play(id: SoundId, options: PlayOptions = {}): number | null {
    if (!this.unlocked) return null
    try {
      this.cancelPendingStop(id)
      const howl = this.getHowl(id)
      const target = this.effectiveVolume(SOUNDS[id]) * (options.volume ?? 1)
      const fadeIn = options.fadeInMs ?? 0
      howl.volume(fadeIn > 0 ? 0 : target)
      const playId = howl.play()
      if (fadeIn > 0) howl.fade(0, target, fadeIn, playId)
      if (options.rate !== undefined) howl.rate(options.rate, playId)
      return playId
    } catch (error) {
      reportError(`AudioManager.play(${id})`, error)
      return null
    }
  }

  /**
   * Fade a sound that is already loaded to `volume` (a multiplier on its registry and bus volume).
   * Does nothing if the sound was never played.
   */
  fadeTo(id: SoundId, volume: number, ms: number): void {
    const howl = this.howls.get(id)
    if (!howl || !this.unlocked) return
    const target = this.effectiveVolume(SOUNDS[id]) * Math.min(1, Math.max(0, volume))
    howl.fade(howl.volume(), target, Math.max(0, ms))
  }

  /** Stop a sound, optionally fading it out first. */
  stop(id: SoundId, fadeMs = 0): void {
    const howl = this.howls.get(id)
    if (!howl) return
    this.cancelPendingStop(id)
    if (fadeMs <= 0) {
      howl.stop()
      return
    }
    howl.fade(howl.volume(), 0, fadeMs)
    this.pendingStops.set(
      id,
      window.setTimeout(() => {
        this.pendingStops.delete(id)
        howl.stop()
      }, fadeMs + 30),
    )
  }

  stopAll(): void {
    this.howls.forEach((howl) => howl.stop())
  }

  setBusVolume(bus: AudioBus, value: number): void {
    this.busVolume[bus] = Math.min(1, Math.max(0, value))
    this.howls.forEach((howl, id) => {
      const def = SOUNDS[id]
      if (def.bus === bus) howl.volume(this.effectiveVolume(def))
    })
  }

  setMasterVolume(value: number): void {
    Howler.volume(Math.min(1, Math.max(0, value)))
  }

  setMuted(muted: boolean): void {
    Howler.mute(muted)
  }

  /** Apply the current settings and keep following changes. Returns an unsubscribe function. */
  bindSettings(): () => void {
    this.unbind?.()
    const apply = (s: SettingsState) => {
      this.setMasterVolume(s.volume.master)
      this.setMuted(s.muted)
      for (const bus of BUSES) this.setBusVolume(bus, s.volume[bus])
    }
    apply(useSettingsStore.getState())
    const unsubscribe = useSettingsStore.subscribe(apply)
    this.unbind = unsubscribe
    return unsubscribe
  }

  /** Release Howl instances and blob URLs. Used on teardown and in tests. */
  dispose(): void {
    this.unbind?.()
    this.unbind = null
    this.pendingStops.forEach((timer) => window.clearTimeout(timer))
    this.pendingStops.clear()
    this.howls.forEach((howl) => howl.unload())
    this.howls.clear()
    this.urls.forEach((url) => URL.revokeObjectURL(url))
    this.urls.length = 0
    this.unlocked = false
    this.limiterInstalled = false
  }

  private cancelPendingStop(id: SoundId): void {
    const timer = this.pendingStops.get(id)
    if (timer !== undefined) {
      window.clearTimeout(timer)
      this.pendingStops.delete(id)
    }
  }

  private effectiveVolume(def: SoundDef): number {
    return def.volume * this.busVolume[def.bus]
  }

  private getHowl(id: SoundId): Howl {
    const cached = this.howls.get(id)
    if (cached) return cached
    const def = SOUNDS[id]
    const src = this.resolveSource(def)
    const howl = new Howl({
      src: [src],
      // Synthesized sounds are blob URLs with no extension, so tell Howler they are WAV.
      // Real files are detected from their extension.
      ...(def.url ? {} : { format: ['wav'] }),
      html5: def.stream ?? false,
      loop: def.loop ?? false,
      volume: this.effectiveVolume(def),
      preload: true,
    })
    this.howls.set(id, howl)
    return howl
  }

  private resolveSource(def: SoundDef): string {
    if (def.url) return def.url
    if (!def.synth) throw new Error('Sound definition has neither synth nor url')
    const url = URL.createObjectURL(encodeWav(def.synth(), def.sampleRate ?? 22050))
    this.urls.push(url)
    return url
  }

  /** Insert a compressor between Howler's master gain and the speakers. */
  private installLimiter(): void {
    if (this.limiterInstalled) return
    const ctx = Howler.ctx
    const master = Howler.masterGain
    if (!ctx || !master) return
    const compressor = ctx.createDynamicsCompressor()
    compressor.threshold.value = -12
    compressor.knee.value = 6
    compressor.ratio.value = 20
    compressor.attack.value = 0.003
    compressor.release.value = 0.25
    master.disconnect()
    master.connect(compressor)
    compressor.connect(ctx.destination)
    this.limiterInstalled = true
  }
}

export const audioManager = new AudioManager()
