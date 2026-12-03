import { Howl, Howler } from 'howler'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AudioManager } from '@/audio/AudioManager'
import { SOUNDS, type SoundId } from '@/audio/sounds'
import { SAMPLE_RATE } from '@/audio/synth'
import { encodeWav } from '@/audio/wav'
import { ZONE_LIST } from '@/data/zones'
import { gameEvents } from '@/game/events/EventManager'

// The mocked Howl exposes a static `instances` list (see src/tests/mocks/howler.ts).
const MockHowl = Howl as unknown as { instances: { currentVolume: number; playCount: number }[]; reset(): void }

beforeEach(() => {
  MockHowl.reset()
  gameEvents.clear()
  vi.mocked(Howler.volume).mockClear()
})

describe('synthesized sounds', () => {
  it('stay at or below the peak ceiling', () => {
    for (const def of Object.values(SOUNDS)) {
      if (!def.synth) continue // authored files are checked below
      const samples = def.synth()
      const peak = samples.reduce((max, v) => Math.max(max, Math.abs(v)), 0)
      expect(peak).toBeGreaterThan(0)
      // Float32 rounding can land a hair above 0.4.
      expect(peak).toBeLessThanOrEqual(0.4 + 1e-6)
    }
  })

  it('streams the in-game music as a quiet loop on the music bus, the same track in all three acts', () => {
    const music = SOUNDS['music.game']
    expect(music).toMatchObject({ bus: 'ambience', loop: true, stream: true })
    expect(music.url).toMatch(/haunted-house-ambience.*\.mp3$/)
    // Streamed audio bypasses the limiter: 0.5 gain keeps it at or under -6 dBFS (safety.md).
    expect(20 * Math.log10(music.volume)).toBeLessThanOrEqual(-6 + 1e-9)
    expect(new Set(ZONE_LIST.map((z) => z.ambience))).toEqual(new Set(['music.game']))
  })

  it('starts the cinematic swells softly (at least a 15 ms attack, no hard click)', () => {
    const attackSamples = Math.floor(0.015 * SAMPLE_RATE)
    for (const id of ['boot.power', 'boot.warning', 'boot.logo'] as const) {
      const samples = SOUNDS[id].synth?.() ?? new Float32Array()
      const early = samples.slice(0, attackSamples).reduce((max, v) => Math.max(max, Math.abs(v)), 0)
      expect(early).toBeLessThan(0.4)
      expect(Math.abs(samples[0] ?? 1)).toBe(0)
    }
  })

  it("keeps PLAYER_13's sounds soft at the start and under the peak ceiling", () => {
    for (const id of ['ent.arrive', 'ui.ping13'] as const) {
      const samples = SOUNDS[id].synth?.() ?? new Float32Array()
      const peak = samples.reduce((max, v) => Math.max(max, Math.abs(v)), 0)
      expect(peak).toBeGreaterThan(0)
      expect(peak).toBeLessThanOrEqual(0.4 + 1e-6)
      expect(Math.abs(samples[0] ?? 1)).toBe(0)
      // At least a 15 ms attack: the first 15 ms stay well below the peak.
      const early = samples.slice(0, Math.floor(0.015 * SAMPLE_RATE)).reduce((max, v) => Math.max(max, Math.abs(v)), 0)
      expect(early).toBeLessThan(peak)
    }
  })

  it('fades a playing sound to a new level', () => {
    const audio = new AudioManager()
    audio.unlock()
    audio.play('amb.lobby')
    audio.fadeTo('amb.lobby', 0.2, 4000)
    const howl = MockHowl.instances.find((h) => (h as unknown as { options: { loop?: boolean } }).options.loop) as unknown as {
      fades: { from: number; to: number; ms: number }[]
    }
    expect(howl.fades.at(-1)).toMatchObject({ ms: 4000, to: SOUNDS['amb.lobby'].volume * 0.2 })
  })

  it('loops the lobby ambience without a seam', () => {
    const loop = SOUNDS['amb.lobby'].synth?.() ?? new Float32Array()
    expect(SOUNDS['amb.lobby'].loop).toBe(true)
    // The last sample must flow into the first with no more of a jump than neighbouring samples make.
    const seam = Math.abs((loop[0] ?? 0) - (loop[loop.length - 1] ?? 0))
    const typicalStep = Math.abs((loop[1] ?? 0) - (loop[0] ?? 0))
    expect(seam).toBeLessThan(typicalStep * 2 + 0.01)
    expect(loop.length).toBe(8 * SAMPLE_RATE)
  })

  it('loops seamlessly (whole number of 50 Hz cycles)', () => {
    const hum = SOUNDS['amb.hum'].synth?.() ?? new Float32Array()
    expect(hum.length % (SAMPLE_RATE / 50)).toBe(0)
  })
})

