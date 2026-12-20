// A layout picked on a run that lacks panes it names leaves no empty cells: layout 3 on a new run went live with the
// frame's top five rows empty and a 350 px band between the frame and chat (verify-desk-w3k-r1).
import { describe, expect, it } from 'vitest'
import { COLS, ROWS, addPane, onAir, windowOf } from '../../sim/systems/desk'
import type { DeskState, PaneId } from '../../sim/systems/desk/types'
import { act, goLive, newGame } from '../../sim/testkit'
import type { GameState } from '../../sim/types'
import { layoutNow } from '../bench/view'
import { liveKey } from '../keys'
import { presetActions } from './fill'

/** Alt+Shift+n on the live screen, as the router sends it. */
function layoutKey(s: GameState, n: number): void {
  for (const a of liveKey({ code: `Digit${n}`, key: String(n), alt: true, shift: true }, s) ?? []) act(s, a)
}

/** Desk columns no window shows in. */
function emptyColumns(d: DeskState): number[] {
  const shown = d.windows.filter((w) => !w.minimized)
  return Array.from({ length: COLS }, (_, c) => c).filter((c) => !shown.some((w) => c >= w.rect.c && c < w.rect.c + w.rect.w))
}

const rectOf = (s: GameState, p: PaneId) => windowOf(s.desk, p)!.rect

describe('a layout on a run without every pane it names', () => {
  it('layout 3 on a new run fills the frame and leaves no band to chat', () => {
    const s = newGame(2715)
    goLive(s)
    layoutKey(s, 3)
    expect(s.desk.frame).toEqual({ c: 0, r: 0, w: 7, h: 8 })
    expect(onAir(s.desk).cells.empty).toBe(0)
    expect(emptyColumns(s.desk)).toEqual([])
    expect(rectOf(s, 'gacha')).toEqual({ c: 0, r: 0, w: 3, h: 8 })
    expect(rectOf(s, 'term:1')).toEqual({ c: 3, r: 0, w: 4, h: 8 })
    expect(rectOf(s, 'chat')).toEqual({ c: 7, r: 0, w: 5, h: ROWS })
    expect(rectOf(s, 'facecam')).toEqual({ c: 5, r: 0, w: 2, h: 2 }) // over claude 1's top right, in the frame's corner
  })

  it('is the layout the bench lights after a click on it, and after a script sends the layout alone', () => {
    const s = newGame(2715)
    for (const a of presetActions(s.desk, 2)) act(s, a)
    expect(layoutNow(s)).toBe(2)
    const t = newGame(2715)
    act(t, { type: 'desk/preset', slot: 2 })
    expect(layoutNow(t)).toBe(2)
  })

  it('grows only into the cells of the panes it lacks: with the game window, the terminals column goes to chat', () => {
    const s = newGame(2716)
    addPane(s, 'roblox')
    for (const a of presetActions(s.desk, 2)) act(s, a)
    expect(rectOf(s, 'roblox')).toEqual({ c: 0, r: 0, w: 7, h: 5 })
    expect(rectOf(s, 'gacha')).toEqual({ c: 0, r: 5, w: 3, h: 3 })
    expect(rectOf(s, 'term:1')).toEqual({ c: 3, r: 5, w: 4, h: 3 })
    expect(rectOf(s, 'chat')).toEqual({ c: 7, r: 0, w: 5, h: 8 })
  })

  it('sends the layout alone when the run has every pane it names', () => {
    const s = newGame(2717)
    expect(presetActions(s.desk, 0)).toEqual([{ type: 'desk/preset', slot: 0 }])
    expect(presetActions(s.desk, 1)).toEqual([{ type: 'desk/preset', slot: 1 }])
  })

  it('the Wide layout with one terminal: claude 1 takes claude 2 cells above chat', () => {
    const s = newGame(2718)
    goLive(s)
    layoutKey(s, 4)
    expect(rectOf(s, 'term:1')).toEqual({ c: 8, r: 0, w: 4, h: 4 })
    expect(emptyColumns(s.desk)).toEqual([])
  })
})
