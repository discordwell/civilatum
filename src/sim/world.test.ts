// (user, 2026-11-28) "You're like an actual avatar and you walk around your apartment. Ultimately when you go to buy
// Claude accounts from other people, you walk outside your apartment and you can walk to... I don't know. There's a
// little world for you to explore, not a big world."
// The walkable world, played through createGame / dispatch / step: the map's times, walking, Up at a spot, goTo and
// the look shorthands, and every action that needs you there. Every number comes from sim/world.ts.
import { describe, expect, it } from 'vitest'
import { createGame, dispatch, drainOutbox, step } from './core'
import { TICK_SEC, WORK_END_MIN } from './types'
import type { Action, GameState, Place, SpotId, View } from './types'
import { canUse } from './util'
import { BASE_MODS } from './systems/upgrades'
import { NEIGHBOR_TUNING, neighborDef } from './systems/neighbors'
import { WORK, atLockScreen, workLocked } from './systems/work'
import { FOODS } from '../content/food'
import { NEIGHBORS, REGULARS } from '../content/neighbors'
import { BODEGA_DISCOUNT, DOOR_SEC, PLACES, SIT_SEC, SPOTS, STAIRS_SEC, WALK_SPEED, neighborSpot, route, spot, tripSec } from './world'

/** Day 1 under way at the work laptop, the work held still unless `work` (no mail, no hackers, never Away). */
function day(seed = 1, work = false): GameState {
  const s = createGame(seed)
  s.mods.probeRate = 0
  if (!work) {
    s.mods.workLoad = 0
    s.mods.autoPresence = true
    s.work.meetings = []
  }
  dispatch(s, { type: 'clock/startDay' })
  return s
}

/** Ticks until `done` holds; returns the seconds it took. Fails past `max`. */
function until(s: GameState, done: (s: GameState) => boolean, max = 30): number {
  const t0 = s.clock.elapsedSec
  for (let i = 0; i < max / TICK_SEC && !done(s); i++) step(s, TICK_SEC)
  expect(done(s), `not done after ${max} s`).toBe(true)
  return s.clock.elapsedSec - t0
}
const settled = (s: GameState): boolean => s.player.goTo === null && s.player.busy === null

/** A wait lands on the first tick boundary at or after the map's time. */
function tookAbout(sec: number, expected: number): void {
  expect(sec).toBeGreaterThanOrEqual(expected - 1e-6)
  expect(sec).toBeLessThanOrEqual(expected + TICK_SEC + 1e-6)
}

const at = (s: GameState): string => `${s.player.view}@${Math.round(s.player.x * 100) / 100}`
const act = (s: GameState, a: Action): void => dispatch(s, a)
function standAt(s: GameState, place: Place, x: number): void {
  s.player.view = place
  s.player.x = x
}

describe('the map', () => {
  it('puts every spot inside its place and the hallway doors 20 paces apart, yours at 100, the stairs at 228', () => {
    for (const sp of SPOTS) {
      expect(sp.x, sp.id).toBeGreaterThanOrEqual(0)
      expect(sp.x, sp.id).toBeLessThanOrEqual(PLACES[sp.place].width)
    }
    const hall = SPOTS.filter((sp) => sp.place === 'hallway').map((sp) => `${sp.key}@${sp.x}`)
    expect(hall).toEqual(['1A@20', '2C@40', '3B@60', '4D@80', '4E@100', '5C@120', '5E@140', '6B@160', '7B@180', '8C@200', 'stairs@228'])
  })

  // Regression (the stage 3 check, 2026-11-29): the hallway ran on 12 paces past the stairwell, the lobby 20 past its
  // front door, and a held arrow stopped out of their reach.
  it('ends the hallway at the stairwell and the lobby at its front door, within their reach', () => {
    for (const id of ['hallway/stairs', 'lobby/front'] as SpotId[]) {
      const sp = spot(id)
      expect(PLACES[sp.place].width - sp.x, id).toBeLessThanOrEqual(sp.reach)
    }
  })

  it('derives a door for each of the nine neighbours and a spot for each regular from the content', () => {
    for (const n of NEIGHBORS) expect(neighborSpot(n.id)?.id).toBe(`hallway/${n.unit}`)
    expect(REGULARS.map((r) => [r.id, neighborSpot(r.id)?.id])).toEqual([
      ['mina', 'roof/chess'],
      ['pax', 'lobby/couch'],
      ['gus', 'street/bodega'],
    ])
  })

  it('times a trip from the desk as world.md says: a door 2 to 3.5 s, the roof 6.4, the lobby couch 6.7, vending 7.2, the bodega 10', () => {
    const desk = { place: 'room' as const, x: 12 }
    for (const n of NEIGHBORS) {
      const sec = tripSec(desk, `hallway/${n.unit}` as SpotId)
      expect(sec, n.unit).toBeGreaterThanOrEqual(1.8)
      expect(sec, n.unit).toBeLessThanOrEqual(3.5)
    }
    expect(tripSec(desk, 'roof/chess')).toBeCloseTo(6.44, 6)
    expect(tripSec(desk, 'lobby/couch')).toBeCloseTo(6.74, 6)
    expect(tripSec(desk, 'laundry/vending')).toBeCloseTo(7.24, 6)
    expect(tripSec(desk, 'street/bodega')).toBeCloseTo(10.04, 6)
  })
})

