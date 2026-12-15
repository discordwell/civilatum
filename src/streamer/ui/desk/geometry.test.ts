import { describe, expect, it } from 'vitest'
import { createGame, dispatch } from '../../sim/core'
import { rectPx, windowOf } from '../../sim/systems/desk'
import type { Rect } from '../../sim/systems/desk/types'
import { PITCH, preview, resized, snapAt, zoneAt } from './geometry'

const FRAME: Rect = { c: 0, r: 0, w: 6, h: 8 }
const f = rectPx(FRAME)
/** A point at a share of the frame's width and height. */
const at = (fx: number, fy: number): [number, number] => [f.x + f.width * fx, f.y + f.height * fy]

describe('the nine zones over the frame', () => {
  it('are corners, edges and the middle, laid out 1 : 1.2 : 1', () => {
    expect(zoneAt(FRAME, ...at(0.5, 0.5))).toBe('fill')
    expect(zoneAt(FRAME, ...at(0.1, 0.5))).toBe('left')
    expect(zoneAt(FRAME, ...at(0.9, 0.5))).toBe('right')
    expect(zoneAt(FRAME, ...at(0.5, 0.1))).toBe('top')
    expect(zoneAt(FRAME, ...at(0.5, 0.9))).toBe('bottom')
    expect(zoneAt(FRAME, ...at(0.05, 0.05))).toBe('tl')
    expect(zoneAt(FRAME, ...at(0.95, 0.95))).toBe('br')
    // The middle is 1.2 / 3.2 of the frame: just inside its edge is still the middle.
    expect(zoneAt(FRAME, ...at(1 / 3.2 + 0.01, 0.5))).toBe('fill')
    expect(zoneAt(FRAME, ...at(1 / 3.2 - 0.01, 0.5))).toBe('left')
  })

  it('are not there outside the frame', () => {
    expect(zoneAt(FRAME, f.x + f.width + 10, f.y + 10)).toBeNull()
  })
})

describe('a window let go off the frame', () => {
  it('lands on the nearest whole cells, inside the desk', () => {
    const r = rectPx({ c: 7, r: 2, w: 3, h: 4 })
    expect(snapAt(r.x + PITCH.x * 0.4, r.y - PITCH.y * 0.4, 3, 4)).toEqual({ c: 7, r: 2, w: 3, h: 4 })
    expect(snapAt(r.x + PITCH.x * 0.6, r.y, 3, 4)).toEqual({ c: 8, r: 2, w: 3, h: 4 })
    expect(snapAt(5000, -5000, 3, 4)).toEqual({ c: 9, r: 0, w: 3, h: 4 })
  })
})

describe('an edge drag', () => {
  const start: Rect = { c: 6, r: 2, w: 3, h: 3 }
  it('changes the size once the pointer passes half a cell', () => {
    expect(resized(start, { r: true }, PITCH.x * 0.45, 0, { w: 3, h: 3 })).toEqual(start)
    expect(resized(start, { r: true }, PITCH.x * 0.55, 0, { w: 3, h: 3 })).toEqual({ ...start, w: 4 })
    expect(resized(start, { l: true, t: true }, -PITCH.x, -PITCH.y, { w: 3, h: 3 })).toEqual({ c: 5, r: 1, w: 4, h: 4 })
  })

  it('never goes under the minimum or off the desk', () => {
    expect(resized(start, { r: true, b: true }, -1000, -1000, { w: 3, h: 2 })).toEqual({ ...start, w: 3, h: 2 })
    expect(resized(start, { l: true }, 1000, 0, { w: 2, h: 2 })).toEqual({ c: 7, r: 2, w: 2, h: 3 })
    expect(resized(start, { r: true }, 5000, 0, { w: 2, h: 2 })).toEqual({ ...start, w: 6 })
  })
})

describe('a landing preview', () => {
  it('shows exactly where the drop puts things, and changes nothing until the drop', () => {
    const s = createGame(5)
    const before = JSON.stringify(s)
    const term = windowOf(s.desk, 'term:1')!
    const action = { type: 'desk/place', window: term.id, rect: { ...windowOf(s.desk, 'chat')!.rect } } as const
    const pv = preview(s, action)
    expect(JSON.stringify(s)).toBe(before)
    dispatch(s, action)
    expect(pv.desk.windows.map((w) => [w.id, w.rect])).toEqual(s.desk.windows.map((w) => [w.id, w.rect]))
  })

  it('says why a drop would be refused', () => {
    const s = createGame(5)
    dispatch(s, { type: 'desk/frame', rect: { c: 0, r: 0, w: 4, h: 4 } })
    expect(preview(s, { type: 'desk/air', pane: 'overlock', zone: 'tl' }).refused).toMatch(/too small/)
    expect(preview(s, { type: 'desk/air', pane: 'gacha', zone: 'fill' }).refused).toBeNull()
  })
})
