// A terminal opened on the bench goes live where the player sees it (verify-teach-w3g-r1: the bench's lever opened
// claude 2, and with the usual layout the stream started with it minimized, reachable only through the top bar's "+2").
import { describe, expect, it } from 'vitest'
import { goLive, newGame } from '../../sim/testkit'
import type { GameState } from '../../sim/types'
import type { PaneId } from '../../sim/systems/desk/types'
import { act, getState, loadState } from '../store'
import { openOnBench, pickOnBench } from './Panels'

const windowOf = (s: GameState, pane: PaneId) => s.desk.windows.find((w) => w.tabs.includes(pane))!

describe('a terminal opened on the bench', () => {
  it('joins claude 1\'s window as a tab when the layout has no room, at its front where its name shows', () => {
    loadState(newGame(3))
    expect(getState().desk.focus).toBe('term:1')
    openOnBench([{ type: 'agents/open' }])
    const s = getState()
    expect(windowOf(s, 'term:2').minimized).toBe(false)
    expect(windowOf(s, 'term:2')).toBe(windowOf(s, 'term:1'))
    expect(windowOf(s, 'term:2').active).toBe('term:2') // a tab behind shows only its icon
    expect(s.desk.focus).toBe('term:2') // the keys were in this window: they stay with its front
    goLive(s)
    expect(windowOf(s, 'term:2').minimized).toBe(false)
  })

  it('leaves the keys in another window where they were', () => {
    loadState(newGame(3))
    act({ type: 'desk/focus', pane: 'chat' })
    openOnBench([{ type: 'agents/open' }])
    const s = getState()
    expect(windowOf(s, 'term:2')).toBe(windowOf(s, 'term:1'))
    expect(windowOf(s, 'term:2').active).toBe('term:2')
    expect(s.desk.focus).toBe('chat')
  })

  it('stays in view when a usual layout that does not name it is picked, by click or key', () => {
    loadState(newGame(3))
    openOnBench([{ type: 'agents/open' }, { type: 'agents/open' }])
    pickOnBench(0)
    const s = getState()
    for (const p of ['term:2', 'term:3'] as const) expect(windowOf(s, p).minimized, p).toBe(false)
  })

  it('leaves a terminal minimized that a saved layout keeps minimized, the player\'s own choice', () => {
    loadState(newGame(3))
    openOnBench([{ type: 'agents/open' }])
    act({ type: 'desk/untab', pane: 'term:2', rect: { c: 0, r: 0, w: 3, h: 3 } })
    act({ type: 'desk/minimize', window: windowOf(getState(), 'term:2').id })
    expect(windowOf(getState(), 'term:1').minimized).toBe(false)
    act({ type: 'desk/preset', slot: 1, save: true })
    pickOnBench(0)
    pickOnBench(1)
    expect(windowOf(getState(), 'term:2').minimized).toBe(true)
    expect(windowOf(getState(), 'term:1').minimized).toBe(false)
  })
})
