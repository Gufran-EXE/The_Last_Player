import { describe, expect, it } from 'vitest'
import { PLAYER13_PROFILE } from '@/data/player13'
import {
  ARRIVAL_SCHEDULE,
  ARRIVAL_TOTAL_MS,
  filterForSettings,
  firstAt,
  FREEZE_MS,
  isArrivalRunning,
  JOIN_MESSAGE,
  KICK_LINES,
  KICK_SCHEDULE,
  stageAtLeast,
  type ArrivalAction,
} from '@/game/systems/arrivalSchedule'
import { connectionReadout, isHushed, serverStatus } from '@/game/systems/lobbyStatus'

const stageAt = (stage: string) => firstAt((a) => a.type === 'stage' && a.stage === stage)
const noticeAt = (text: string) => firstAt((a) => a.type === 'notice' && a.text === text)
const playAt = (id: string) => firstAt((a) => a.type === 'play' && a.id === id)

describe('arrival schedule', () => {
  it('is sorted by time', () => {
    for (let i = 1; i < ARRIVAL_SCHEDULE.length; i++) {
      expect(ARRIVAL_SCHEDULE[i]!.at).toBeGreaterThanOrEqual(ARRIVAL_SCHEDULE[i - 1]!.at)
    }
  })

  it('plays the nine beats in the directed order', () => {
    const beats = [
      firstAt((a) => a.type === 'fade' && a.id === 'amb.lobby'), // 1. ambience fades
      stageAt('flicker'), // 2. status flickers
      noticeAt('INCOMING CONNECTION'), // 3. notification
      firstAt((a) => a.type === 'count' && a.value !== null), // 4. count changes
      firstAt((a) => a.type === 'slot' && a.state === 'incoming'), // 5. thirteenth slot
      firstAt((a) => a.type === 'slot' && a.state === 'connected'), // 6. 13/12
      stageAt('frozen'), // 7. freeze
      playAt('ent.arrive'), // 8. low distorted sound
      noticeAt(JOIN_MESSAGE), // 9. the message
    ]
    expect(beats.every(Number.isFinite)).toBe(true)
    for (let i = 1; i < beats.length; i++) expect(beats[i]!).toBeGreaterThan(beats[i - 1]!)
  })

  it('fades the ambience down rather than cutting it', () => {
    const fade = ARRIVAL_SCHEDULE.find((s) => s.action.type === 'fade')?.action as Extract<ArrivalAction, { type: 'fade' }>
    expect(fade.volume).toBeLessThan(0.5)
    expect(fade.ms).toBeGreaterThanOrEqual(2000)
  })

  it('freezes for about two seconds, in silence, and the sound plays as it lets go', () => {
    const freeze = stageAt('frozen')
    const release = stageAt('aftermath')
    expect(release - freeze).toBe(FREEZE_MS)
    expect(FREEZE_MS).toBeGreaterThanOrEqual(1800)
    expect(FREEZE_MS).toBeLessThanOrEqual(2000) // safety.md: fake freezes recover within 2 s
    expect(firstAt((a) => a.type === 'stop' && a.id === 'amb.lobby')).toBe(freeze)
    expect(playAt('ent.arrive')).toBe(release)
    const playsDuringFreeze = ARRIVAL_SCHEDULE.filter((s) => s.action.type === 'play' && s.at > freeze && s.at < release)
    expect(playsDuringFreeze).toHaveLength(0)
  })

  it('shows 13/12 before the freeze, and announces the join after it', () => {
    expect(firstAt((a) => a.type === 'slot' && a.state === 'connected')).toBeLessThan(stageAt('frozen'))
    expect(firstAt((a) => a.type === 'banner' && a.text === JOIN_MESSAGE)).toBeGreaterThan(stageAt('aftermath'))
    expect(firstAt((a) => a.type === 'banner' && a.text === null)).toBeGreaterThan(noticeAt(JOIN_MESSAGE))
  })

  it('uses glitches sparingly and briefly', () => {
    const glitches = ARRIVAL_SCHEDULE.filter((s) => s.action.type === 'glitch')
    expect(glitches.length).toBeLessThanOrEqual(5)
    for (const g of glitches) {
      const ms = (g.action as Extract<ArrivalAction, { type: 'glitch' }>).ms
      expect(ms).toBeGreaterThanOrEqual(60)
      expect(ms).toBeLessThanOrEqual(160)
    }
  })

  it('flips the count no faster than about twice a second', () => {
    const counts = ARRIVAL_SCHEDULE.filter((s) => s.action.type === 'count').map((s) => s.at)
    for (let i = 1; i < counts.length; i++) expect(counts[i]! - counts[i - 1]!).toBeGreaterThanOrEqual(350)
  })

  it('marks the event as seen once the join is announced, and ends present', () => {
    expect(firstAt((a) => a.type === 'seen')).toBe(noticeAt(JOIN_MESSAGE))
    const last = ARRIVAL_SCHEDULE[ARRIVAL_SCHEDULE.length - 1]?.action
    expect(last).toEqual({ type: 'stage', stage: 'present' })
    expect(ARRIVAL_TOTAL_MS).toBeLessThanOrEqual(25_000)
  })

  it('only ever writes in the PLAYER_13 voice through the entity channel', () => {
    const entityLines = ARRIVAL_SCHEDULE.flatMap((s) => (s.action.type === 'notice' && s.action.kind === 'entity' ? [s.action] : []))
    expect(entityLines.length).toBeGreaterThan(0)
    for (const line of entityLines) {
      expect(line.channel).toBe('chat')
      expect(line.text).toBe(line.text.toLowerCase().replace('player_13', 'PLAYER_13'))
    }
  })

  it('drops every glitch when motion or flashing is reduced, and keeps everything else', () => {
    for (const opts of [
      { reduceMotion: true, reduceFlashing: false },
      { reduceMotion: false, reduceFlashing: true },
    ]) {
      const kept = filterForSettings(ARRIVAL_SCHEDULE, opts)
      expect(kept.some((s) => s.action.type === 'glitch')).toBe(false)
      expect(kept.length).toBe(ARRIVAL_SCHEDULE.filter((s) => s.action.type !== 'glitch').length)
    }
    expect(filterForSettings(ARRIVAL_SCHEDULE, { reduceMotion: false, reduceFlashing: false })).toHaveLength(ARRIVAL_SCHEDULE.length)
  })
})

