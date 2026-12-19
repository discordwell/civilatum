// "Go live with" lights the layout the stream opens with, and none when the desk is in none of them. Going live keeps
// the desk as it is (play-first10: all three sessions opened day 2 on yesterday's hand-made desk while the bench lit
// layout 1 or 3, the last layout picked).
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LAYOUT_TEXT } from '../../content/screens'
import type { PaneId } from '../../sim/systems/desk/types'
import { act, goLive, newGame, nextDay, playStream } from '../../sim/testkit'
import type { GameState } from '../../sim/types'
import { Rail } from './Panels'
import { layoutNow, showTerminals, terminalsTo } from './view'

/** The layouts the rail lights, by their key. */
const lit = (s: GameState): number[] =>
  [...renderToStaticMarkup(<Rail s={s} sections={[]} />).matchAll(/class="bn-layout( on)?"/g)].flatMap((m, i) =>
    m[1] ? [i + 1] : [],
  )

const places = (s: GameState): string =>
  JSON.stringify(s.desk.windows.map((w) => [w.tabs, w.rect, w.minimized]).sort((a, b) => String(a[0]).localeCompare(String(b[0]))))

describe('the layout to go live with', () => {
  it('is the layout the desk is in: the first on a new run, the one a key picks', () => {
    const s = newGame(3)
    expect(layoutNow(s)).toBe(0)
    expect(lit(s)).toEqual([1])
    act(s, { type: 'desk/preset', slot: 2 })
    expect(lit(s)).toEqual([3])
  })

  it('lights none when yesterday left the desk in none of them, and says the stream opens as it was left', () => {
    const s = newGame(4)
    // Day 1 ends with the code filling the stream, as play-first10's keys player left it.
    playStream(s, (x) => {
      if (x.clock.sec > 300 && x.desk.frame.w < 12) act(x, { type: 'desk/air', pane: 'term:1', zone: 'fill' })
    })
    nextDay(s)
    expect(s.clock.phase).toBe('bench')
    expect(s.desk.lastPreset).toBe(0) // the last layout picked, which the bench used to light
    expect(layoutNow(s)).toBeNull()
    expect(lit(s)).toEqual([])
    expect(renderToStaticMarkup(<Rail s={s} sections={[]} />)).toContain(LAYOUT_TEXT.none)
    // The stream opens with that desk.
    const before = places(s)
    goLive(s)
    expect(places(s)).toBe(before)
  })

  it('stays lit when the bench opens a terminal into it, as its lever and its + do', () => {
    const s = newGame(5)
    const known = new Set(s.agents.terminals.map((t) => t.id))
    act(s, { type: 'agents/open' })
    const opened = s.agents.terminals.filter((t) => !known.has(t.id)).map((t): PaneId => `term:${t.id}`)
    act(s, ...showTerminals(s, opened))
    expect(layoutNow(s)).toBe(0)
  })

  // Found on the page (build-day1-w3h): + twice then - put claude 1 in front of the window, where the layout's key
  // leaves claude 2, and "Go live with" went dark over the same windows. Which tab is in front is not the layout.
  it('stays lit when the bench closes a terminal out of it', () => {
    const s = newGame(11)
    for (const n of [2, 3, 2]) {
      const known = new Set(s.agents.terminals.map((t) => t.id))
      act(s, ...terminalsTo(s, n))
      const opened = s.agents.terminals.filter((t) => !known.has(t.id)).map((t): PaneId => `term:${t.id}`)
      act(s, ...showTerminals(s, opened))
      expect(layoutNow(s), `${n} terminals`).toBe(0)
    }
  })
})