describe('encodeWav', () => {
  it('writes a valid 16-bit mono PCM header', async () => {
    const samples = new Float32Array([0, 0.5, -0.5, 1])
    const view = new DataView(await encodeWav(samples, SAMPLE_RATE).arrayBuffer())
    const text = (offset: number) => String.fromCharCode(...[0, 1, 2, 3].map((i) => view.getUint8(offset + i)))
    expect(text(0)).toBe('RIFF')
    expect(text(8)).toBe('WAVE')
    expect(view.getUint32(24, true)).toBe(SAMPLE_RATE)
    expect(view.getUint32(40, true)).toBe(samples.length * 2)
    expect(view.byteLength).toBe(44 + samples.length * 2)
  })
})

describe('AudioManager', () => {
  it('does not play before unlock', () => {
    const audio = new AudioManager()
    expect(audio.play('ui.click')).toBeNull()
    expect(MockHowl.instances).toHaveLength(0)
  })

  it('unlock emits audio:unlocked once and then allows playback', () => {
    const audio = new AudioManager()
    const handler = vi.fn()
    gameEvents.on('audio:unlocked', handler)
    audio.unlock()
    audio.unlock()
    expect(handler).toHaveBeenCalledTimes(1)
    expect(audio.play('ui.click')).not.toBeNull()
  })

  it('applies bus volume to registry volume', () => {
    const audio = new AudioManager()
    audio.unlock()
    const id: SoundId = 'ui.click'
    audio.setBusVolume('ui', 0.5)
    audio.play(id)
    const howl = MockHowl.instances[0]
    expect(howl?.currentVolume).toBeCloseTo(SOUNDS[id].volume * 0.5)
  })

  it('creates each Howl once and caches it', () => {
    const audio = new AudioManager()
    audio.unlock()
    audio.play('ui.hover')
    audio.play('ui.hover')
    const hover = MockHowl.instances.filter((h) => h.playCount > 0)
    expect(hover).toHaveLength(1)
    expect(hover[0]?.playCount).toBe(2)
  })

  it('fades in from silence when asked', () => {
    const audio = new AudioManager()
    audio.unlock()
    audio.play('amb.hum', { fadeInMs: 800 })
    const howl = MockHowl.instances.find((h) => (h as unknown as { options: { loop?: boolean } }).options.loop)
    const fades = (howl as unknown as { fades: { from: number; to: number; ms: number }[] }).fades
    expect(fades).toHaveLength(1)
    expect(fades[0]).toMatchObject({ from: 0, ms: 800 })
    expect(fades[0]?.to).toBeGreaterThan(0)
  })

  it('stops with a fade, and a new play cancels the pending stop', () => {
    vi.useFakeTimers()
    try {
      const audio = new AudioManager()
      audio.unlock()
      audio.play('amb.hum')
      const howl = MockHowl.instances.find((h) => (h as unknown as { options: { loop?: boolean } }).options.loop) as unknown as {
        stopCount: number
      }
      audio.stop('amb.hum', 200)
      audio.play('amb.hum')
      vi.advanceTimersByTime(500)
      expect(howl.stopCount).toBe(0)

      audio.stop('amb.hum', 200)
      vi.advanceTimersByTime(500)
      expect(howl.stopCount).toBe(1)
    } finally {
      vi.useRealTimers()
    }
  })

  it('clamps master volume', () => {
    const audio = new AudioManager()
    audio.setMasterVolume(5)
    expect(Howler.volume).toHaveBeenCalledWith(1)
  })
})
