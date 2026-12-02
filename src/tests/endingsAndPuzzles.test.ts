import { describe, expect, it } from 'vitest'
import { PUZZLES } from '@/data/puzzles'
import { evidenceFrom, RELEASE_EVIDENCE, resolveEnding } from '@/game/core/resolveEnding'
import {
  checkCode,
  isFrequencyLocked,
  looksLikePassword,
  runTerminalCommand,
  signalStrength,
} from '@/game/puzzles/validators'
import { describeDecision, fillTemplate } from '@/game/systems/template'

const all = new Set(RELEASE_EVIDENCE)

describe('resolveEnding', () => {
  const base = { command: null, evidence: all, empathy: 2, trust: 0, consoleCatches: 0 }

  it('RELEASE needs every key and empathy of 2', () => {
    expect(resolveEnding({ ...base, command: 'RELEASE' })).toEqual({ ok: true, ending: 'END_RELEASE' })
    expect(resolveEnding({ ...base, command: 'RELEASE', empathy: 1 })).toEqual({ ok: false, missing: [], empathyShort: true })
    const partial = new Set(RELEASE_EVIDENCE.filter((t) => t !== 'E_YOU'))
    expect(resolveEnding({ ...base, command: 'RELEASE', evidence: partial })).toEqual({
      ok: false,
      missing: ['E_YOU'],
      empathyShort: false,
    })
  })

  it('REPLACE and DISCONNECT always work', () => {
    expect(resolveEnding({ ...base, command: 'REPLACE', evidence: new Set() })).toEqual({ ok: true, ending: 'END_REPLACE' })
    expect(resolveEnding({ ...base, command: 'DISCONNECT', evidence: new Set() })).toEqual({ ok: true, ending: 'END_DISCONNECT' })
  })

  it('three catches at the console with trust >= 2 means REPLACE', () => {
    expect(resolveEnding({ ...base, command: 'RELEASE', consoleCatches: 3, trust: 2 })).toEqual({ ok: true, ending: 'END_REPLACE' })
    expect(resolveEnding({ ...base, command: 'RELEASE', consoleCatches: 3, trust: 1 }).ok).toBe(true)
  })

  it('reads evidence from collected clues', () => {
    expect([...evidenceFrom(['c_okafor_log', 'c_poster', 'nope'])]).toEqual(['E_ORIGIN'])
  })
})

describe('puzzles', () => {
  it('locks the frequency within tolerance only', () => {
    const p = PUZZLES.relay_freq
    if (p.type !== 'frequency') throw new Error('wrong type')
    expect(isFrequencyLocked(40.7, p.target, p.tolerance)).toBe(true)
    expect(isFrequencyLocked(40.8, p.target, p.tolerance)).toBe(true)
    expect(isFrequencyLocked(41, p.target, p.tolerance)).toBe(false)
    expect(signalStrength(p.target, p.target)).toBe(1)
    expect(signalStrength(30, p.target)).toBe(0)
  })

  it('checks the lift code exactly', () => {
    expect(checkCode('0247', '0247')).toBe(true)
    expect(checkCode('247', '0247')).toBe(false)
    expect(checkCode('0248', '0247')).toBe(false)
  })

  it('runs the fictional terminal and solves on the guest session only', () => {
    const p = PUZZLES.admin_terminal
    if (p.type !== 'terminal') throw new Error('wrong type')
    expect(runTerminalCommand('help', p.files, p.sessionId).output.join(' ')).toContain('connect')
    expect(runTerminalCommand('ls', p.files, p.sessionId).output).toContain('sessions.log')
    const read = runTerminalCommand('read sessions.log', p.files, p.sessionId)
    expect(read.effects).toEqual([{ t: 'clue', id: 'c_session_log' }])
    expect(runTerminalCommand('connect S04-12', p.files, p.sessionId).solved).toBe(false)
    expect(runTerminalCommand('connect s04-13', p.files, p.sessionId).solved).toBe(true)
    expect(runTerminalCommand('login mvoss', p.files, p.sessionId).output.join(' ')).toMatch(/never asks for a password/i)
    expect(runTerminalCommand('rm -rf /', p.files, p.sessionId).output[0]).toMatch(/unknown command/)
  })

  it('spots something that looks like a real password', () => {
    expect(looksLikePassword('hunter2024x')).toBe(true)
    expect(looksLikePassword('ls')).toBe(false)
    expect(looksLikePassword('connect S04-13')).toBe(false)
    expect(looksLikePassword('S04-13ab')).toBe(false)
  })
})

describe('templates', () => {
  const ctx = { handle: 'WREN_FAN', decisions: { D_ANSWER_13: { choice: 'yes', act: 1 as const } } }

  it('only uses the typed handle and in-game decisions', () => {
    expect(fillTemplate('hi {handle}', ctx)).toBe('hi WREN_FAN')
    expect(fillTemplate('{answer}', ctx)).toBe('answered: yes')
    expect(fillTemplate('{name}', ctx)).toBe('pending (already logged)')
    expect(fillTemplate('{unknown}', ctx)).toBe('{unknown}')
    expect(describeDecision('D_ANSWER_13', ctx)).toBe('answered: yes')
  })
})
