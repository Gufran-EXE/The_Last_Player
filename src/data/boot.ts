/** Opening cinematic content and timing. All text is fictional game content. */

export const BOOT_CONTENT = {
  lines: [
    'INITIALIZING GAME ENGINE...',
    'LOADING LEGACY SERVER...',
    'CHECKING PLAYER DATABASE...',
    'SERVER STATUS: UNKNOWN',
    'LAST CONNECTION: 2,841 DAYS AGO',
  ],
  warning: 'WARNING: UNREGISTERED PLAYER DETECTED.',
  logo: 'THE LAST PLAYER',
} as const

export interface BootTiming {
  /** Pure black before anything happens. The power sound starts here. */
  powerAt: number
  /** The green cursor appears. */
  cursorAt: number
  /** The first terminal character is typed. */
  typingAt: number
  /** Average ms per typed character (varied per character). */
  charMs: number
  /** Pause after each terminal line, in ms. The last entry is unused. */
  pauseAfterMs: readonly number[]
  /** Quiet beat after the last line, before the interface freezes. */
  postTypingMs: number
  freezeMs: number
  /** Gap between the freeze ending and the warning starting. */
  warningDelayMs: number
  warningCharMs: number
  warningHoldMs: number
  /** Pure black between the text disappearing and the logo. */
  blackoutMs: number
  logoFadeMs: number
  logoHoldMs: number
  outroMs: number
}

export const BOOT_TIMING: BootTiming = {
  powerAt: 600,
  cursorAt: 1500,
  typingAt: 2400,
  charMs: 26,
  pauseAfterMs: [200, 260, 350, 600, 0],
  postTypingMs: 400,
  freezeMs: 1100,
  warningDelayMs: 300,
  warningCharMs: 18,
  warningHoldMs: 1500,
  blackoutMs: 800,
  logoFadeMs: 2800,
  logoHoldMs: 1200,
  outroMs: 700,
}

/** Seed for typing rhythm and corruption, so the cinematic plays the same way every time. */
export const BOOT_SEED = 1304
