// Where the guest's call sits over the frame (play-w3d: the call tile and the guest's line sat in the middle of the
// stream box, over the terminal's code that the guest's visit asks the player to show).
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createGame, dispatch } from '../../../sim/core'
import { fixtureState } from '../../../sim/fixtures'
import { rectPx, windowOf } from '../../../sim/systems/desk'
import type { DeskState } from '../../../sim/systems/desk/types'
import { playUntil } from '../../../sim/testkit'
import type { GameState } from '../../../sim/types'
import { edgeColumn, faceBox, meets } from '../../desk/geometry'
import { liveKey } from '../../keys'
import { loadState } from '../../store'
import { CallLayer } from './CallLayer'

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
