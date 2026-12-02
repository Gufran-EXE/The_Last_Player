import { vi } from 'vitest'

interface HowlOptions {
  src: string[]
  loop?: boolean
  volume?: number
}

/** Minimal Howler stand-in: jsdom has no audio, and tests only need to observe calls. */
export class Howl {
  static instances: Howl[] = []
  static reset(): void {
    Howl.instances = []
  }

  readonly options: HowlOptions
  currentVolume: number
  playCount = 0

  constructor(options: HowlOptions) {
    this.options = options
    this.currentVolume = options.volume ?? 1
    Howl.instances.push(this)
  }

  stopCount = 0
  fades: { from: number; to: number; ms: number }[] = []

  play(): number {
    this.playCount += 1
    return this.playCount
  }
  stop(): this {
    this.stopCount += 1
    return this
  }
  fade(from: number, to: number, ms: number): this {
    this.fades.push({ from, to, ms })
    this.currentVolume = to
    return this
  }
  rate(): this {
    return this
  }
  unload(): void {}
  volume(value?: number): number | this {
    if (value === undefined) return this.currentVolume
    this.currentVolume = value
    return this
  }
}

export const Howler = {
  ctx: null,
  masterGain: null,
  volume: vi.fn(),
  mute: vi.fn(),
}
