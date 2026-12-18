// Focus is where the keys go, and nothing else (verify-desk-w3e-r2, verify-keysplay-w3e-r3): a minimized terminal came
// back by its key across the frame's edge and on air, over claude 1 and the facecam, or exactly on top of claude 3, or
// inside a frame the inbox filled; and a click to focus a window raised it over code laid on it in a corner, taking
// the code off the stream.
import { describe, expect, it } from 'vitest'
import { createGame, dispatch } from '../../sim/core'
import { fixtureState } from '../../sim/fixtures'
import { pick, randInt } from '../../sim/rng'
import { COLS, ROWS, addPane, onAir, windowOf } from '../../sim/systems/desk'
import { minOf } from '../../sim/systems/desk/layout'
import type { DeskAction, PaneId, Rect, Zone } from '../../sim/systems/desk/types'
import type { GameState } from '../../sim/types'
import { liveKey } from '../keys'

const CODE: Record<string, string> = { Right: 'ArrowRight', Left: 'ArrowLeft', Enter: 'Enter', Backspace: 'Backspace' }

/** Alt+each key, as the live screen routes them; a leading '!' holds Shift too (a preset). */
function alt(s: GameState, ...keys: string[]): void {
  for (const k of keys) {
    const shift = k.startsWith('!')
    const name = shift ? k.slice(1) : k
    for (const a of liveKey({ code: CODE[name] ?? `Digit${name}`, key: '', alt: true, shift }, s) ?? []) dispatch(s, a)
  }
}

/** Day 1 live with every pane a run can have, as the verifier's page had them (`&panes=all`). */
function crowded(): GameState {
  const s = fixtureState('fresh', 8)
  for (const p of ['roblox', 'term:2', 'term:3', 'term:4'] as const) addPane(s, p)
  dispatch(s, { type: 'clock/goLive' })
  return s
}

const overlap = (a: Rect, b: Rect): number =>
  Math.max(0, Math.min(a.c + a.w, b.c + b.w) - Math.max(a.c, b.c)) * Math.max(0, Math.min(a.r + a.h, b.r + b.h) - Math.max(a.r, b.r))

/** Cells of other visible windows that `pane`'s window lies over. */
const over = (s: GameState, pane: PaneId): number => {
  const w = windowOf(s.desk, pane)!
  return s.desk.windows.filter((o) => o !== w && !o.minimized).reduce((n, o) => n + overlap(w.rect, o.rect), 0)
}

const airOf = (s: GameState): string => JSON.stringify(Object.entries(onAir(s.desk).panes).sort())

describe('a minimized window brought back by its key', () => {
  it('comes back off air, and what is on air stays as it was', () => {
    for (const keys of [
      ['!4', 'Right', '5', '6'], // claude 3 came back across the 8-column frame's edge
      ['!3', '6', '2', 'Right', '9', 'Enter', 'Right', 'Right', '1', '4'], // claude 1 inside the frame the inbox filled
      ['!1', 'Enter', '6', '1', 'Backspace', '6', '5'], // claude 2 on top of claude 3
    ]) {
      const s = crowded()
      alt(s, ...keys.slice(0, -1))
      const pane = `term:${Number(keys.at(-1)) - 3}` as PaneId
      expect(windowOf(s.desk, pane)!.minimized, keys.join(' ')).toBe(true)
      const air = airOf(s)
      alt(s, keys.at(-1)!)
      expect(s.desk.focus, keys.join(' ')).toBe(pane)
      expect(windowOf(s.desk, pane)!.minimized).toBe(false)
      expect(onAir(s.desk).panes[pane] ?? 0, keys.join(' ')).toBe(0)
      expect(airOf(s), keys.join(' ')).toBe(air)
    }
  })

  it('lies over no other window where the desk has room for it', () => {
    const s = crowded()
    alt(s, '!1', 'Enter', '6', '1', 'Backspace', '6', '5')
    expect(over(s, 'term:2')).toBe(0)
    expect(over(s, 'term:3')).toBe(0)
  })
})

