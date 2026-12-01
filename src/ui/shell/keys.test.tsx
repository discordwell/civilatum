// The keys on the real keyboard listener (user, 2026-11-28: "You're like an actual avatar and you walk around your
// apartment."): a held arrow walks and letting go stops, Up and Down do what the spot you stand at does, T talks at
// the bodega, a click on a spot sends goTo, and a key that can do nothing buzzes.
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createGame, dispatch, step } from '../../sim/core'
import { holdOthersStill } from '../../sim/testkit'
import { TICK_SEC } from '../../sim/types'
import type { GameEvent, GameState, SpotId, View } from '../../sim/types'
import { spot, spotsIn } from '../../sim/world'
import { sfx } from '../audio'
import { getState, loadState, onEvents } from '../store'
import { WorldView } from '../world/WorldView'
import { addEscape, addViewKeys, onKeyDown, onKeyUp, walkTo } from './keys'

vi.mock('../audio', async (original) => ({ ...(await original<typeof import('../audio')>()), sfx: vi.fn() }))

const ev = (key: string, repeat = false) => ({ key, repeat, shiftKey: false, ctrlKey: false, metaKey: false, altKey: false, preventDefault() {} }) as unknown as KeyboardEvent
const down = (key: string, repeat = false) => onKeyDown(ev(key, repeat))
const up = (key: string) => onKeyUp(ev(key))
const buzzes = () => vi.mocked(sfx).mock.calls.filter(([name]) => name === 'deny').length

/** Day 1, nobody else moving, the store on it: sitting at a laptop, or standing at a spot. */
function at(where: View | SpotId): GameState {
  const s = createGame(5)
  holdOthersStill(s)
  dispatch(s, { type: 'clock/startDay' })
  if (where === 'work' || where === 'home') {
    s.player.view = where
    s.player.x = where === 'home' ? 88 : 12
  } else if (where.includes('/')) {
    const sp = spot(where as SpotId)
    s.player.view = sp.place
    s.player.x = sp.x
  } else {
    s.player.view = where as View
    s.player.x = 50
  }
  loadState(s)
  return s
}
const run = (s: GameState, sec: number) => {
  for (let i = 0; i < Math.round(sec / TICK_SEC); i++) step(s, TICK_SEC)
}
const settle = (s: GameState) => {
  for (let i = 0; i < 200 && (s.player.busy || s.player.goTo); i++) step(s, TICK_SEC)
}

beforeEach(() => {
  vi.mocked(sfx).mockClear()
})
afterEach(() => {
  up('ArrowLeft')
  up('ArrowRight')
})

describe('the walking arrows', () => {
  it('walk while held and stop when let go, standing you up from a laptop', () => {
    const s = at('home')
    down('ArrowLeft')
    expect(s.player).toMatchObject({ view: 'room', walk: -1 })
    run(s, 0.5)
    expect(s.player.x).toBeCloseTo(88 - 25, 5)
    up('ArrowLeft')
    expect(s.player.walk).toBe(0)
    run(s, 0.5)
    expect(s.player.x).toBeCloseTo(63, 5)
    expect(buzzes()).toBe(0)
  })

  it('turn to the arrow still held when one is let go, and ignore the key repeating', () => {
    const s = at('room')
    down('ArrowRight')
    down('ArrowLeft')
    expect(s.player.walk).toBe(-1)
    down('ArrowLeft', true)
    up('ArrowLeft')
    expect(s.player.walk).toBe(1)
    up('ArrowRight')
    expect(s.player.walk).toBe(0)
  })

  it('walk into a laptop and sit down at it; the arrow into the laptop you sit at is quiet', () => {
    const s = at('room')
    down('ArrowLeft')
    settle(s)
    run(s, 1.5)
    expect(s.player.view).toBe('work')
    up('ArrowLeft')
    down('ArrowLeft')
    expect(s.player.view).toBe('work')
    expect(buzzes()).toBe(0)
  })

  it('cancel a trip a click started', () => {
    const s = at('room')
    walkTo('room/bed')
    expect(s.player.goTo).toMatchObject({ spot: 'room/bed' })
    down('ArrowLeft')
    expect(s.player.goTo).toBeNull()
    expect(s.player.walk).toBe(-1)
  })

  // Regressions (the stage 3 check, 2026-11-29): a tap let go before the sim's next tick moved you nowhere, and an
  // arrow held through eating was dropped when your hands came free.
  it('move you a step on a tap let go before the sim took one', () => {
    const s = at('room')
    down('ArrowRight')
    up('ArrowRight')
    expect(s.player.walk).toBe(1)
    step(s, TICK_SEC)
    loadState(s) // the ticker publishes each frame it steps
    expect(s.player.walk).toBe(0)
    expect(s.player.x).toBeCloseTo(55, 5)
  })

  it('walk on with the arrow still held when your hands come free', () => {
    const s = at('room')
    s.player.busy = { kind: 'eating', label: 'Eating', remaining: 0.3, total: 3, then: 'room', thenX: 50 }
    loadState(s)
    down('ArrowRight')
    expect(s.player.walk).toBe(0)
    run(s, 0.5)
    loadState(s)
    expect(s.player).toMatchObject({ busy: null, walk: 1 })
  })

  it('buzz while your hands are busy', () => {
    const s = at('room')
    s.player.busy = { kind: 'eating', label: 'Eating', remaining: 3, total: 3, then: 'room', thenX: 50 }
    down('ArrowLeft')
    down('ArrowRight')
    expect(buzzes()).toBe(2)
    expect(s.player.walk).toBe(0)
  })
})

