import { describe, expect, it } from 'vitest'
import { createGame, dispatch, step } from '../../core'
import { viewTripSec } from '../../world'
import { TICK_SEC } from '../../types'
import type { GameEvent, GameState, SpotId, View } from '../../types'
import { DELIVERY_MENU, FOODS, GROCERIES } from '../../../content/food'
import { BROKE_ENDINGS } from '../../../content/endings'
import { SELF_ACCOUNTS } from '../../../content/plans'
import { ECONOMY, charge, earn, typingFactor } from '.'
import { sleepNow } from '../../testkit'

const DESK_TO_BED = viewTripSec('work', 'home') // the walk across the room, and the sit

function run(s: GameState, seconds: number): void {
  for (let i = 0; i < Math.round(seconds / TICK_SEC); i++) step(s, TICK_SEC)
}
function newDay(seed = 1): GameState {
  const s = createGame(seed)
  dispatch(s, { type: 'clock/startDay' })
  return s
}
function lookAt(s: GameState, view: View): void {
  dispatch(s, { type: 'player/look', view })
  run(s, DESK_TO_BED + 0.1) // the walk
}
/** Walk to a spot without using it, and wait until you stand there. */
function walkTo(s: GameState, spot: SpotId): void {
  dispatch(s, { type: 'player/goTo', spot, use: false })
  for (let i = 0; i < 100 && (s.player.goTo || s.player.busy); i++) step(s, TICK_SEC)
}
function nextMorning(s: GameState): void {
  dispatch(s, { type: 'clock/nextDay' })
  dispatch(s, { type: 'clock/startDay' })
}
const events = (s: GameState, type: GameEvent['type']) => s.outbox.filter((e) => e.type === type)

describe('money', () => {
  it('starts at the starting money and pays rent and utilities at day end', () => {
    const s = newDay()
    expect(s.economy.money).toBe(ECONOMY.startMoney)
    sleepNow(s)
    expect(s.summary?.money.find((l) => /rent/i.test(l.label))?.amount).toBe(-ECONOMY.rentPerDay)
    expect(s.economy.ledger).toContainEqual({ label: 'Rent and utilities', amount: -ECONOMY.rentPerDay })
  })

  it('ends the run after three broke day-ends in a row, and a solvent night resets the count', () => {
    const s = newDay()
    charge(s, 10_000, 'Test: a margin call')
    sleepNow(s)
    expect(s.economy.brokeDays).toBe(1)
    expect(s.summary?.notes.some((n) => /overdrawn/i.test(n.label))).toBe(true)
    nextMorning(s)
    sleepNow(s)
    expect(s.economy.brokeDays).toBe(2)

    nextMorning(s)
    earn(s, 20_000, 'Test: a windfall')
    sleepNow(s)
    expect(s.economy.brokeDays).toBe(0)
    expect(s.clock.phase).toBe('summary')

    nextMorning(s)
    charge(s, 30_000, 'Test: another margin call')
    for (let night = 1; night <= 3; night++) {
      expect(s.clock.phase).toBe('day')
      sleepNow(s)
      if (night < 3) nextMorning(s)
    }
    expect(s.clock.phase).toBe('lost')
    expect(s.ending?.kind).toBe('broke')
    expect(BROKE_ENDINGS.map((e) => e.title)).toContain(s.ending?.title)
  })
})

describe('hunger', () => {
  it('falls about 75 points over a tier-0 day, faster with a higher hungerRate', () => {
    const s = newDay()
    const start = s.economy.hunger
    run(s, 54) // a fifth of the 270 s from 9:00 AM to 6:00 PM
    expect(start - s.economy.hunger).toBeCloseTo(15, 0)

    s.mods.hungerRate = 2
    const mid = s.economy.hunger
    run(s, 27)
    expect(mid - s.economy.hunger).toBeCloseTo(15, 0)
  })

  it('makes you hangry below 25: typing 40% slower, announced once', () => {
    const s = newDay()
    s.economy.hunger = 26
    expect(typingFactor(s)).toBe(1)
    run(s, 5)
    expect(s.economy.hunger).toBeLessThan(25)
    expect(typingFactor(s)).toBeCloseTo(0.6)
    run(s, 5)
    expect(events(s, 'hungry')).toHaveLength(1)
  })
})