// verify-desk-w3e-r2: in the Wide layout (preset 4) the inbox, five columns at least, opened across the frame's edge
// with a column on air, though four columns beside the frame were free.
describe('the inbox opened with Alt+9', () => {
  it('opens off air in every layout, with every pane a run can have', () => {
    for (const slot of ['1', '2', '3', '4']) {
      const s = crowded()
      alt(s, `!${slot}`)
      alt(s, '9')
      expect(s.desk.focus).toBe('inbox')
      expect(onAir(s.desk).panes.inbox ?? 0, `layout ${slot}`).toBe(0)
      expect(windowOf(s.desk, 'inbox')!.rect.w, `layout ${slot}`).toBeGreaterThanOrEqual(4)
    }
  })
})

describe('a click that focuses a window', () => {
  it('leaves the code laid over a game in a corner on the stream', () => {
    const s = createGame(3)
    dispatch(s, { type: 'clock/goLive' })
    alt(s, '2') // Gacha Gamblor fills the frame
    dispatch(s, { type: 'desk/air', pane: 'term:1', zone: 'br' })
    const air = airOf(s)
    expect(onAir(s.desk).panes['term:1']).toBeGreaterThan(0)
    dispatch(s, { type: 'desk/focus', pane: 'gacha' })
    expect(s.desk.focus).toBe('gacha')
    expect(airOf(s)).toBe(air)
  })
})

describe('focus, on any desk', () => {
  it('moves no visible window and changes nothing on air, and a window it restores is off air if one fits there', () => {
    const s = createGame(5)
    dispatch(s, { type: 'clock/goLive' })
    for (const p of ['roblox', 'term:2', 'term:3'] as const) addPane(s, p)
    const dice = { rng: 41 }
    const panes = (): PaneId[] => s.desk.windows.flatMap((w) => w.tabs)
    const rect = (): Rect => ({ c: randInt(dice, 0, 11), r: randInt(dice, 0, 7), w: randInt(dice, 2, 7), h: randInt(dice, 2, 7) })
    const zones: (Zone | 'off')[] = ['fill', 'left', 'right', 'top', 'bottom', 'tl', 'tr', 'bl', 'br', 'off']
    const makers: (() => DeskAction)[] = [
      () => ({ type: 'desk/show', pane: pick(dice, panes()) }),
      () => ({ type: 'desk/air', pane: pick(dice, panes()), zone: pick(dice, zones) }),
      () => ({ type: 'desk/place', window: pick(dice, s.desk.windows).id, rect: rect() }),
      () => ({ type: 'desk/minimize', window: pick(dice, s.desk.windows).id }),
      () => ({ type: 'desk/frame', rect: { c: randInt(dice, 0, 4), r: 0, w: randInt(dice, 4, 8), h: randInt(dice, 4, 8) } }),
      () => ({ type: 'desk/preset', slot: pick(dice, [0, 1, 2, 3] as const) }),
    ]
    /** Some spot of the minimum of the pane's window lies wholly off the frame. */
    const roomOff = (p: PaneId): boolean => {
      const min = minOf(windowOf(s.desk, p)!.tabs)
      const F = s.desk.frame
      return F.c >= min.w || COLS - (F.c + F.w) >= min.w || F.r >= min.h || ROWS - (F.r + F.h) >= min.h
    }
    for (let i = 0; i < 400; i++) {
      dispatch(s, pick(dice, makers)())
      for (const p of panes()) {
        const copy = structuredClone(s)
        const was = windowOf(copy.desk, p)!.minimized
        const visible = copy.desk.windows.filter((w) => !w.minimized).map((w) => [w.id, JSON.stringify(w.rect)])
        const air = airOf(copy)
        for (const a of [{ type: 'desk/focus', pane: p }, { type: 'desk/cycle', dir: 1 }] as DeskAction[]) {
          const t = structuredClone(copy)
          dispatch(t, a)
          const at = `step ${i}, ${JSON.stringify(a)}`
          for (const [id, r] of visible) expect(JSON.stringify(t.desk.windows.find((w) => w.id === id)!.rect), at).toBe(r)
          // A pane in a stack shows when focused: that is the tab picked, not focus moving anything. The facecam
          // comes back where it is pinned, on air.
          const one = a.type === 'desk/cycle' || windowOf(t.desk, p)!.tabs.length === 1
          if (one && (a.type === 'desk/cycle' || !was || (roomOff(p) && p !== 'facecam'))) expect(airOf(t), at).toBe(air)
        }
      }
    }
  })
})