// (user, 2026-11-28) "I did want it to be a little bit less convenient to switch laptops. Maybe you have to walk
// between your computers or something." The work laptop is on the desk, the home laptop on the bed across the room.
describe('walking', () => {
  it('takes desk to bed in 76 paces of walking plus the sit, holding the arrow', () => {
    const s = day()
    act(s, { type: 'player/walk', dir: 1 })
    expect(s.player.view).toBe('room') // up from the laptop at once
    expect(canUse(s, 'work')).toBe(false)
    const sec = until(s, (st) => canUse(st, 'home'))
    tookAbout(sec, 76 / WALK_SPEED + SIT_SEC)
    expect(s.player.x).toBe(88)
  })

  it('takes the same time by player/look, and stands up at once', () => {
    const s = day()
    act(s, { type: 'player/look', view: 'home' })
    expect(s.player.view).toBe('room')
    tookAbout(until(s, (st) => canUse(st, 'home')), 76 / WALK_SPEED + SIT_SEC)
  })

  it('stops anywhere and turns: let go mid-room and you stand still; walk back left and you sit at the desk', () => {
    const s = day()
    act(s, { type: 'player/walk', dir: 1 })
    for (let i = 0; i < 5; i++) step(s, TICK_SEC)
    expect(s.player.x).toBeCloseTo(12 + 5 * TICK_SEC * WALK_SPEED, 6)
    act(s, { type: 'player/walk', dir: 0 })
    const x = s.player.x
    for (let i = 0; i < 10; i++) step(s, TICK_SEC)
    expect(s.player).toMatchObject({ view: 'room', x, busy: null })
    expect(canUse(s, 'room')).toBe(true) // standing still, hands free
    act(s, { type: 'player/walk', dir: -1 })
    tookAbout(until(s, (st) => canUse(st, 'work')), (x - 12) / WALK_SPEED + SIT_SEC)
  })

  it('keeps you inside a place: walking into an end stops you there', () => {
    const s = day()
    standAt(s, 'hallway', 230)
    act(s, { type: 'player/walk', dir: 1 })
    until(s, (st) => st.player.x === PLACES.hallway.width, 2)
    for (let i = 0; i < 5; i++) step(s, TICK_SEC)
    expect(s.player.x).toBe(PLACES.hallway.width)
  })

  it('refuses an arrow while you sit down, so the seat never swallows it: once seated, the next press stands you up', () => {
    const s = day()
    act(s, { type: 'player/walk', dir: 1 })
    for (let i = 0; i < 6; i++) step(s, TICK_SEC)
    act(s, { type: 'player/walk', dir: -1 })
    until(s, (st) => st.player.busy?.kind === 'sitting', 2)
    act(s, { type: 'player/walk', dir: 1 }) // changed your mind mid-sit
    expect(s.player.walk).toBe(0)
    until(s, settled)
    for (let i = 0; i < 5; i++) step(s, TICK_SEC)
    expect(canUse(s, 'work')).toBe(true)
    expect(s.player.walk).toBe(0) // nothing held over
    act(s, { type: 'player/walk', dir: 1 })
    step(s, TICK_SEC)
    expect(s.player.view).toBe('room')
    expect(s.player.x).toBeCloseTo(12 + TICK_SEC * WALK_SPEED, 6)
  })

  it('ignores an arrow into the laptop you sit at', () => {
    const s = day()
    act(s, { type: 'player/walk', dir: -1 })
    expect(s.player.view).toBe('work')
    for (let i = 0; i < 5; i++) step(s, TICK_SEC)
    expect(canUse(s, 'work')).toBe(true)
  })
})

