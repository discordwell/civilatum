import { describe, expect, it } from 'vitest'
import { createGame, dispatch, step } from '../../core'
import { viewTripSec } from '../../world'
import { TICK_SEC } from '../../types'
import type { Action, GameEvent, GameState, SpotId, View } from '../../types'
import { DELIVERY_MENU, FOODS, GROCERIES } from '../../../content/food'
import { BROKE_ENDINGS } from '../../../content/endings'
import { SELF_ACCOUNTS } from '../../../content/plans'
import { ECONOMY, HANGRY_LINE, HUNGR_NOT_YET, charge, earn, fridgeCount, typingFactor } from '.'
import { playUntil, sleepNow } from '../../testkit'
import { BASE_MODS } from '../upgrades'
import { atLockScreen, workLocked } from '../work'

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
  for (let i = 0; i < 400 && (s.player.goTo || s.player.busy); i++) step(s, TICK_SEC)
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

  it('makes you hangry below 25: typing 40% slower, announced once with the way to Hungr', () => {
    const s = newDay()
    s.economy.hunger = 26
    expect(typingFactor(s)).toBe(1)
    run(s, 5)
    expect(s.economy.hunger).toBeLessThan(25)
    expect(typingFactor(s)).toBeCloseTo(0.6)
    run(s, 5)
    expect(events(s, 'hungry')).toHaveLength(1)
    // At the work laptop, where in type mode every letter types: the toast names a click, true wherever you are.
    expect(s.toasts.filter((x) => x.text === HANGRY_LINE)).toMatchObject([{ side: 'work', tone: 'bad' }])
    expect(HANGRY_LINE).toMatch(/Click Hungr up top\.$/) // the word on the HUD's button while you are hangry
  })

  it('says so at once at the work laptop\'s lock screen, in the room\'s slot, not behind the lock', () => {
    // Regression (check, 2026-12-06): turning hangry at the lock screen put the toast on the work laptop, where the
    // lock hides it until the code is in.
    const s = newDay()
    s.mods.dropInRate = 0
    lookAt(s, 'home')
    playUntil(s, workLocked, undefined, BASE_MODS.awayGraceSec + 5)
    dispatch(s, { type: 'player/look', view: 'work' })
    playUntil(s, atLockScreen, undefined, DESK_TO_BED + 1)
    s.economy.hunger = ECONOMY.hangryBelow + 0.1
    playUntil(s, (st) => events(st, 'hungry').length > 0, undefined, 10)
    expect(atLockScreen(s)).toBe(true)
    expect(s.toasts.filter((x) => x.text === HANGRY_LINE)).toMatchObject([{ side: 'room' }])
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
    s.economy.fridge.energy_drink = 1
    walkTo(s, 'room/fridge')
    dispatch(s, { type: 'economy/eat', foodId: 'energy_drink' })
    expect(typingFactor(s)).toBeGreaterThan(1)
    run(s, 61)
    expect(typingFactor(s)).toBe(1)
  })
})

/** Hangry, standing in the room: where Hungr takes an order. */
function hangryInRoom(seed = 1): GameState {
  const s = newDay(seed)
  s.economy.hunger = 20
  lookAt(s, 'room')
  return s
}

