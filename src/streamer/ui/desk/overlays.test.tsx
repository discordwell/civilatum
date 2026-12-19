// What lies over the desk's windows covers nothing the player needs (play-w3d): private toasts lay over chat's first
// lines, a sponsor's tag on the frame's bottom edge over the terminal's prompt footer, and the stream's alerts over
// Gacha Gamblor's logo at the top of the frame.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createGame, dispatch } from '../../sim/core'
import { fixtureState } from '../../sim/fixtures'
import { onAir, rectPx } from '../../sim/systems/desk'
import type { GameState } from '../../sim/types'
import { LiveScreen } from '../live/LiveScreen'
import { loadState } from '../store'
import { toast } from '../toasts'
import { alertsBox } from './Frame'
import { BAR_PX, TAGS_PX, edgeColumn, faceBox, meets } from './geometry'
import { PaneToasts, Toasts, toastSpot } from './Toasts'

function live(): GameState {
  const s = createGame(3)
  dispatch(s, { type: 'clock/goLive' })
  return s
}

/** The live screen as drawn, and the markup of the window holding `pane`. */
function drawn(s: GameState): { html: string; slot: (pane: string) => string } {
  loadState(s)
  const html = renderToStaticMarkup(<LiveScreen />)
  return {
    html,
    slot: (pane) => {
      const at = html.indexOf(`data-pane="${pane}"`)
      const start = html.lastIndexOf('<div class="sm-win-slot', at)
      return html.slice(start, html.indexOf('data-window', at + 1) > 0 ? html.indexOf('data-window', at + 1) : undefined)
    },
  }
}

describe('private toasts over chat', () => {
  it("sit in chat's own flow, under its pinned title and over its log, instead of over its lines", () => {
    const s = live()
    toast({ title: 'New build: Trail West', detail: 'Alt+8 puts it on stream.' })
    expect(toastSpot(s).at).toBe('chat')
    expect(renderToStaticMarkup(<Toasts s={s} />)).toBe('')
    expect(renderToStaticMarkup(<PaneToasts s={s} pane="chat" />)).toContain('New build: Trail West')
    const chat = drawn(s).slot('chat')
    const toasts = chat.indexOf('data-toasts="chat"')
    expect(toasts).toBeGreaterThan(-1)
    expect(toasts).toBeLessThan(chat.indexOf('sm-win-body'))
  })

  // Regression (verify-polish-w3e-r3): the inbox opened over chat, as Alt+9 opens it on the first layout, left the
  // toasts no strip of desk, and they went over the top bar's Fast chip and the build's progress.
  it("sit in the inbox's own flow, under its title bar, when the inbox is open over chat", () => {
    const s = live()
    dispatch(s, { type: 'desk/focus', pane: 'inbox' })
    toast({ title: 'New mail', detail: 'KeyKrush Keyboards: a terminal deal' })
    expect(toastSpot(s).at).toBe('inbox')
    expect(renderToStaticMarkup(<Toasts s={s} />)).toBe('')
    const inbox = drawn(s).slot('inbox')
    const toasts = inbox.indexOf('data-toasts="inbox"')
    expect(toasts).toBeGreaterThan(inbox.indexOf('sm-win-bar'))
    expect(toasts).toBeLessThan(inbox.indexOf('sm-win-body'))
    expect(drawn(s).slot('chat')).not.toContain('data-toasts')
  })

  // Regression (verify-tidyui-w3f-r1): in the Wide layout with chat filling the frame, two terminals held the top of the
  // strip beside the frame and nothing lay under them, yet the toasts went over the top bar's layouts.
  it('sit lower in a strip of desk beside the frame when only its top is taken', () => {
    const s = fixtureState('agents', 7)
    dispatch(s, { type: 'clock/goLive' })
    dispatch(s, { type: 'desk/preset', slot: 3 })
    dispatch(s, { type: 'desk/air', pane: 'chat', zone: 'fill' })
    const spot = toastSpot(s)
    expect(spot.at).toBe('right')
    const box = { ...spot, height: 110 }
    for (const w of s.desk.windows.filter((x) => !x.minimized)) expect(meets(rectPx(w.rect), box), w.active).toBe(false)
    toast({ title: 'New mail', detail: 'KeyKrush Keyboards: a terminal deal' })
    const html = renderToStaticMarkup(<Toasts s={s} />)
    expect(html).toContain('data-toasts="right"')
    expect(html).toContain(`left:${spot.x}px;top:${spot.y}px`)
  })
})

describe("the frame's bottom-edge tags", () => {
  const keykrush = (s: GameState): void => {
    s.inbox.deals.push({ kind: 'onAir', mail: 999, def: 'keykrush', pays: 6000, source: 'terminal', share: 0.5, seconds: 45, betLevel: 0, startBy: 9999, run: 1 })
  }

  it('make the windows on air along that edge end above them, and only while a tag shows', () => {
    const s = live()
    dispatch(s, { type: 'desk/air', pane: 'term:1', zone: 'left' })
    dispatch(s, { type: 'desk/air', pane: 'gacha', zone: 'right' })
    const before = drawn(s)
    expect(before.html).not.toContain('sm-edge-tag')
    const lifted = `style="bottom:${TAGS_PX}px"`
    expect(before.slot('term:1')).not.toContain(lifted)
    keykrush(s)
    const after = drawn(s)
    expect(after.html).toContain('sm-edge-tag')
    expect(after.slot('term:1')).toContain(lifted)
    expect(after.slot('gacha')).toContain(lifted)
    expect(after.slot('chat')).not.toContain(lifted) // off air
  })
})

describe("the stream's alerts", () => {
  it("dock under the facecam, clear of the frame's top and of the title bars there", () => {
    const s = live()
    dispatch(s, { type: 'desk/show', pane: 'gacha' }) // Gacha fills the frame, its logo along the top left
    const box = alertsBox(s.desk)
    const f = rectPx(s.desk.frame)
    const face = faceBox(s.desk)!
    expect(box.y).toBeGreaterThanOrEqual(face.y + face.height)
    expect(box.x + box.width).toBeLessThanOrEqual(f.x + f.width)
    expect(meets(box, { ...f, height: BAR_PX })).toBe(false)
    // Not in the top centre, where Gacha's logo is.
    expect(meets(box, { x: f.x, y: f.y, width: f.width * 0.66, height: 140 })).toBe(false)
    expect(edgeColumn(s.desk).side).toBe('right')
    expect(onAir(s.desk).share.gacha).toBe(1)
  })
})