describe('Up at a spot', () => {
  it('uses the nearest spot in reach, and nothing out of reach', () => {
    const s = day()
    standAt(s, 'hallway', 89) // 9 from 4D, 11 from your door: neither in reach
    act(s, { type: 'player/use' })
    expect(s.player.busy).toBeNull()
    expect(s.neighbors.convo).toBeNull()
    standAt(s, 'hallway', 95) // 5 from your door, 15 from 4D
    act(s, { type: 'player/use' })
    expect(s.player.busy).toMatchObject({ kind: 'door', then: 'room', thenX: 56, total: DOOR_SEC })
    until(s, settled)
    expect(at(s)).toBe('room@56')

    standAt(s, 'room', 33) // the fridge, 3 away: Up opens it (the UI's to draw)
    drainOutbox(s)
    act(s, { type: 'player/use' })
    expect(drainOutbox(s)).toContainEqual({ type: 'spotUsed', spot: 'room/fridge' })
  })

  it('climbs and descends the stairwell one flight at a time: roof, hallway, lobby, laundry', () => {
    const s = day()
    standAt(s, 'hallway', 228)
    act(s, { type: 'player/use', way: -1 })
    expect(s.player.busy).toMatchObject({ kind: 'stairs', then: 'lobby', total: STAIRS_SEC })
    until(s, settled)
    act(s, { type: 'player/use', way: -1 })
    until(s, settled)
    expect(at(s)).toBe('laundry@20')
    act(s, { type: 'player/use', way: -1 }) // the basement is the bottom
    expect(s.player.busy).toBeNull()
    for (const want of ['lobby@20', 'hallway@228', 'roof@20']) {
      act(s, { type: 'player/use' })
      until(s, settled)
      expect(at(s)).toBe(want)
    }
    act(s, { type: 'player/use' }) // the roof is the top
    expect(s.player.busy).toBeNull()
  })
})

describe('going somewhere', () => {
  function trip(to: SpotId): { s: GameState; sec: number; places: View[] } {
    const s = day()
    const places: View[] = [s.player.view]
    act(s, { type: 'player/goTo', spot: to })
    const sec = until(s, (st) => {
      if (places.at(-1) !== st.player.view) places.push(st.player.view)
      return settled(st)
    })
    return { s, sec, places }
  }

  it('walks from the desk to the bodega through your door, the stairs, the lobby and the front door, in the map time', () => {
    const legs = route({ place: 'room', x: 12 }, 'street/bodega')!
    expect(legs.map((l) => l.spot.id)).toEqual(['room/door', 'hallway/stairs', 'lobby/front', 'street/bodega'])
    const { s, sec, places } = trip('street/bodega')
    expect(places).toEqual(['work', 'room', 'hallway', 'lobby', 'street'])
    tookAbout(sec, tripSec({ place: 'room', x: 12 }, 'street/bodega'))
    expect(at(s)).toBe('street@140')
    expect(drainOutbox(s)).toContainEqual({ type: 'spotUsed', spot: 'street/bodega' }) // and uses it: the shop's window
  })

  it('times the roof and the laundry room to the map too', () => {
    for (const to of ['roof/chess', 'laundry/vending'] as SpotId[]) {
      const { s, sec } = trip(to)
      tookAbout(sec, tripSec({ place: 'room', x: 12 }, to))
      expect(at(s)).toBe(`${spot(to).place}@${spot(to).x}`)
    }
  })

  it('is cancelled by an arrow, not by letting go of one', () => {
    const s = day()
    act(s, { type: 'player/goTo', spot: 'street/bodega' })
    for (let i = 0; i < 3; i++) step(s, TICK_SEC)
    act(s, { type: 'player/walk', dir: 0 })
    expect(s.player.goTo).not.toBeNull()
    act(s, { type: 'player/walk', dir: -1 })
    expect(s.player.goTo).toBeNull()
    act(s, { type: 'player/walk', dir: 0 })
    const x = s.player.x
    for (let i = 0; i < 10; i++) step(s, TICK_SEC)
    expect(at(s)).toBe(`room@${Math.round(x * 100) / 100}`)
  })

  it('keeps nothing of the laptop in your hands on the way: no laptop action lands until you sit', () => {
    const s = day()
    act(s, { type: 'player/look', view: 'home' })
    step(s, TICK_SEC)
    for (const v of ['work', 'home', 'room'] as View[]) expect(canUse(s, v)).toBe(false)
    act(s, { type: 'agents/spawn' })
    expect(s.agents.list.length).toBe(1)
  })
})

