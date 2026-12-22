import { describe, expect, it } from 'vitest'
import { createGame, dispatch } from '../../sim/core'
import { fixtureState } from '../../sim/fixtures'
import { addPane, rectPx, windowOf } from '../../sim/systems/desk'
import type { Rect } from '../../sim/systems/desk/types'
import { BAR_PX, PITCH, TERM_HEAD_PX, faceBox, meets, pressFocus, preview, resized, snapAt, zoneAt } from './geometry'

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
    expect(preview(s, { type: 'desk/air', pane: 'deadwatch', zone: 'tl' }).refused).toMatch(/too small/)
    expect(preview(s, { type: 'desk/air', pane: 'gacha', zone: 'fill' }).refused).toBeNull()
  })
})

// play-w3d: the facecam in the frame's top-right corner covered Gacha Gamblor's title bar and logo (the default desk
// after Alt+2, and the agents fixture), and a click on that title bar hit the facecam.
describe('the facecam as drawn', () => {
  const PRESETS = [0, 1, 2, 3] as const
  it('leaves the title bars under it whole, in every preset, with every pane a run can have', () => {
    for (const fixture of ['fresh', 'midRun', 'lateRun', 'agents'] as const) {
      const s = fixtureState(fixture, 7)
      for (const p of ['roblox', 'term:2', 'term:3', 'term:4'] as const) addPane(s, p)
      for (const slot of PRESETS) {
        dispatch(s, { type: 'desk/preset', slot })
        const face = faceBox(s.desk)!
        const bars = s.desk.windows
          .filter((w) => !w.minimized && w.tabs[0] !== 'facecam')
          .filter((w) => meets({ ...rectPx(w.rect), height: BAR_PX }, face))
          .map((w) => w.active)
        expect(bars, `${fixture}, preset ${slot + 1}`).toEqual([])
        // Over a game's play it is drawn smaller (camFit), but its face, under its 28 px bar, stays big enough to read.
        expect(Math.min(face.width, face.height - 28), `${fixture}, preset ${slot + 1}`).toBeGreaterThan(70)
      }
    }
  })

  it('keeps its cells: what is on air does not change', () => {
    const s = createGame(3)
    dispatch(s, { type: 'desk/show', pane: 'gacha' })
    const face = windowOf(s.desk, 'facecam')!
    expect(face.rect).toEqual({ c: 4, r: 0, w: 2, h: 2 })
    expect(faceBox(s.desk)).toEqual({ x: 488, y: 60 + BAR_PX + 4, width: 228, height: 200 - BAR_PX - 4 })
    dispatch(s, { type: 'desk/show', pane: 'facecam' }) // filling the frame, it is drawn over all of it
    expect(faceBox(s.desk)).toEqual(rectPx(s.desk.frame))
  })

  // (verify-tidyui-w3f) In the frame's right half the facecam lay over a terminal's header row: its progress bar, its
  // cost and the top of its log.
  it("leaves a terminal's header row under it whole, the face as tall as over any other window", () => {
    const s = createGame(8)
    dispatch(s, { type: 'desk/air', pane: 'gacha', zone: 'left' })
    dispatch(s, { type: 'desk/focus', pane: 'term:1' })
    dispatch(s, { type: 'desk/air', pane: 'term:1', zone: 'right' })
    const term = rectPx(windowOf(s.desk, 'term:1')!.rect)
    const face = faceBox(s.desk)!
    expect(meets(face, term)).toBe(true) // it does lie over the terminal
    expect(face.y).toBeGreaterThanOrEqual(term.y + BAR_PX + TERM_HEAD_PX)
    expect(face.height).toBe(200 - BAR_PX - 4)
  })
})

describe('a press on a window', () => {
  // verify-screens-w3i-r3: the facecam lies over Deadwatch's top-right corner, and a click on it took the keyboard from
  // Deadwatch. The browser's focus is checked on the real desk (face.check.mjs); here, the desk's.
  it('leaves the keys where they are when it lands on the facecam, and brings up any other window with them', () => {
    const s = createGame(5)
    dispatch(s, { type: 'clock/goLive' })
    dispatch(s, { type: 'desk/show', pane: 'deadwatch' })
    dispatch(s, { type: 'desk/focus', pane: 'deadwatch' })
    expect(s.desk.focus).toBe('deadwatch')
    const press = (pane: 'facecam' | 'deadwatch' | 'term:1'): void => {
      const a = pressFocus(s.desk, windowOf(s.desk, pane)!)
      if (a) dispatch(s, a)
    }
    press('facecam')
    expect(s.desk.focus).toBe('deadwatch')
    press('deadwatch')
    expect(s.desk.focus).toBe('deadwatch')
    press('term:1')
    expect(s.desk.focus).toBe('term:1')
    press('facecam')
    expect(s.desk.focus).toBe('term:1')
  })
})
