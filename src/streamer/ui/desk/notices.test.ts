// What the desk tells the player besides the windows: refusals named as the title bars name them, where private
// toasts go so viewers never see them, the stream title, and day 1's keys lesson.
import { describe, expect, it } from 'vitest'
import { createGame, dispatch, drainOutbox } from '../../sim/core'
import { rectPx, windowOf } from '../../sim/systems/desk'
import type { Rect } from '../../sim/systems/desk/types'
import type { GameState } from '../../sim/types'
import { pickTitle } from '../../content/titles'
import { liveKey } from '../keys'
import { toastFor } from '../toasts'
import { BAR_PX, meets } from './geometry'
import { HINT_SIZE, hintLines, hintSpot } from './KeysHint'
import { toastSpot } from './Toasts'

function live(): GameState {
  const s = createGame(3)
  dispatch(s, { type: 'clock/goLive' })
  drainOutbox(s)
  return s
}

/** Press Alt+key as the live screen does, and return the toasts the events earned. */
function alt(s: GameState, code: string): string[] {
  for (const a of liveKey({ code, key: '', alt: true }, s) ?? []) dispatch(s, a)
  return drainOutbox(s).flatMap((ev) => toastFor(ev, s)?.title ?? [])
}

describe('a refused drop', () => {
  // verify-core-r2: the toast read "That part of the frame is too small for overlock." and "... for term:1."
  it('names the window by its title, never by its id', () => {
    const s = live()
    alt(s, 'Digit3')
    expect(alt(s, 'ArrowLeft')).toEqual(['That part of the frame is too small for Overlock.'])
    dispatch(s, { type: 'desk/frame', rect: { c: 0, r: 0, w: 4, h: 4 } })
    alt(s, 'Digit4')
    expect(alt(s, 'ArrowLeft')).toEqual(['That part of the frame is too small for claude 1.'])
  })
})

describe('private toasts', () => {
  const framed = (frame: Rect, chat: 'clear' | 'minimized'): GameState => {
    const s = live()
    s.desk.frame = frame
    if (chat === 'minimized') windowOf(s.desk, 'chat')!.minimized = true
    return s
  }
  const inside = (s: GameState): boolean => {
    const at = toastSpot(s)
    const f = rectPx(s.desk.frame)
    return at.x < f.x + f.width && f.x < at.x + at.width && at.y < f.y + f.height && at.y + 80 > f.y
  }

  it('sit over chat when chat is clear of the frame', () => {
    expect(toastSpot(framed({ c: 0, r: 0, w: 6, h: 8 }, 'clear')).at).toBe('chat')
  })

  // Regression (verify-events-w3c-r2): with the inbox opened over chat, the toasts went "over chat" all the same and
  // covered the inbox's reading pane, its subject first.
  it("leave chat when another window is drawn over its top, and cover none of that window's mail", () => {
    const s = framed({ c: 0, r: 0, w: 6, h: 8 }, 'clear')
    dispatch(s, { type: 'desk/show', pane: 'inbox' })
    const inbox = rectPx(windowOf(s.desk, 'inbox')!.rect)
    const at = toastSpot(s)
    expect(at.at).toBe('right')
    expect(at.y + 110).toBeLessThanOrEqual(inbox.y + BAR_PX) // two toasts reach its title bar at most
    expect(inside(s)).toBe(false)
  })

  it('go beside or under the frame when chat is away, and never inside it', () => {
    for (const [frame, at] of [
      [{ c: 0, r: 0, w: 6, h: 8 }, 'right'],
      [{ c: 6, r: 0, w: 6, h: 8 }, 'left'],
      [{ c: 0, r: 0, w: 12, h: 5 }, 'below'],
    ] as const) {
      const s = framed(frame, 'minimized')
      expect(toastSpot(s).at).toBe(at)
      expect(inside(s)).toBe(false)
    }
  })

  it('go over the top bar when the frame leaves no room on the desk', () => {
    for (const frame of [
      { c: 0, r: 0, w: 12, h: 8 },
      { c: 1, r: 0, w: 10, h: 8 },
    ]) {
      const s = framed(frame, 'minimized')
      expect(toastSpot(s).at).toBe('bar')
      expect(toastSpot(s).y + 36).toBeLessThanOrEqual(44)
    }
  })
})