describe('the fridge', () => {
  it('eats ramen at the fridge: 5 s away from both laptops, then you are full and fast again', () => {
    const s = newDay()
    s.economy.hunger = 20
    walkTo(s, 'room/fridge')
    const ramen = s.economy.fridge.ramen!
    const hunger = s.economy.hunger
    dispatch(s, { type: 'economy/eat', foodId: 'ramen' })
    expect(s.player.busy).toMatchObject({ kind: 'eating', remaining: 5, then: 'room' })
    expect(s.economy.fridge.ramen ?? 0).toBe(ramen - 1)
    expect(s.economy.hunger).toBe(hunger + 30)
    expect(typingFactor(s)).toBe(1)

    dispatch(s, { type: 'player/look', view: 'work' }) // your hands are full
    run(s, 4.8)
    expect(s.player.busy?.kind).toBe('eating')
    run(s, 0.3)
    expect(s.player.busy).toBeNull()
    expect(s.player.view).toBe('room')
  })

  // Regression (playtest): eating when full used the food up for nothing, with no message.
  it('leaves the food in the fridge when you are already full, and says so', () => {
    const s = newDay()
    walkTo(s, 'room/fridge')
    s.economy.hunger = ECONOMY.fullAt
    const ramen = s.economy.fridge.ramen!
    dispatch(s, { type: 'economy/eat', foodId: 'ramen' })
    expect(s.economy.fridge.ramen).toBe(ramen)
    expect(s.player.busy).toBeNull()
    expect(s.toasts.some((t) => t.side === 'room' && /full/i.test(t.text))).toBe(true)
  })

  it('only works at the fridge and only with food in the fridge', () => {
    const s = newDay()
    dispatch(s, { type: 'economy/eat', foodId: 'ramen' }) // at the work laptop
    expect(s.player.busy).toBeNull()
    lookAt(s, 'room')
    dispatch(s, { type: 'economy/eat', foodId: 'ramen' }) // up from the desk, 24 paces short of the fridge
    expect(s.player.busy).toBeNull()

    walkTo(s, 'room/fridge')
    dispatch(s, { type: 'economy/eat', foodId: 'microwave_lasagna' }) // none in the fridge
    expect(s.player.busy).toBeNull()
  })

  it('lets coffee push your typing above 1 for a while', () => {
    const s = newDay()
    walkTo(s, 'room/fridge')
    dispatch(s, { type: 'economy/buyFood', foodId: 'energy_drink', qty: 1 })
    dispatch(s, { type: 'economy/eat', foodId: 'energy_drink' })
    expect(typingFactor(s)).toBeGreaterThan(1)
    run(s, 61)
    expect(typingFactor(s)).toBe(1)
  })
})

describe('delivery', () => {
  it('charges now, rings after 25 s, then waits at your door until you take it there', () => {
    const s = newDay()
    s.economy.hunger = 30
    lookAt(s, 'room')
    const before = s.economy.money
    dispatch(s, { type: 'economy/order', foodId: 'delivery_burrito' })
    expect(s.economy.money).toBe(before - 19)

    lookAt(s, 'work') // the walk takes DESK_TO_BED + a tick of the 25
    run(s, 24 - DESK_TO_BED - 0.1)
    expect(events(s, 'deliveryArrived')).toHaveLength(0)
    run(s, 1)
    expect(events(s, 'deliveryArrived')).toHaveLength(1)
    run(s, 10)
    expect(s.player.busy).toBeNull() // nobody fetches it for you
    expect(s.economy.hunger).toBeLessThan(40)

    const hungry = s.economy.hunger
    dispatch(s, { type: 'player/goTo', spot: 'room/door' }) // Up at your door takes it
    run(s, 44 / 50 + 0.1)
    expect(s.player.busy).toMatchObject({ kind: 'delivery', total: ECONOMY.doorSec, then: 'room', thenX: 56 })
    expect(s.economy.delivery).toBeNull()
    expect(s.economy.hunger).toBeGreaterThan(hungry + 55)
    run(s, ECONOMY.doorSec)
    expect(s.player.busy).toBeNull()
    expect(s.player.view).toBe('room')
  })

  it('waits at the door while you are busy eating, and is taken on the way through it', () => {
    const s = newDay()
    walkTo(s, 'room/fridge')
    dispatch(s, { type: 'economy/order', foodId: 'oat_latte' })
    run(s, 21)
    dispatch(s, { type: 'economy/eat', foodId: 'ramen' }) // busy until 26 s
    run(s, 4.5)
    expect(events(s, 'deliveryArrived')).toHaveLength(1)
    expect(s.player.busy?.kind).toBe('eating')
    run(s, 1)
    expect(s.player.busy).toBeNull()
    dispatch(s, { type: 'player/look', view: 'hallway' }) // out through your door: you take the bag on the way
    run(s, 20 / 50 + 0.1)
    expect(s.player.busy?.kind).toBe('delivery')
    run(s, ECONOMY.doorSec + 0.7)
    expect(s.player.view).toBe('hallway')
  })

  it('takes one order at a time and only from the delivery menu', () => {
    const s = newDay()
    lookAt(s, 'room')
    const before = s.economy.money
    dispatch(s, { type: 'economy/order', foodId: 'ramen' })
    expect(s.economy.delivery).toBeNull()
    dispatch(s, { type: 'economy/order', foodId: 'delivery_burrito' })
    dispatch(s, { type: 'economy/order', foodId: 'ship_it_sushi' })
    expect(s.economy.delivery?.foodId).toBe('delivery_burrito')
    expect(s.economy.money).toBe(before - 19)
  })

  it('is eaten cold at bedtime if it has not arrived', () => {
    const s = newDay()
    s.economy.hunger = 10
    lookAt(s, 'room')
    dispatch(s, { type: 'economy/order', foodId: 'delivery_burrito' })
    const hunger = s.economy.hunger
    sleepNow(s)
    expect(s.economy.delivery).toBeNull()
    expect(s.economy.hunger).toBe(hunger + 60)
  })
})

