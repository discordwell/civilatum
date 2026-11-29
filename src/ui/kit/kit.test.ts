import { describe, expect, it } from 'vitest'
import { deadlineTone, deltaTone, fmtTimer, signed } from './format'
import { keyLabel } from './Kbd'
import { popDelta } from './NumberPop'
import { fitStage } from './Stage'

describe('fitStage', () => {
  it('is 1:1 on a 1440x900 window', () => {
    expect(fitStage(1440, 900)).toEqual({ scale: 1, left: 0, top: 0 })
  })
  it('letterboxes a tall window and pillarboxes a wide one, centred on whole pixels', () => {
    const tall = fitStage(1280, 1000)
    expect(tall.scale).toBeCloseTo(1280 / 1440)
    expect(tall.left).toBe(0)
    expect(tall.top).toBe(100)
    const wide = fitStage(1920, 1080)
    expect(wide.scale).toBeCloseTo(1.2)
    expect(wide.top).toBe(0)
    expect(wide.left).toBe(96)
  })
})

describe('fmtTimer', () => {
  it('rounds up so it reads 0:00 only once time is out', () => {
    expect(fmtTimer(8.2)).toBe('0:09')
    expect(fmtTimer(0.05)).toBe('0:01')
    expect(fmtTimer(0)).toBe('0:00')
    expect(fmtTimer(-3)).toBe('0:00')
    expect(fmtTimer(72)).toBe('1:12')
  })
})

describe('signed and deltaTone', () => {
  it('signs a delta with a real minus sign and formats the absolute value', () => {
    expect(signed(12)).toBe('+12')
    expect(signed(-24, (a) => `$${a}`)).toBe('−$24')
    expect(signed(0)).toBe('0')
  })
  it('colours a change by whether up is good for the player', () => {
    expect(deltaTone(260)).toBe('good')
    expect(deltaTone(-85)).toBe('bad')
    expect(deltaTone(12, 'bad')).toBe('bad')
    expect(deltaTone(-8, 'bad')).toBe('good')
    expect(deltaTone(25, 'gamble')).toBe('warn')
    expect(deltaTone(0)).toBe('neutral')
  })
})

describe('deadlineTone', () => {
  it('goes calm, then amber, then red as time runs out', () => {
    expect(deadlineTone(40, 50)).toBe('good')
    expect(deadlineTone(20, 50)).toBe('warn')
    expect(deadlineTone(5, 50)).toBe('bad')
    expect(deadlineTone(0, 0)).toBe('bad')
  })
})

describe('keyLabel', () => {
  it('shows named keys as their caps and letters upper-case', () => {
    expect(keyLabel('Enter')).toBe('↵')
    expect(keyLabel(' ')).toBe('Space')
    expect(keyLabel('ArrowLeft')).toBe('←')
    expect(keyLabel('y')).toBe('Y')
    expect(keyLabel('1')).toBe('1')
  })
})

describe('popDelta', () => {
  it('lets small drifts add up until they reach minDelta', () => {
    expect(popDelta(70, 70.4, 1)).toBeNull()
    expect(popDelta(70, 71.2, 1)).toBeCloseTo(1.2)
    expect(popDelta(312, 52, 1)).toBe(-260)
    expect(popDelta(5, Number.NaN, 1)).toBeNull()
  })
})