describe('the stream title', () => {
  it("is his own day-1 title on day 1, and the event's after a dead stream", () => {
    expect(pickTitle(1, 'novelty', null)).toContain('MAYBE VIBECODE')
    expect(pickTitle(1, 'novelty', 'afterDeadStream')).toContain('WE ARE BACK')
  })

  it("follows the run's stage when the day's own title belongs to another", () => {
    // Day 7's title is a playtest one: a run still in the long middle gets a middle title instead.
    expect(pickTitle(7, 'playtest', null)).toContain('QA DEPARTMENT OF ONE')
    expect(pickTitle(7, 'middle', null)).not.toContain('QA DEPARTMENT OF ONE')
  })
})

describe("day 1's keys lesson", () => {
  it('ticks each line as the player does it with the keys it shows', () => {
    const s = live()
    expect(hintLines(s).map((l) => l.done)).toEqual([false, false])
    alt(s, 'Digit2')
    expect(hintLines(s).map((l) => l.done)).toEqual([true, false])
    alt(s, 'Digit4')
    alt(s, 'ArrowLeft')
    expect(hintLines(s).map((l) => l.done)).toEqual([true, true])
  })

  it('sits beside the frame, outside it, or not at all', () => {
    const s = live()
    const at = hintSpot(s)!
    expect(at.side).toBe('right')
    expect(at.x).toBeGreaterThan(rectPx(s.desk.frame).x + rectPx(s.desk.frame).width)
    s.desk.frame = { c: 0, r: 0, w: 12, h: 8 }
    expect(hintSpot(s)).toBeNull()
  })

  /** The title bars the card covers, by the window's active pane. */
  const barsUnder = (s: GameState): string[] => {
    const card = { ...hintSpot(s)!, ...HINT_SIZE }
    return s.desk.windows
      .filter((w) => !w.minimized && meets(card, { ...rectPx(w.rect), height: BAR_PX }))
      .map((w) => w.active)
  }

  // Regressions: with the inbox open on day 1, the card sat over the inbox's second row (verify-events-w3c-r2); moved
  // off the inbox, over the terminal's title bar, the window its "Code beside it" points at (verify-polish-w3e-r1);
  // then at the frame's bottom, over the eighth row of a day-1 list whose mail was about to lapse (verify-polish-w3e-r2).
  it('covers no part of an open inbox and no title bar, and waits while the inbox fills its side', () => {
    const s = live()
    const third = hintSpot(s)!.y
    expect(barsUnder(s)).toEqual([])
    dispatch(s, { type: 'desk/show', pane: 'inbox' }) // Alt+9: the inbox's home, every height beside the frame
    expect(hintSpot(s)).toBeNull()
    windowOf(s.desk, 'inbox')!.minimized = true
    expect(hintSpot(s)!.y).toBe(third) // a third of the way down again
  })

  it("sits at a height clear of an open inbox and every title bar when the frame's side has one", () => {
    const s = live()
    dispatch(s, { type: 'desk/show', pane: 'inbox' })
    const win = windowOf(s.desk, 'inbox')!
    win.rect = { c: 6, r: 0, w: 6, h: 4 } // the desk's top right, over the terminal and chat's top
    const at = hintSpot(s)!
    expect(meets({ ...at, ...HINT_SIZE }, rectPx(win.rect))).toBe(false)
    expect(barsUnder(s)).toEqual([])
    expect(at.x).toBeGreaterThan(rectPx(s.desk.frame).x + rectPx(s.desk.frame).width)
  })
})