describe('player/look, the shorthand', () => {
  it('goes to a seat, stands you up in the room, goes just outside your door, and walks you back in', () => {
    const s = day()
    act(s, { type: 'player/look', view: 'room' })
    expect(at(s)).toBe('room@12') // up from the desk, no time
    expect(canUse(s, 'room')).toBe(true)
    act(s, { type: 'player/look', view: 'hallway' })
    tookAbout(until(s, settled), 44 / WALK_SPEED + DOOR_SEC)
    expect(at(s)).toBe('hallway@100')
    act(s, { type: 'player/look', view: 'room' })
    tookAbout(until(s, settled), DOOR_SEC)
    expect(at(s)).toBe('room@56')
    act(s, { type: 'player/look', view: 'work' })
    tookAbout(until(s, settled), 44 / WALK_SPEED + SIT_SEC)
    expect(canUse(s, 'work')).toBe(true)
    act(s, { type: 'player/look', view: 'work' }) // already there
    expect(s.player.goTo).toBeNull()
  })

  it("walks you to a place's entry from inside it too: hallway from the stairs is just outside your door", () => {
    const s = day()
    standAt(s, 'hallway', 228)
    act(s, { type: 'player/look', view: 'hallway' })
    tookAbout(until(s, settled), 128 / WALK_SPEED)
    expect(at(s)).toBe('hallway@100')
  })

  it('redirects a trip under way', () => {
    const s = day()
    act(s, { type: 'player/look', view: 'home' })
    for (let i = 0; i < 4; i++) step(s, TICK_SEC)
    act(s, { type: 'player/look', view: 'work' })
    until(s, settled)
    expect(canUse(s, 'work')).toBe(true)
  })
})