describe('Hungr, the delivery app (user, 2026-12-02: "When you get that hungry")', () => {
  it('refuses an order before you are hangry, with a toast and no charge', () => {
    const s = newDay()
    s.economy.hunger = ECONOMY.hangryBelow + 5
    lookAt(s, 'room')
    const money = s.economy.money
    dispatch(s, { type: 'economy/order', foodId: 'delivery_burrito' })
    expect(s.economy.delivery).toBeNull()
    expect(s.economy.money).toBe(money)
    expect(s.toasts.some((x) => x.text === HUNGR_NOT_YET)).toBe(true)
  })

  it('takes one order while you are hangry: charged now, at your door 15 to 30 s later, the window in the toast', () => {
    const s = hangryInRoom()
    const before = s.economy.money
    const minute = s.clock.minute
    dispatch(s, { type: 'economy/order', foodId: 'delivery_burrito' })
    expect(s.economy.money).toBe(before - 19)
    const d = s.economy.delivery!
    expect(d.eta).toBeGreaterThanOrEqual(ECONOMY.deliverySec.min)
    expect(d.eta).toBeLessThanOrEqual(ECONOMY.deliverySec.max)
    expect(d.window).toEqual({ from: minute + 30, to: minute + 60 }) // 30 to 60 in-game minutes
    const toast = s.toasts.find((x) => x.text.startsWith('Hungr:'))!
    expect(toast.text).toMatch(/, at your door \d+:\d\d [AP]M to \d+:\d\d [AP]M\.$/)

    dispatch(s, { type: 'economy/order', foodId: 'ship_it_sushi' }) // one at a time
    expect(s.economy.delivery?.foodId).toBe('delivery_burrito')
    expect(s.economy.money).toBe(before - 19)

    const eta = d.eta
    run(s, eta - 0.2)
    expect(events(s, 'deliveryArrived')).toHaveLength(0)
    run(s, 0.3)
    expect(events(s, 'deliveryArrived')).toHaveLength(1)
  })

  it('draws the arrival with the state\'s dice: the same seed, the same moment; other seeds spread over the window', () => {
    const etaOf = (seed: number) => {
      const s = hangryInRoom(seed)
      dispatch(s, { type: 'economy/order', foodId: 'delivery_burrito' })
      return s.economy.delivery!.eta
    }
    expect(etaOf(7)).toBe(etaOf(7))
    const etas = Array.from({ length: 20 }, (_, i) => etaOf(i + 1))
    for (const x of etas) {
      expect(x).toBeGreaterThanOrEqual(ECONOMY.deliverySec.min)
      expect(x).toBeLessThanOrEqual(ECONOMY.deliverySec.max)
    }
    expect(Math.max(...etas) - Math.min(...etas)).toBeGreaterThan(5)
  })

  it('costs more than the same food at the bodega: the burrito, $19 against $11', () => {
    const burrito = FOODS.find((f) => f.id === 'delivery_burrito')!
    expect(burrito.price).toBe(19)
    const s = newDay()
    walkTo(s, 'street/bodega')
    dispatch(s, { type: 'economy/shop', foodId: 'delivery_burrito' })
    expect(s.economy.ledger).toContainEqual({ label: 'Shop: Delivery Burrito', amount: -11 })
  })

  it('waits at your door until you take it there; nobody fetches it for you', () => {
    const s = hangryInRoom()
    dispatch(s, { type: 'economy/order', foodId: 'delivery_burrito' })
    lookAt(s, 'work')
    run(s, s.economy.delivery!.eta + 10)
    expect(events(s, 'deliveryArrived')).toHaveLength(1)
    expect(s.player.busy).toBeNull()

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
    s.economy.hunger = 10
    walkTo(s, 'room/fridge')
    dispatch(s, { type: 'economy/order', foodId: 'oat_latte' })
    const eta = s.economy.delivery!.eta
    run(s, eta - 4)
    dispatch(s, { type: 'economy/eat', foodId: 'ramen' }) // busy for 5 s, past the doorbell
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

  it('orders only from the delivery menu', () => {
    const s = hangryInRoom()
    const before = s.economy.money
    dispatch(s, { type: 'economy/order', foodId: 'ramen' })
    expect(s.economy.delivery).toBeNull()
    expect(s.economy.money).toBe(before)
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

describe('groceries: only at the bodega (user, 2026-12-06)', () => {
  const GROCERY_TRIES = (foodId: string): Action[] => [
    { type: 'economy/eat', foodId },
    { type: 'economy/order', foodId },
    { type: 'economy/shop', foodId, qty: 2 },
    { type: 'economy/buyFood', foodId, qty: 2 } as unknown as Action, // the old night-summary and phone purchase: gone
  ]

  it('stock the fridge nowhere else: not the room, the phone, the hallway, the vending machine or the night summary', () => {
    const s = newDay()
    s.economy.fridge = {}
    s.economy.hunger = 10 // hangry, so the phone is open for business: it still sells no groceries
    const tryAll = () => {
      for (const f of GROCERIES) for (const a of GROCERY_TRIES(f.id)) dispatch(s, a)
    }
    lookAt(s, 'room')
    tryAll()
    walkTo(s, 'room/fridge')
    tryAll()
    walkTo(s, 'hallway/4E')
    tryAll()
    walkTo(s, 'laundry/vending')
    tryAll()
    expect(s.economy.fridge).toEqual({})
    sleepNow(s)
    tryAll()
    expect(s.economy.fridge).toEqual({})
    expect(s.economy.ledger.some((l) => l.label.startsWith('Groceries'))).toBe(false)
  })

  it('stock the fridge at the bodega\'s window', () => {
    const s = newDay()
    s.economy.fridge = {}
    walkTo(s, 'street/bodega')
    const before = s.economy.money
    dispatch(s, { type: 'economy/shop', foodId: 'microwave_lasagna' })
    expect(s.economy.fridge).toEqual({ microwave_lasagna: 1 })
    expect(s.economy.money).toBe(before - 6)
  })
})

describe('a small fridge: it holds 4 things (user, 2026-12-06)', () => {
  it('counts every item, and starts with 2 ramen and a cold pizza', () => {
    const s = newDay()
    expect(ECONOMY.fridgeSize).toBe(4)
    expect(s.economy.fridge).toEqual({ ramen: 2, cold_pizza: 1 })
    expect(fridgeCount(s)).toBe(3)
  })

  it('cuts a purchase to what fits, charges for that, and the toast says the fridge is full', () => {
    const s = newDay()
    walkTo(s, 'street/bodega')
    const before = s.economy.money
    dispatch(s, { type: 'economy/shop', foodId: 'ramen', qty: 3 })
    expect(s.economy.fridge).toEqual({ ramen: 3, cold_pizza: 1 })
    expect(s.economy.money).toBe(before - 1)
    expect(s.toasts.at(-1)?.text).toMatch(/Only 1 fit: the fridge is full/)
  })

  it('refuses a purchase with no room at all, charging nothing, and says why', () => {
    const s = newDay()
    walkTo(s, 'street/bodega')
    dispatch(s, { type: 'economy/shop', foodId: 'ramen' })
    expect(s.toasts.at(-1)?.text).toMatch(/The fridge is full\.$/)
    const money = s.economy.money
    dispatch(s, { type: 'economy/shop', foodId: 'microwave_lasagna' })
    expect(s.economy.fridge.microwave_lasagna).toBeUndefined()
    expect(s.economy.money).toBe(money)
    expect(s.toasts.at(-1)?.text).toBe('The fridge is full. No room for the Microwave Lasagna.')
    // Ready food is eaten at the window, not kept: a full fridge does not stop a burrito.
    s.economy.hunger = 30
    dispatch(s, { type: 'economy/shop', foodId: 'delivery_burrito' })
    expect(s.economy.hunger).toBe(90)
  })

  it('refuses anything you cannot afford', () => {
    const s = newDay()
    s.economy.fridge = {}
    walkTo(s, 'street/bodega')
    charge(s, s.economy.money - 5, 'Test: a bad week')
    dispatch(s, { type: 'economy/shop', foodId: 'microwave_lasagna' })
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
