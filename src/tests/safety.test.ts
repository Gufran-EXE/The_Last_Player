import { describe, expect, it } from 'vitest'

/**
 * Scans the app source for APIs forbidden by safety.md section 1. Uses Vite's raw glob import,
 * so it needs no file-system access of its own. Test files are excluded (they name the APIs).
 */
const sources = import.meta.glob(['/src/**/*.{ts,tsx}', '!/src/tests/**'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const FORBIDDEN: readonly [string, RegExp][] = [
  ['camera or microphone', /getUserMedia|MediaRecorder|enumerateDevices|SpeechRecognition|RTCPeerConnection/],
  ['file system', /showOpenFilePicker|showSaveFilePicker|showDirectoryPicker|type=["']file["']|clipboard\.read/],
  ['location and sensors', /geolocation|DeviceOrientation|DeviceMotion|getBattery|navigator\.bluetooth|navigator\.usb|requestMIDIAccess/],
  ['fingerprinting', /navigator\.(userAgent|platform|hardwareConcurrency|deviceMemory)|WEBGL_debug_renderer_info/],
  ['real clock in the fiction', /toLocale(Time|Date)?String|\.getHours\(|Intl\.DateTimeFormat|getTimezoneOffset/],
  ['network', /\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource/],
  ['notifications and permissions', /Notification\.requestPermission|navigator\.vibrate|navigator\.share|permissions\.query/],
  ['page control', /beforeunload|window\.open\(|history\.(pushState|replaceState)|location\.(assign|replace|href\s*=)/],
  ['native dialogs', /\b(alert|confirm|prompt)\(/],
]

describe('safety: forbidden APIs', () => {
  it('found source files to scan', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(50)
  })

  for (const [name, pattern] of FORBIDDEN) {
    it(`uses no ${name} APIs`, () => {
      const hits = Object.entries(sources)
        .filter(([, text]) => pattern.test(text))
        .map(([file]) => file)
      expect(hits).toEqual([])
    })
  }

  it('shows the fiction notice', () => {
    const all = Object.values(sources).join('\n')
    expect(all).toContain('THE LAST PLAYER is a work of fiction. Nothing here accesses your device.')
  })
})