describe('what needs you there', () => {
  it('knocks only at that door: from anywhere else the knock does nothing and walks you nowhere', () => {
    const s = day()
    act(s, { type: 'player/look', view: 'hallway' })
    until(s, settled)
    act(s, { type: 'neighbors/knock', neighborId: 'marjorie' })
    expect(s.neighbors.convo).toBeNull()
    expect(at(s)).toBe('hallway@100')
    act(s, { type: 'player/goTo', spot: 'hallway/1A' })
    until(s, settled)
    expect(s.neighbors.convo?.neighborId).toBe('marjorie')
  })

  it('ends a visit when you walk out of its reach', () => {
    const s = day()
    act(s, { type: 'player/goTo', spot: 'hallway/2C' })
    until(s, settled)
    expect(s.neighbors.convo?.neighborId).toBe('walter')
    act(s, { type: 'player/walk', dir: 1 })
    step(s, TICK_SEC) // 5 paces: still in reach
    expect(s.neighbors.convo).not.toBeNull()
    step(s, TICK_SEC)
    expect(s.neighbors.convo).toBeNull()
    expect(s.neighbors.list.find((n) => n.id === 'walter')!.cooldownDays).toBe(NEIGHBOR_TUNING.shutDays)
  })

  it('eats only at the fridge', () => {
    const s = day()
    const ramen = () => s.economy.fridge.ramen ?? 0
    const had = ramen()
    act(s, { type: 'economy/eat', foodId: 'ramen' })
    act(s, { type: 'player/look', view: 'room' })
    act(s, { type: 'economy/eat', foodId: 'ramen' })
    expect(ramen()).toBe(had)
    act(s, { type: 'player/goTo', spot: 'room/fridge' })
    until(s, settled)
    act(s, { type: 'economy/eat', foodId: 'ramen' })
    expect(ramen()).toBe(had - 1)
    expect(s.player.busy).toMatchObject({ kind: 'eating', then: 'room', thenX: 36 })
  })

  it('orders on the phone anywhere you stand, once hangry', () => {
    const s = day()
    s.economy.hunger = 10
    act(s, { type: 'player/goTo', spot: 'lobby/couch', use: false })
    until(s, settled)
    act(s, { type: 'economy/order', foodId: 'oat_latte' })
    expect(s.economy.delivery?.foodId).toBe('oat_latte')
  })

  it('sleeps only at the bed: from the desk, sleep walks you there and the day ends when you arrive', () => {
    const s = day()
    s.clock.minute = WORK_END_MIN
    act(s, { type: 'player/look', view: 'room' }) // Down from the work laptop: standing at the desk
    act(s, { type: 'clock/sleep' })
    expect(s.clock.phase).toBe('day') // not yet: on the way
    expect(s.toasts.map((t) => t.text)).toEqual([])
    tookAbout(until(s, (st) => st.clock.phase === 'summary', 3), (88 - 12) / WALK_SPEED)
    // From the home laptop, on the bed, it is at once.
    const t = day()
    t.clock.minute = WORK_END_MIN
    act(t, { type: 'player/look', view: 'home' })
    until(t, settled)
    act(t, { type: 'clock/sleep' })
    expect(t.clock.phase).toBe('summary')
  })

  it('walks you to bed from the street too; any move on the way calls it off, and work hours and busy hands refuse it', () => {
    const s = day()
    act(s, { type: 'player/look', view: 'room' })
    act(s, { type: 'clock/sleep' }) // 9 AM: on the clock, nowhere to go
    expect(s.player.goTo).toBeNull()
    s.clock.minute = WORK_END_MIN
    act(s, { type: 'clock/sleep' })
    for (let i = 0; i < 3; i++) step(s, TICK_SEC)
    act(s, { type: 'player/walk', dir: -1 }) // changed your mind
    act(s, { type: 'player/walk', dir: 0 })
    for (let i = 0; i < 40; i++) step(s, TICK_SEC)
    expect(s.clock.phase).toBe('day')

    act(s, { type: 'player/goTo', spot: 'room/fridge' })
    until(s, settled)
    act(s, { type: 'economy/eat', foodId: 'ramen' })
    act(s, { type: 'clock/sleep' }) // eating: finish up first
    expect(s.player.goTo).toBeNull()
    expect(s.player.busy?.kind).toBe('eating')
    until(s, settled, 10)

    act(s, { type: 'player/goTo', spot: 'street/entrance', use: false })
    until(s, settled)
    act(s, { type: 'clock/sleep' })
    tookAbout(until(s, (st) => st.clock.phase === 'summary'), tripSec({ place: 'street', x: 50 }, 'room/bed', false))
  })

  it('takes a delivery at your door: it waits there until you come', () => {
    const s = day()
    s.economy.hunger = 10
    act(s, { type: 'player/look', view: 'room' })
    act(s, { type: 'economy/order', foodId: 'delivery_burrito' })
    act(s, { type: 'player/look', view: 'work' })
    until(s, (st) => st.economy.delivery?.eta === 0, 40)
    for (let i = 0; i < 30; i++) step(s, TICK_SEC)
    expect(s.economy.delivery).not.toBeNull() // nobody fetched it for you
    expect(canUse(s, 'work')).toBe(true)
    const hunger = s.economy.hunger
    act(s, { type: 'player/goTo', spot: 'room/door' })
    until(s, (st) => st.player.busy?.kind === 'delivery', 3)
    expect(s.economy.delivery).toBeNull()
    expect(s.economy.hunger).toBeGreaterThan(hunger)
    until(s, settled)
    expect(at(s)).toBe('room@56') // still in your room
  })
})

