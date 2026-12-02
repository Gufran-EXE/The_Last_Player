import { describe, expect, it } from 'vitest'
import { corruptText } from '@/utils/corrupt'
import { createRng } from '@/utils/rng'

describe('corruptText', () => {
  it('is deterministic for the same seed', () => {
    const a = corruptText('SERVER STATUS: UNKNOWN', createRng(5), 0.4)
    const b = corruptText('SERVER STATUS: UNKNOWN', createRng(5), 0.4)
    expect(a).toBe(b)
  })

  it('keeps length and spaces, and changes something at high intensity', () => {
    const text = 'LAST CONNECTION: 2,841 DAYS AGO'
    const out = corruptText(text, createRng(9), 0.5)
    expect(out).toHaveLength(text.length)
    expect(out).not.toBe(text)
    expect([...out].every((ch, i) => text[i] !== ' ' || ch === ' ')).toBe(true)
  })

  it('returns the text unchanged at zero intensity', () => {
    expect(corruptText('HELLO', createRng(1), 0)).toBe('HELLO')
  })
})