describe('Up and Down, by place', () => {
  it('Up goes through the door you stand at; with nothing at hand it buzzes', () => {
    const s = at('room/door')
    down('ArrowUp')
    expect(s.player.busy).toMatchObject({ kind: 'door', then: 'hallway' })
    const t = at('room')
    t.player.x = 24 // between the desk and the fridge
    down('ArrowUp')
    expect(buzzes()).toBe(1)
  })

  it('at the stairs Up climbs and Down descends, and a flight that is not there buzzes', () => {
    const s = at('hallway/stairs')
    down('ArrowUp')
    expect(s.player.busy).toMatchObject({ kind: 'stairs', then: 'roof' })
    settle(s)
    expect(s.player.view).toBe('roof')
    down('ArrowUp') // the roof is the top
    expect(buzzes()).toBe(1)
    down('ArrowDown')
    settle(s)
    expect(s.player.view).toBe('hallway')
    down('ArrowDown')
    settle(s)
    expect(s.player.view).toBe('lobby')
    down('ArrowDown')
    settle(s)
    expect(s.player.view).toBe('laundry')
    down('ArrowDown') // the basement is the bottom
    expect(buzzes()).toBe(2)
  })

  it('Down away from the stairs buzzes, and at the home laptop it stands you up', () => {
    at('lobby/mail')
    down('ArrowDown')
    expect(buzzes()).toBe(1)
    const s = at('home')
    down('ArrowDown')
    expect(s.player.view).toBe('room')
    expect(buzzes()).toBe(1)
  })

  it('(user, 2026-11-30) leaves Up and Down at the unlocked work laptop to its list: they never stand you up there', () => {
    const s = at('work')
    const seen: string[] = []
    const off = addViewKeys('work', { current: (e) => (seen.push(e.key), true) })
    down('ArrowDown')
    down('ArrowUp')
    down('ArrowDown', true) // held, the list keeps moving
    off()
    expect(seen).toEqual(['ArrowDown', 'ArrowUp', 'ArrowDown'])
    expect(s.player.view).toBe('work')
    // With nothing there to take them, they buzz and still leave you seated.
    down('ArrowUp')
    expect(s.player.view).toBe('work')
    expect(buzzes()).toBe(1)
  })

  it('Up and Down stop a trip under way', () => {
    const s = at('room')
    walkTo('room/door')
    down('ArrowDown')
    expect(s.player.goTo).toBeNull()
    walkTo('room/door')
    down('ArrowUp')
    expect(s.player.goTo).toBeNull()
  })

  // Regression (the stage 3 check, 2026-11-29): the hallway ran 12 paces past the stairwell and the lobby 20 past the
  // front door, so a held arrow "to the stairs at the end" stopped out of their reach and Up and Down buzzed.
  it('a held arrow to the end of the hallway stops at the stairs, and to the end of the lobby at the front door', () => {
    const s = at('hallway/stairs')
    down('ArrowRight')
    run(s, 2)
    up('ArrowRight')
    down('ArrowDown')
    expect(s.player.busy).toMatchObject({ kind: 'stairs', then: 'lobby' })
    settle(s)
    expect(s.player.view).toBe('lobby')
    down('ArrowRight')
    run(s, 4)
    up('ArrowRight')
    down('ArrowUp')
    expect(s.player.busy).toMatchObject({ kind: 'door', then: 'street' })
    expect(buzzes()).toBe(0)
  })

  it('Up at a shop opens it; T talks to the regular who keeps it', () => {
    const s = at('street/bodega')
    const seen: GameEvent[] = []
    const off = onEvents((e) => seen.push(e))
    down('ArrowUp')
    expect(seen).toContainEqual({ type: 'spotUsed', spot: 'street/bodega' })
    expect(s.neighbors.convo).toBeNull()
    down('t')
    expect(s.neighbors.convo?.neighborId).toBe('gus')
    off()
  })
})

describe('a click on a spot', () => {
  it('is a button over every spot of the place, and walks you there to use it', () => {
    for (const place of ['room', 'hallway', 'roof', 'lobby', 'laundry', 'street'] as const) {
      at(`${place}/${spotsIn(place)[0]!.key}` as SpotId)
      const html = renderToStaticMarkup(<WorldView />)
      for (const sp of spotsIn(place)) expect(html, sp.id).toContain(`data-spot="${sp.id}"`)
    }
    const s = at('room/desk')
    walkTo('lobby/couch')
    expect(s.player.goTo).toEqual({ spot: 'lobby/couch', onArrival: 'use' })
    walkTo('roof/stairs', false)
    expect(s.player.goTo).toEqual({ spot: 'roof/stairs', onArrival: 'stand' })
  })
})

// Regressions (the stage 3 check, 2026-11-29): one Esc both shut the vending machine and paused the day, and Tab
// walked the focus into the HUD, where Enter then sent you off.
describe('Esc and Tab where you stand', () => {
  it('Esc shuts a panel open over the world and the day runs on; the next Esc pauses', () => {
    const s = at('laundry/vending')
    const close = vi.fn()
    const off = addEscape({ current: close })
    down('Escape')
    expect(close).toHaveBeenCalledTimes(1)
    expect(s.clock.paused).toBe(false)
    off()
    down('Escape')
    expect(s.clock.paused).toBe(true)
    down('Escape')
    expect(s.clock.paused).toBe(false)
  })

  it('Tab does nothing standing, and stays the laptop’s at a laptop', () => {
    at('hallway/2C')
    const tab = { ...ev('Tab'), preventDefault: vi.fn() } as unknown as KeyboardEvent
    onKeyDown(tab)
    expect(tab.preventDefault).toHaveBeenCalled()
    at('work')
    const atLaptop = { ...ev('Tab'), preventDefault: vi.fn() } as unknown as KeyboardEvent
    onKeyDown(atLaptop)
    expect(getState().player.view).toBe('work')
  })
})
