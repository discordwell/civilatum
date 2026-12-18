// Where the guest's call sits over the frame (play-w3d: the call tile and the guest's line sat in the middle of the
// stream box, over the terminal's code that the guest's visit asks the player to show).
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createGame, dispatch } from '../../../sim/core'
import { fixtureState } from '../../../sim/fixtures'
import { addPane, onAir, rectPx, windowOf } from '../../../sim/systems/desk'
import { openLine } from '../../../sim/systems/guests'
import type { DeskState } from '../../../sim/systems/desk/types'
import { playUntil } from '../../../sim/testkit'
import type { GameState } from '../../../sim/types'
import { ALERTS_PX, BAR_PX, CALL_PX, alertsBeside, edgeColumn, faceBox, meets } from '../../desk/geometry'
import { liveKey } from '../../keys'
import { loadState } from '../../store'
import { LiveScreen } from '../../live/LiveScreen'
import { CallLayer, callInStrip } from './CallLayer'

/** Live with a guest on call and their first line open, code in `zone` of the frame and Gacha in the other half. */
function onCall(code: 'left' | 'right' | 'fill'): GameState {
  const s = createGame(12)
  dispatch(s, { type: 'stream/senses', mic: 'off', camera: false })
  s.clock.day = 3
  dispatch(s, { type: 'clock/goLive' })
  dispatch(s, { type: 'desk/air', pane: 'term:1', zone: code })
  if (code !== 'fill') dispatch(s, { type: 'desk/air', pane: 'gacha', zone: code === 'left' ? 'right' : 'left' })
  s.guests.meter = 99.99
  playUntil(s, (x) => x.inbox.mail.some((m) => m.kind === 'invite'), undefined, 30)
  for (const a of liveKey({ code: 'KeyY', key: 'y', alt: true }, s) ?? []) dispatch(s, a)
  playUntil(s, (x) => x.guests.visit?.open != null, undefined, 40)
  return s
}

/** As onCall, with claude 1 in the frame's left half and claude 2 in its right half, as play-w3f laid them. */
function twoTerminals(): GameState {
  const s = onCall('left')
  dispatch(s, { type: 'desk/air', pane: 'gacha', zone: 'off' })
  addPane(s, 'term:2')
  dispatch(s, { type: 'desk/focus', pane: 'term:2' })
  dispatch(s, { type: 'desk/air', pane: 'term:2', zone: 'right' })
  return s
}

const onAirShares = (s: GameState) => Object.fromEntries(Object.entries(onAir(s.desk).share).filter(([, v]) => v > 0))

/** Stage pixels of the terminals on air the box covers. */
const codeUnder = (d: DeskState, b: { x: number; y: number; width: number; height: number }): number =>
  d.windows
    .filter((w) => !w.minimized && w.active.startsWith('term:'))
    .reduce((n, w) => {
      const r = rectPx(w.rect)
      const x = Math.min(r.x + r.width, b.x + b.width) - Math.max(r.x, b.x)
      const y = Math.min(r.y + r.height, b.y + b.height) - Math.max(r.y, b.y)
      return n + (x > 0 && y > 0 ? x * y : 0)
    }, 0)

