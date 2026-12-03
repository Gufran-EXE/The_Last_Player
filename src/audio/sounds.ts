import { renderKeyTap, renderLogoSwell, renderPowerOn, renderStutter, renderWarning } from './bootSynth'
import { renderArrival, renderPing13 } from './entitySynth'
import { renderDistant, renderLobbyAmbience, renderPing, renderWarn } from './lobbySynth'
import { renderNearPulse, renderStaticLoop, renderWindow } from './zoneSynth'
import { renderClick, renderDeny, renderHum, renderStatic, renderTick, SAMPLE_RATE } from './synth'
// In-game music. Vite bundles the file and gives back its final URL.
import hauntedHouseUrl from './music/placidplace-haunted-house-ambience-21831.mp3'

export type AudioBus = 'ambience' | 'sfx' | 'ui' | 'voice'

export type SoundId =
  | 'ui.hover'
  | 'ui.click'
  | 'ui.deny'
  | 'ui.type'
  | 'ui.ping'
  | 'ui.ping13'
  | 'ui.warn'
  | 'ent.arrive'
  | 'fx.static'
  | 'fx.stutter'
  | 'amb.hum'
  | 'amb.lobby'
  | 'amb.distant'
  | 'music.game'
  | 'amb.static'
  | 'ent.near'
  | 'ui.window'
  | 'boot.power'
  | 'boot.warning'
  | 'boot.logo'

export interface SoundDef {
  bus: AudioBus
  /** Base volume 0..1 before bus and master gain. */
  volume: number
  loop?: boolean
  /**
   * Source of the sound. Today everything is synthesized; to ship an authored file,
   * replace `synth` with `url: '/audio/file.ogg'` for that entry only.
   */
  synth?: () => Float32Array
  url?: string
  sampleRate?: number
  /** Stream long files instead of decoding them into memory. */
  stream?: boolean
}

/** Sound registry. Components refer to sounds by id only. */
export const SOUNDS: Readonly<Record<SoundId, SoundDef>> = {
  'ui.hover': { bus: 'ui', volume: 0.35, synth: renderTick, sampleRate: SAMPLE_RATE },
  'ui.click': { bus: 'ui', volume: 0.6, synth: renderClick, sampleRate: SAMPLE_RATE },
  'ui.deny': { bus: 'ui', volume: 0.5, synth: renderDeny, sampleRate: SAMPLE_RATE },
  'ui.type': { bus: 'ui', volume: 0.3, synth: renderKeyTap, sampleRate: SAMPLE_RATE },
  'ui.ping': { bus: 'ui', volume: 0.3, synth: renderPing, sampleRate: SAMPLE_RATE },
  'ui.warn': { bus: 'ui', volume: 0.35, synth: renderWarn, sampleRate: SAMPLE_RATE },
  'ui.ping13': { bus: 'voice', volume: 0.45, synth: renderPing13, sampleRate: SAMPLE_RATE },
  'ent.arrive': { bus: 'sfx', volume: 0.6, synth: renderArrival, sampleRate: SAMPLE_RATE },
  'fx.static': { bus: 'sfx', volume: 0.5, synth: () => renderStatic(), sampleRate: SAMPLE_RATE },
  'fx.stutter': { bus: 'sfx', volume: 0.5, synth: renderStutter, sampleRate: SAMPLE_RATE },
  'amb.hum': { bus: 'ambience', volume: 0.4, loop: true, synth: () => renderHum(), sampleRate: SAMPLE_RATE },
  'amb.lobby': { bus: 'ambience', volume: 0.5, loop: true, synth: renderLobbyAmbience, sampleRate: SAMPLE_RATE },
  // Music for all three acts: "Haunted House Ambience" (placidplace). Streamed, because decoding a
  // 7.8 minute file up front would take well over 100 MB of memory. Follows the Music volume slider.
  // Streamed audio skips the master limiter, so the base volume itself keeps it safe: 0.5 gain is
  // -6 dBFS even with Master and Music at 100% (safety.md section 4).
  'music.game': { bus: 'ambience', volume: 0.5, loop: true, url: hauntedHouseUrl, stream: true },
  'amb.static': { bus: 'sfx', volume: 0.45, loop: true, synth: renderStaticLoop, sampleRate: SAMPLE_RATE },
  'ent.near': { bus: 'sfx', volume: 0.7, loop: true, synth: renderNearPulse, sampleRate: SAMPLE_RATE },
  'ui.window': { bus: 'ui', volume: 0.35, synth: renderWindow, sampleRate: SAMPLE_RATE },
  'amb.distant': { bus: 'ambience', volume: 0.5, synth: renderDistant, sampleRate: SAMPLE_RATE },
  'boot.power': { bus: 'sfx', volume: 0.5, synth: renderPowerOn, sampleRate: SAMPLE_RATE },
  'boot.warning': { bus: 'sfx', volume: 0.55, synth: renderWarning, sampleRate: SAMPLE_RATE },
  'boot.logo': { bus: 'ambience', volume: 0.5, synth: renderLogoSwell, sampleRate: SAMPLE_RATE },
}
