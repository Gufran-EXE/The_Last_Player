import { stageAtLeast, type ArrivalStage } from './arrivalSchedule'

export type StatusTone = 'connecting' | 'online' | 'starting' | 'incoming' | 'overflow'

export interface ServerStatus {
  text: string
  tone: StatusTone
  /** The readout should flicker between this and the normal online text. */
  flickers: boolean
}

/**
 * What the server's STATUS line says, given the lobby phase and PLAYER_13's stage.
 * Pure, so the whole sequence can be checked without rendering.
 */
export function serverStatus(phase: 'connecting' | 'connected' | 'starting', stage: ArrivalStage): ServerStatus {
  if (phase === 'connecting') return { text: 'CONNECTING...', tone: 'connecting', flickers: false }
  if (stage === 'flicker' || stage === 'incoming' || stage === 'count' || stage === 'slot') {
    return { text: 'INCOMING...', tone: 'incoming', flickers: true }
  }
  if (stage === 'overflow' || stage === 'frozen' || stage === 'aftermath') {
    return { text: 'ERR_SLOT_OVERFLOW', tone: 'overflow', flickers: false }
  }
  if (phase === 'starting') return { text: 'MATCH STARTING', tone: 'starting', flickers: false }
  if (stage === 'present') return { text: 'ONLINE - OVER CAPACITY', tone: 'overflow', flickers: false }
  return { text: 'ONLINE - IDLE', tone: 'online', flickers: false }
}

/** During the freeze the connection readout "locks up" on impossible values (design.md: packet loss HUD). */
export function connectionReadout(stage: ArrivalStage, ping: number, loss: number) {
  if (stage === 'frozen') return { ping: '9999 ms', loss: '100%', jammed: true }
  return { ping: `${ping} ms`, loss: `${loss}%`, jammed: false }
}

/** True from the moment the room starts going quiet until it has fully let go. */
export function isHushed(stage: ArrivalStage): boolean {
  return stageAtLeast(stage, 'dim') && !stageAtLeast(stage, 'aftermath')
}