describe('groceries', () => {
  it('sell into the fridge from the room or at the night summary, never at a laptop', () => {
    const s = newDay()
    const ramen = s.economy.fridge.ramen ?? 0
    dispatch(s, { type: 'economy/buyFood', foodId: 'ramen', qty: 3 })
    expect(s.economy.fridge.ramen ?? 0).toBe(ramen)

    lookAt(s, 'room')
    const before = s.economy.money
    dispatch(s, { type: 'economy/buyFood', foodId: 'ramen', qty: 3 })
    expect(s.economy.fridge.ramen).toBe(ramen + 3)
    expect(s.economy.money).toBe(before - 3)

    sleepNow(s)
    dispatch(s, { type: 'economy/buyFood', foodId: 'microwave_lasagna', qty: 2 })
    expect(s.economy.fridge.microwave_lasagna).toBe(2)
  })

  it('refuse delivery food, free leftovers, and anything you cannot afford', () => {
    const s = newDay()
    sleepNow(s)
    dispatch(s, { type: 'economy/buyFood', foodId: 'delivery_burrito', qty: 1 })
    dispatch(s, { type: 'economy/buyFood', foodId: 'cold_pizza', qty: 5 })
    expect(s.economy.fridge.delivery_burrito).toBeUndefined()
    expect(s.economy.fridge.cold_pizza ?? 0).toBeLessThanOrEqual(1)

    charge(s, s.economy.money - 5, 'Test: a bad week')
    dispatch(s, { type: 'economy/buyFood', foodId: 'microwave_lasagna', qty: 2 })
    expect(s.economy.fridge.microwave_lasagna).toBeUndefined()
    expect(s.economy.money).toBe(5)
  })
})

describe('content', () => {
  it('gives every food a unique id, hunger and a way to eat it', () => {
    expect(new Set(FOODS.map((f) => f.id)).size).toBe(FOODS.length)
    for (const f of FOODS) {
      expect(f.hunger).toBeGreaterThan(0)
      expect(f.blurb.length).toBeGreaterThan(0)
      if (!f.delivery) expect(f.eatSec).toBeGreaterThan(0)
    }
    expect(FOODS.find((f) => f.id === 'ramen')?.eatSec).toBe(5)
    expect(GROCERIES.length).toBeGreaterThan(2)
    expect(DELIVERY_MENU.length).toBeGreaterThan(1)
    expect(FOODS.some((f) => f.buzzSec)).toBe(true)
  })

  it('starts the fridge with food that exists, and names three identities of your own', () => {
    const s = createGame(1)
    for (const id of Object.keys(s.economy.fridge)) expect(FOODS.some((f) => f.id === id)).toBe(true)
    expect(SELF_ACCOUNTS).toHaveLength(3)
  })
})

// Regression: 'Expensed It' blamed cloud bills for a player who never rented a box.
describe('going broke', () => {
  const cloudStories = BROKE_ENDINGS.filter((e) => e.when === 'cloud').map((e) => e.title)
  function goBroke(seed: number, boxes: number): GameState {
    const s = createGame(seed)
    for (let night = 1; night <= 3; night++) {
      dispatch(s, { type: 'clock/startDay' })
      s.compute.cloudBoxes = boxes
      s.compute.cloudPeakToday = boxes
      charge(s, 30_000, 'Test: margin call')
      sleepNow(s)
      if (s.clock.phase === 'summary') dispatch(s, { type: 'clock/nextDay' })
    }
    expect(s.ending?.kind).toBe('broke')
    return s
  }

  it('blames the cloud only when cloud boxes are on the bill', () => {
    expect(cloudStories).toContain('Expensed It')
    for (let seed = 1; seed <= 20; seed++) expect(cloudStories).not.toContain(goBroke(seed, 0).ending?.title)
    for (let seed = 1; seed <= 5; seed++) expect(cloudStories).toContain(goBroke(seed, 2).ending?.title)
  })
})