describe("the guest's call over the frame", () => {
  it('docks the tile and the open line in a column down the side edge away from the code', () => {
    for (const code of ['left', 'right'] as const) {
      const s = onCall(code)
      expect(s.guests.visit?.open, code).not.toBeNull()
      const col = edgeColumn(s.desk, true)
      const f = rectPx(s.desk.frame)
      expect(col.side, code).toBe(code === 'left' ? 'right' : 'left')
      expect(codeUnder(s.desk, col), code).toBe(0)
      // Two cells wide, against the frame's edge, inside it.
      expect(col.width).toBe(228)
      expect(col.side === 'right' ? f.x + f.width - (col.x + col.width) : col.x - f.x).toBe(8)
      loadState(s)
      const html = renderToStaticMarkup(<CallLayer s={s} />)
      const column = html.slice(html.indexOf('data-edge-col'))
      expect(column).toContain('sm-call-tile')
      expect(column).toContain('sm-call-line')
      expect(html.indexOf('sm-call-tile')).toBeGreaterThan(html.indexOf('data-edge-col'))
    }
  })

  // verify-desk-w3e-r1: with the code in the right half and Gacha Gamblor in the left, the column lay over its logo.
  it("docks under a game's logo on the side away from the facecam when that covers no more code", () => {
    const s = onCall('right')
    const col = edgeColumn(s.desk, true)
    expect(col.side).toBe('left')
    const gacha = rectPx(windowOf(s.desk, 'gacha')!.rect)
    expect(col.y).toBeGreaterThanOrEqual(gacha.y + BAR_PX + 96)
    expect(codeUnder(s.desk, col)).toBe(0)
  })

  // verify-desk-w3e-r2: with code in the frame's bottom half and Gacha Gamblor in its top half, the call's countdown pill
  // sat on the logo's "Gacha": the column took the largest header there could be, and under that its line reached code.
  it("docks under Gacha Gamblor's logo as drawn when code fills the frame's bottom half, over neither", () => {
    const s = onCall('fill')
    for (const code of ['Digit4', 'ArrowDown', 'Digit2']) for (const a of liveKey({ code, key: '', alt: true }, s) ?? []) dispatch(s, a)
    const gacha = rectPx(windowOf(s.desk, 'gacha')!.rect)
    const term = rectPx(windowOf(s.desk, 'term:1')!.rect)
    expect(term.y).toBeGreaterThan(gacha.y) // code below, Gacha above
    // As Chrome draws them at 1440x900: the logo's header ends 83 px into the window, the call with a line is 266 tall.
    const logo = { x: gacha.x, y: gacha.y, width: 270, height: 83 }
    const col = edgeColumn(s.desk, true, { callPx: 266, headers: { gacha: gacha.y + 83 } })
    expect(meets({ ...col, height: 266 }, logo)).toBe(false)
    expect(codeUnder(s.desk, { ...col, height: 266 })).toBe(0)
    loadState(s)
    const html = renderToStaticMarkup(<CallLayer s={s} />)
    expect(html).toMatch(/<div class="sm-call-tile[^"]*"[^>]*>.*left on the call/) // the countdown is the tile's own line
  })

  // verify-desk-w3e-r1: in Show and build, two donations stacked under the guest's line lay over claude 1's title bar.
  it('stacks the alerts beside the call when under it they would lie over the code', () => {
    const s = onCall('fill')
    for (const p of ['roblox', 'term:2', 'term:3', 'term:4'] as const) addPane(s, p)
    dispatch(s, { type: 'desk/preset', slot: 2 })
    const col = edgeColumn(s.desk, true)
    const under = { x: col.x, y: col.y + CALL_PX.line + 8, width: col.width, height: ALERTS_PX }
    expect(codeUnder(s.desk, under)).toBeGreaterThan(0)
    const beside = alertsBeside(s.desk, col, CALL_PX.line)!
    expect(beside).not.toBeNull()
    expect(codeUnder(s.desk, beside)).toBe(0)
    expect(meets(beside, col)).toBe(false)
    // Under a tile alone they would lie over the build's gauges and family row, its HUD along its bottom: they go down
    // the frame's other edge, clear of the code still (verify-tidyui-w3f-r1: Last Exit's family row).
    const flow = { x: col.x, y: col.y + CALL_PX.tile + 8, width: col.width, height: ALERTS_PX }
    const tile = alertsBeside(s.desk, col, CALL_PX.tile) ?? flow
    const build = rectPx(windowOf(s.desk, 'roblox')!.rect)
    expect(meets(tile, { ...build, y: build.y + build.height - 80, height: 80 })).toBe(false)
    expect(codeUnder(s.desk, tile)).toBe(0)
  })

  // verify-tidyui-w3f-r1: with Gacha Gamblor in the frame's top half, the call docked under its logo, and its replies
  // and the alerts stacked beside it covered the board's left and middle, "Click to drop a ball" with them.
  it("folds the open line over a game, and stacks the alerts down the frame's other edge, off the board's middle", () => {
    const s = onCall('fill')
    for (const code of ['Digit4', 'ArrowDown', 'Digit2']) for (const a of liveKey({ code, key: '', alt: true }, s) ?? []) dispatch(s, a)
    const gacha = rectPx(windowOf(s.desk, 'gacha')!.rect)
    // As Chrome draws them at 1440x900: the folded call is 141 tall, the logo's header ends 83 px into the window.
    const headers = { gacha: gacha.y + 83 }
    const col = edgeColumn(s.desk, true, { callPx: 141, headers })
    const alerts = alertsBeside(s.desk, col, CALL_PX.fold, headers)!
    expect(alerts).not.toBeNull() // under the call they would reach the code
    expect(codeUnder(s.desk, alerts)).toBe(0)
    // The board's middle, where Chrome draws "Click to drop a ball" (40% to 60% of the window's width).
    expect(meets(alerts, { ...gacha, x: gacha.x + gacha.width * 0.36, width: gacha.width * 0.28 })).toBe(false)
    expect(meets(alerts, { ...gacha, height: 83 })).toBe(false) // the logo
    loadState(s)
    const html = renderToStaticMarkup(<CallLayer s={s} />)
    expect(html).toContain('sm-call-line folded')
    expect(html).toContain('data-call-fold')
    expect(html).toContain('<button') // the replies, to open under the row
  })

  // (play-w3f) With two terminals filling the frame, the call column and the whole line card lay over claude 2's log.
  // Regression (verify-playfix-w3g-r1): folded, the tile and the line still lay over it, on either side of the frame.
  it.each(['two terminals', 'one terminal'] as const)(
    'docks the call along the bottom edge, the windows there ending above it, with %s filling the frame',
    (code) => {
      const s = code === 'one terminal' ? onCall('fill') : twoTerminals()
      expect(onAirShares(s)).toEqual({ terminal: 1 })
      expect(callInStrip(s)).toBe(true)
      loadState(s)
      const html = renderToStaticMarkup(<CallLayer s={s} />)
      const strip = html.slice(html.indexOf('data-call-strip'))
      expect(strip).toContain('sm-call-tile')
      expect(strip).toContain('sm-call-line folded')
      const column = html.slice(html.indexOf('data-edge-col'), html.indexOf('sm-call-strip'))
      expect(column).not.toContain('sm-call')
      // The terminals as the desk draws them, ended above the strip, and the strip at its least height.
      const f = rectPx(s.desk.frame)
      const box = { x: f.x + 8, y: f.y + f.height - 8 - CALL_PX.strip, width: f.width - 16, height: CALL_PX.strip }
      const live = renderToStaticMarkup(<LiveScreen />)
      const terms = s.desk.windows.filter((w) => !w.minimized && w.active.startsWith('term:') && onAir(s.desk).panes[w.active])
      expect(terms.length).toBe(code === 'one terminal' ? 1 : 2)
      for (const w of terms) {
        const lift = Number(new RegExp(`data-window="${w.id}"[^>]*><section[^>]*style="bottom:(\\d+)px`).exec(live)?.[1])
        expect(lift, w.active).toBeGreaterThan(CALL_PX.strip)
        const r = rectPx(w.rect)
        expect(meets({ ...r, height: r.height - lift }, box), w.active).toBe(false)
      }
    },
  )

  it('keeps the call in the column where a side edge is clear of code', () => {
    for (const code of ['left', 'right'] as const) {
      const s = onCall(code)
      expect(callInStrip(s), code).toBe(false)
      loadState(s)
      const html = renderToStaticMarkup(<CallLayer s={s} />)
      expect(html, code).not.toContain('data-call-strip')
      expect(renderToStaticMarkup(<LiveScreen />), code).not.toMatch(/<section[^>]*style="bottom:/)
    }
  })

  it('hangs under the facecam on its side, clear of it, with code filling the frame', () => {
    const s = onCall('fill')
    const col = edgeColumn(s.desk, true)
    expect(col.side).toBe('right')
    const face = faceBox(s.desk)!
    expect(meets(col, face)).toBe(false)
    expect(col.y).toBeGreaterThanOrEqual(face.y + face.height)
  })

  it('stays inside the frame and clear of the facecam in every preset of every live fixture', () => {
    for (const name of ['midRun', 'lateRun', 'agents', 'playtest'] as const) {
      const s = fixtureState(name, 7)
      for (const slot of [0, 1, 2, 3] as const) {
        dispatch(s, { type: 'desk/preset', slot })
        const col = edgeColumn(s.desk, true)
        const f = rectPx(s.desk.frame)
        const face = faceBox(s.desk)
        const at = `${name}, preset ${slot + 1}`
        expect(col.x >= f.x && col.x + col.width <= f.x + f.width && col.y >= f.y, at).toBe(true)
        if (face && windowOf(s.desk, 'facecam')!.rect.w < s.desk.frame.w) expect(meets(col, face), at).toBe(false)
      }
    }
  })
})

// (play-w3f defect 3) During a playtest every key was the build's, T answered no one and the replies were click-only.
describe("the open line's replies", () => {
  const replies = (s: GameState): string[] => {
    loadState(s)
    const html = renderToStaticMarkup(<CallLayer s={s} />)
    return [...html.matchAll(/<button>(.*?)<\/button>/g)].map((m) => m[1]!).filter((b) => !b.startsWith('<'))
  }

  it('mark the one the keys send with their key: T while a game has the keys, the Say line in chat, else the chat key', () => {
    const s = onCall('fill')
    const { wrong } = openLine(s)!.def.ask
    const keyed = wrong === 0 ? 1 : 0
    const capOn = (bs: string[]) => bs.map((b) => /<kbd class="sm-key">(.*?)<\/kbd>/.exec(b)?.[1] ?? null)
    dispatch(s, { type: 'desk/show', pane: 'gacha' })
    expect(capOn(replies(s))).toEqual([0, 1, 2].map((i) => (i === keyed ? 'T' : null)))
    dispatch(s, { type: 'desk/focus', pane: 'chat' })
    expect(capOn(replies(s))).toEqual([0, 1, 2].map((i) => (i === keyed ? '↵' : null)))
    dispatch(s, { type: 'desk/focus', pane: 'term:1' })
    expect(capOn(replies(s))[keyed]).toMatch(/1$/)
  })
})