describe('the regulars', () => {
  it('play every neighbour rule: Mina on the roof, from a knock to an account', () => {
    const s = day()
    act(s, { type: 'player/goTo', spot: 'roof/chess' })
    until(s, settled)
    const c = s.neighbors.convo!
    expect(c.neighborId).toBe('mina')
    const def = neighborDef('mina')
    while (s.neighbors.convo?.stage === 'greeting' || s.neighbors.convo?.stage === 'pitching') {
      const best = s.neighbors.convo.pitchIds.map((id) => def.pitches.find((p) => p.id === id)!).sort((a, b) => b.friendship - a.friendship)[0]!
      act(s, { type: 'neighbors/pitch', pitchId: best.id })
    }
    expect(s.neighbors.convo?.stage).toBe('favor')
    act(s, { type: 'neighbors/favor' })
    expect(s.player.busy).toMatchObject({ kind: 'favor', then: 'roof', thenX: 80 })
    until(s, (st) => st.neighbors.convo?.stage === 'agreed', def.favor.seconds + 1)
    const acct = s.compute.accounts.find((a) => a.owner === 'mina')
    expect(acct).toBeDefined()
    expect(s.neighbors.list.find((n) => n.id === 'mina')).toMatchObject({ status: 'recruited', accountId: acct!.id })
  })
})

describe('Gus and his bodega', () => {
  const gus = (s: GameState) => s.neighbors.list.find((n) => n.id === 'gus')!

  it('leaves Up at the window to the shop, his window open or shut: a dinner run never starts a visit or shuts it', () => {
    const s = day()
    s.clock.minute = WORK_END_MIN
    act(s, { type: 'player/goTo', spot: 'street/bodega' })
    until(s, settled)
    expect(drainOutbox(s)).toContainEqual({ type: 'spotUsed', spot: 'street/bodega' })
    expect(s.neighbors.convo).toBeNull()
    const money = s.economy.money
    act(s, { type: 'economy/shop', foodId: 'oat_latte' })
    expect(s.economy.money).toBeLessThan(money)
    until(s, settled)
    act(s, { type: 'player/walk', dir: -1 }) // off with your latte
    until(s, (st) => st.player.x <= 120, 2)
    expect(gus(s)).toMatchObject({ status: 'stranger', cooldownDays: 0 })

    // Talking to him is a knock at the window. Walk off on that and his window shuts for the day...
    act(s, { type: 'player/goTo', spot: 'street/bodega', use: false })
    until(s, settled)
    act(s, { type: 'neighbors/knock', neighborId: 'gus' })
    expect(s.neighbors.convo?.neighborId).toBe('gus')
    act(s, { type: 'neighbors/leave' })
    expect(gus(s).cooldownDays).toBe(NEIGHBOR_TUNING.shutDays)
    // ...and Up there still opens the shop.
    drainOutbox(s)
    act(s, { type: 'player/use' })
    expect(drainOutbox(s)).toContainEqual({ type: 'spotUsed', spot: 'street/bodega' })
  })
})