describe('kick schedule', () => {
  it('shows the three lines in order and never removes anyone', () => {
    const lines = KICK_SCHEDULE.flatMap((s) => (s.action.type === 'notice' ? [s.action.text] : []))
    expect(lines[0]).toContain(KICK_LINES.removing)
    expect(lines.slice(1)).toEqual([KICK_LINES.error, KICK_LINES.host])
    expect(KICK_LINES).toEqual({
      removing: 'REMOVING PLAYER...',
      error: 'ERROR: PLAYER CANNOT BE REMOVED.',
      host: 'YOU CANNOT REMOVE THE HOST.',
    })
    const kinds = KICK_SCHEDULE.map((s) => s.action.type)
    expect(kinds).not.toContain('remove')
    expect(KICK_SCHEDULE[KICK_SCHEDULE.length - 1]?.action).toEqual({ type: 'kick', stage: 'done' })
  })

  it('reveals the host role with the last line', () => {
    const host = KICK_SCHEDULE.find((s) => s.action.type === 'kick' && s.action.stage === 'host')!.at
    expect(KICK_SCHEDULE.find((s) => s.action.type === 'revealHost')?.at).toBe(host)
  })
})

describe('stages and status', () => {
  it('orders stages and knows when the scene is running', () => {
    expect(stageAtLeast('frozen', 'slot')).toBe(true)
    expect(stageAtLeast('dim', 'slot')).toBe(false)
    expect(isArrivalRunning('none')).toBe(false)
    expect(isArrivalRunning('frozen')).toBe(true)
    expect(isArrivalRunning('present')).toBe(false)
  })

  it('reports the server status through the event', () => {
    expect(serverStatus('connecting', 'none').text).toBe('CONNECTING...')
    expect(serverStatus('connected', 'none').text).toBe('ONLINE - IDLE')
    expect(serverStatus('connected', 'flicker')).toMatchObject({ text: 'INCOMING...', flickers: true })
    expect(serverStatus('connected', 'frozen').text).toBe('ERR_SLOT_OVERFLOW')
    expect(serverStatus('connected', 'present').text).toBe('ONLINE - OVER CAPACITY')
    expect(serverStatus('starting', 'present').text).toBe('MATCH STARTING')
  })

  it('jams the connection readout only while frozen', () => {
    expect(connectionReadout('frozen', 50, 0)).toEqual({ ping: '9999 ms', loss: '100%', jammed: true })
    expect(connectionReadout('present', 50, 2)).toEqual({ ping: '50 ms', loss: '2%', jammed: false })
  })

  it('hushes the room from the dimming until it lets go', () => {
    expect(isHushed('none')).toBe(false)
    expect(isHushed('dim')).toBe(true)
    expect(isHushed('frozen')).toBe(true)
    expect(isHushed('aftermath')).toBe(false)
    expect(isHushed('present')).toBe(false)
  })
})

describe('PLAYER_13 profile', () => {
  it('contains the required fields, normal ones first', () => {
    const byLabel = Object.fromEntries(PLAYER13_PROFILE.map((r) => [r.label, r.value]))
    expect(byLabel).toMatchObject({
      USERNAME: 'PLAYER_13',
      STATUS: 'CONNECTED',
      'JOIN DATE': 'INVALID',
      'CONNECTION ID': 'UNKNOWN',
      'ACCOUNT AGE': 'OLDER THAN SERVER',
    })
    expect(PLAYER13_PROFILE[0]?.strange).toBeFalsy()
    expect(PLAYER13_PROFILE.slice(-3).every((r) => r.strange)).toBe(true)
  })

  it('never states the twist', () => {
    const text = PLAYER13_PROFILE.map((r) => `${r.label} ${r.value}`).join(' ').toLowerCase()
    for (const spoiler of ['fill', 'okafor', 'you', 'guest', 'reserved']) expect(text).not.toContain(spoiler)
  })
})