describe('the shops', () => {
  const price = (id: string) => FOODS.find((f) => f.id === id)!.price

  it('sell the bodega burrito and latte 40% under delivery, eaten at the window; the fridge foods into the fridge', () => {
    const s = day()
    s.clock.minute = WORK_END_MIN
    standAt(s, 'street', 140)
    const money = s.economy.money
    act(s, { type: 'economy/shop', foodId: 'delivery_burrito' })
    expect(money - s.economy.money).toBe(Math.round(price('delivery_burrito') * (1 - BODEGA_DISCOUNT)))
    expect(money - s.economy.money).toBe(11)
    s.economy.fridge = {}
    act(s, { type: 'economy/shop', foodId: 'ramen', qty: 3 })
    expect(s.economy.fridge.ramen).toBe(3)
    expect(money - s.economy.money).toBe(11 + 3 * price('ramen'))
  })

  it('sell at the vending machine the energy drink and the protein bar, eaten on the spot', () => {
    const s = day()
    standAt(s, 'laundry', 60)
    const money = s.economy.money
    act(s, { type: 'economy/shop', foodId: 'energy_drink' })
    expect(money - s.economy.money).toBe(price('energy_drink'))
    expect(s.player.busy).toMatchObject({ kind: 'eating', then: 'laundry', thenX: 60 })
    expect(s.economy.caffeineSec).toBeGreaterThan(0)
    act(s, { type: 'economy/shop', foodId: 'ramen' }) // not stocked here
    expect(money - s.economy.money).toBe(price('energy_drink'))
  })

  it('sell nothing away from the shop', () => {
    const s = day()
    standAt(s, 'street', 120) // 20 short of the window
    const money = s.economy.money
    act(s, { type: 'economy/shop', foodId: 'delivery_burrito' })
    expect(s.economy.money).toBe(money)
  })
})

// (user, 2026-11-28) "it locks and you have to sit down and unlock it ... until you get a code." The lock's rules
// stand, with real distances: a bodega run there and back is about 20 s, under the 25 s Away grace.
describe('the lock against a trip to the bodega', () => {
  const GRACE = BASE_MODS.awayGraceSec

  it('catches you when you linger at the window: back at the desk, the lock screen and a code', () => {
    const s = day(3, true)
    s.mods.emailTimeMult = 100
    s.mods.pingTimeMult = 100
    act(s, { type: 'player/goTo', spot: 'street/bodega' })
    until(s, settled)
    const there = s.work.awaySec
    tookAbout(there, tripSec({ place: 'room', x: 12 }, 'street/bodega'))
    expect(workLocked(s)).toBe(false)
    until(s, (st) => st.work.awaySec >= GRACE - there + 1, 10) // a few seconds at the window: past the grace by the time you are back
    act(s, { type: 'player/look', view: 'work' })
    until(s, (st) => st.player.view === 'work' && !st.player.busy)
    expect(workLocked(s)).toBe(true)
    expect(atLockScreen(s)).toBe(true)
    until(s, (st) => st.work.signin!.codeIn === 0, WORK.presence.codeSec + 1)
    for (const d of s.work.signin!.code) act(s, { type: 'work/codeDigit', digit: Number(d) })
    expect(canUse(s, 'work')).toBe(true)
  })

  it('lets a quick run back in without a code, and the mouse jiggler any run', () => {
    for (const jiggler of [false, true]) {
      const s = day(3, true)
      s.mods.autoPresence = jiggler
      act(s, { type: 'player/goTo', spot: 'street/bodega' })
      until(s, settled)
      if (jiggler) for (let i = 0; i < 100; i++) step(s, TICK_SEC) // ten seconds at the window
      act(s, { type: 'player/look', view: 'work' })
      const back = until(s, (st) => st.player.view === 'work' && !st.player.busy)
      tookAbout(back, tripSec({ place: 'street', x: 140 }, 'room/desk'))
      expect(workLocked(s)).toBe(false)
      expect(canUse(s, 'work')).toBe(true)
    }
  })
})

describe('determinism', () => {
  it('replays a day of trips identically from the same seed and actions', () => {
    const play = () => {
      const s = createGame(42)
      dispatch(s, { type: 'clock/startDay' })
      const plan: [number, Action][] = [
        [5, { type: 'player/goTo', spot: 'street/bodega' }],
        [30, { type: 'player/walk', dir: -1 }],
        [33, { type: 'player/walk', dir: 0 }],
        [40, { type: 'player/look', view: 'home' }],
        [70, { type: 'player/goTo', spot: 'roof/chess' }],
        [90, { type: 'player/look', view: 'work' }],
      ]
      for (let t = 0; t < 120; t++) {
        for (const [at, a] of plan) if (at === t) dispatch(s, a)
        for (let i = 0; i < 10; i++) step(s, TICK_SEC)
      }
      return JSON.stringify(s)
    }
    expect(play()).toBe(play())
  })
})
