// Scenario tests: play the money-and-food rules through createGame / dispatch / step for whole in-game days.
// They assume nothing about other units' income or work, so they hold once the real systems merge in.
import { describe, expect, it } from 'vitest'
import { createGame, dispatch, drainOutbox, step } from '../../core'
import { TICK_SEC } from '../../types'
import type { Action, GameEvent, GameState, Realism, SpotId, View } from '../../types'
import { endGame } from '../../util'
import { FOODS } from '../../../content/food'
import { charge, earn, ECONOMY, fridgeCount, spend, typingFactor } from '.'
import { MAX_TOASTS, holdOthersStill, sleepNow } from '../../testkit'

type Log = GameEvent[]

/** Getting fired and the breach are other units' rules. Hold them off so these scenarios can play whole days
 * without depending on how those units are tuned once they merge in. */
function holdOffOtherEndings(s: GameState): void {
  if (s.job) s.job.security = Math.max(s.job.security, 50)
  if (s.incident) s.incident.breach = Math.min(s.incident.breach, 50)
}
function tick(s: GameState, log: Log): void {
  step(s, TICK_SEC)
  holdOffOtherEndings(s)
  log.push(...drainOutbox(s))
}

function start(seed = 11, realism: Realism = 'standard'): { s: GameState; log: Log } {
  const s = createGame(seed, realism)
  holdOthersStill(s) // no mail, pings, meetings or hackers: a day at home must not get you fired for neglect
  const log: Log = [...drainOutbox(s)]
  dispatch(s, { type: 'clock/startDay' })
  log.push(...drainOutbox(s))
  return { s, log }
}
function act(s: GameState, log: Log, a: Action): void {
  dispatch(s, a)
  log.push(...drainOutbox(s))
}
function play(s: GameState, log: Log, seconds: number, each?: () => void): void {
  for (let i = 0; i < Math.round(seconds / TICK_SEC) && s.clock.phase === 'day'; i++) {
    tick(s, log)
    each?.()
  }
}
/** Play until the in-game clock reads `minute` (or the day ends). */
function playUntil(s: GameState, log: Log, minute: number, each?: () => void): void {
  while (s.clock.phase === 'day' && s.clock.minute < minute) {
    tick(s, log)
    each?.()
  }
}
function playToBedtime(s: GameState, log: Log, each?: () => void): void {
  playUntil(s, log, Number.POSITIVE_INFINITY, each)
}
/** Walk to `view` and wait until your hands are on it. The room means standing at the fridge, where food is. */
function goTo(s: GameState, log: Log, view: View): void {
  if (view === 'room') act(s, log, { type: 'player/goTo', spot: 'room/fridge', use: false })
  else act(s, log, { type: 'player/look', view })
  for (let i = 0; i < 100 && (s.player.goTo || s.player.busy) && s.clock.phase === 'day'; i++) tick(s, log)
}
/** Walk to the bodega's window, out front, and wait until you stand there. */
function toBodega(s: GameState, log: Log): void {
  act(s, log, { type: 'player/goTo', spot: 'street/bodega', use: false })
  for (let i = 0; i < 400 && (s.player.goTo || s.player.busy) && s.clock.phase === 'day'; i++) tick(s, log)
}
/** Walk to your door and take the delivery waiting there (Up at the door), then wait out the door. */
function takeDelivery(s: GameState, log: Log): void {
  act(s, log, { type: 'player/goTo', spot: 'room/door' })
  for (let i = 0; i < 100 && (s.player.goTo || s.player.busy) && s.clock.phase === 'day'; i++) tick(s, log)
}
function nextMorning(s: GameState, log: Log): void {
  act(s, log, { type: 'clock/nextDay' })
  act(s, log, { type: 'clock/startDay' })
}
const count = (log: Log, type: GameEvent['type']) => log.filter((e) => e.type === type).length
const ledgerSum = (s: GameState) => s.economy.ledger.reduce((sum, l) => sum + l.amount, 0)
const ledgerLine = (s: GameState, label: string) => s.economy.ledger.find((l) => l.label === label)?.amount
const at = (h: number, m = 0) => h * 60 + m

describe('a fed day', () => {
  it('plays a tier-0 day on fridge food and an afternoon trip to the bodega, never hangry', () => {
    const { s, log } = start()
    const startMoney = s.economy.money
    let lowest = s.economy.hunger
    const watch = () => (lowest = Math.min(lowest, s.economy.hunger))

    playUntil(s, log, at(11), watch) // a morning at the work laptop
    goTo(s, log, 'room')
    act(s, log, { type: 'economy/eat', foodId: 'ramen' })
    expect(s.player.busy?.kind).toBe('eating')
    play(s, log, 5.2, watch)
    expect(s.player).toMatchObject({ busy: null, view: 'room' })
    goTo(s, log, 'work')

    playUntil(s, log, at(14), watch)
    toBodega(s, log) // out through the lobby to the window
    act(s, log, { type: 'economy/shop', foodId: 'ramen', qty: 3 }) // room for two: the fridge holds four
    expect(fridgeCount(s)).toBe(ECONOMY.fridgeSize)
    goTo(s, log, 'room')
    act(s, log, { type: 'economy/eat', foodId: 'ramen' })
    play(s, log, 5.2, watch)
    goTo(s, log, 'home')
    playToBedtime(s, log, watch)

    expect(s.clock.phase).toBe('summary')
    expect(lowest).toBeGreaterThanOrEqual(ECONOMY.hangryBelow)
    expect(count(log, 'hungry')).toBe(0)
    expect(count(log, 'ate')).toBe(2)
    expect(s.economy.fridge).toMatchObject({ ramen: 2, cold_pizza: 1 })
    expect(ledgerLine(s, 'Groceries: Desk Ramen')).toBe(-2)
    expect(ledgerLine(s, 'Rent and utilities')).toBe(-ECONOMY.rentPerDay)
    expect(s.summary?.money).toContainEqual({ label: 'Rent and utilities', amount: -ECONOMY.rentPerDay, tone: 'neutral' })
    expect(s.summary?.money).toContainEqual({ label: 'Food and delivery', amount: -2, tone: 'neutral' })
    // Every dollar that moved today is on the ledger, and the report card's money column adds up to it.
    expect(ledgerSum(s)).toBeCloseTo(s.economy.money - startMoney, 9)
    const reportCard = s.summary!.money.reduce((sum, l) => sum + (l.amount ?? 0), 0)
    expect(reportCard).toBeCloseTo(s.economy.money - startMoney, 9)
  })
})

describe('a hangry afternoon', () => {
  it('turns hangry on an empty fridge, orders Hungr then and only then, and takes it at the door inside the window', () => {
    const { s, log } = start()
    s.economy.fridge = {}
    const startMoney = s.economy.money
    playUntil(s, log, at(13))
    goTo(s, log, 'room')
    act(s, log, { type: 'economy/order', foodId: 'delivery_burrito' }) // peckish is not hangry
    expect(s.economy.delivery).toBeNull()
    goTo(s, log, 'work')
    while (count(log, 'hungry') === 0) play(s, log, TICK_SEC)

    goTo(s, log, 'room')
    act(s, log, { type: 'economy/order', foodId: 'delivery_burrito' })
    const ordered = s.clock.minute
    const { window } = s.economy.delivery!
    goTo(s, log, 'work')
    while (s.economy.delivery!.eta > 0) play(s, log, TICK_SEC)
    expect(s.clock.minute).toBeGreaterThanOrEqual(window.from - 0.5)
    expect(s.clock.minute).toBeLessThanOrEqual(window.to + 0.5)
    expect(s.clock.minute - ordered).toBeGreaterThanOrEqual(30 - 0.5)
    expect(s.clock.minute - ordered).toBeLessThanOrEqual(60 + 0.5)
    act(s, log, { type: 'player/goTo', spot: 'room/door' }) // the food waits at your door: go and take it
    while (!s.player.busy || s.player.busy.kind === 'sitting') play(s, log, TICK_SEC)
    expect(s.player.busy).toMatchObject({ kind: 'delivery', then: 'room' })
    play(s, log, ECONOMY.doorSec + 0.1)
    expect(typingFactor(s)).toBe(1)
    playToBedtime(s, log)
    expect(ledgerLine(s, 'Delivery: Delivery Burrito')).toBe(-19)
    expect(s.summary?.money).toContainEqual({ label: 'Food and delivery', amount: -19, tone: 'neutral' })
    expect(ledgerSum(s)).toBeCloseTo(s.economy.money - startMoney, 9)
  })
})

describe('an unfed day', () => {
  it('drains you into hangry once, keeps you hangry overnight, and announces the next crossing again', () => {
    const { s, log } = start()
    expect(s.economy.hunger).toBe(ECONOMY.startHunger)
    let hangryAt = -1
    playToBedtime(s, log, () => {
      if (hangryAt < 0 && typingFactor(s) < 1) hangryAt = s.clock.minute
    })
    expect(count(log, 'hungry')).toBe(1)
    expect(hangryAt).toBeGreaterThan(at(15)) // 80 -> 25 takes 55 of the day's 75 points
    expect(hangryAt).toBeLessThan(at(16))
    expect(s.economy.hunger).toBeCloseTo(ECONOMY.startHunger - ECONOMY.hungerPerDay, 0)

    const bedtimeHunger = s.economy.hunger
    nextMorning(s, log)
    expect(s.economy.hunger).toBe(bedtimeHunger) // no overnight refill
    expect(typingFactor(s)).toBeCloseTo(ECONOMY.hangryTyping)
    expect(count(log, 'hungry')).toBe(1)

    goTo(s, log, 'room')
    act(s, log, { type: 'economy/eat', foodId: 'ramen' })
    expect(typingFactor(s)).toBe(1)
    play(s, log, 60)
    expect(count(log, 'hungry')).toBe(2)
  })
})

describe('the wrong place, the wrong time', () => {
  const tries: Action[] = [
    { type: 'economy/eat', foodId: 'ramen' },
    { type: 'economy/order', foodId: 'delivery_burrito' },
    { type: 'economy/shop', foodId: 'ramen', qty: 2 },
  ]
  const snapshot = (s: GameState) => JSON.stringify([s.economy.money, s.economy.fridge, s.economy.delivery, s.economy.hunger, s.player.busy])
  function expectNothing(s: GameState, log: Log): void {
    const before = snapshot(s)
    for (const a of tries) act(s, log, a)
    expect(snapshot(s)).toBe(before)
  }

  it('ignores food actions at either laptop, on the way somewhere, while busy or paused; the fridge away from it', () => {
    const { s, log } = start()
    s.economy.hunger = 20 // hangry: Hungr would take the order anywhere you stand
    expectNothing(s, log) // at the work laptop
    goTo(s, log, 'home')
    expectNothing(s, log)

    act(s, log, { type: 'player/look', view: 'hallway' })
    expectNothing(s, log) // on the way
    play(s, log, 3)
    expect(s.player.view).toBe('hallway')
    const fridge = JSON.stringify(s.economy.fridge)
    act(s, log, { type: 'economy/eat', foodId: 'ramen' }) // the fridge is back in your room
    expect(JSON.stringify(s.economy.fridge)).toBe(fridge)
    expect(s.player.busy).toBeNull()

    goTo(s, log, 'room')
    act(s, log, { type: 'economy/eat', foodId: 'microwave_lasagna' }) // none in the fridge: no busy
    expect(s.player.busy).toBeNull()
    act(s, log, { type: 'economy/eat', foodId: 'ramen' })
    expectNothing(s, log) // mouth full
    play(s, log, 5.2)

    act(s, log, { type: 'clock/pause', paused: true })
    expectNothing(s, log)
    const minute = s.clock.minute
    play(s, log, 5)
    expect(s.clock.minute).toBe(minute)
    act(s, log, { type: 'clock/pause', paused: false })
    expect(s.economy.fridge.ramen).toBe(1) // only the one ramen above was eaten
  })

  it('sells nothing at the night summary, and nothing before the day starts or after the run', () => {
    const s = createGame(5)
    const log: Log = []
    expectNothing(s, log) // the morning brief

    act(s, log, { type: 'clock/startDay' })
    sleepNow(s)
    expect(s.clock.phase).toBe('summary')
    s.economy.hunger = 10
    expectNothing(s, log)
    expect(s.economy.fridge.ramen).toBe(2)

    endGame(s, 'fired', 'Test', 'Test')
    expectNothing(s, log)
  })

  it('refuses nonsense quantities and unknown food, and cuts a huge order to the fridge\'s room', () => {
    const { s, log } = start()
    s.economy.hunger = 20
    toBodega(s, log)
    const before = snapshot(s)
    for (const qty of [0, -3, 0.5, Number.NaN]) act(s, log, { type: 'economy/shop', foodId: 'ramen', qty })
    act(s, log, { type: 'economy/shop', foodId: 'caviar', qty: 1 })
    act(s, log, { type: 'economy/eat', foodId: 'caviar' })
    act(s, log, { type: 'economy/order', foodId: 'caviar' })
    expect(snapshot(s)).toBe(before)

    act(s, log, { type: 'economy/shop', foodId: 'ramen', qty: 1e9 })
    expect(s.economy.fridge.ramen).toBe(3)
    expect(fridgeCount(s)).toBe(ECONOMY.fridgeSize)
    act(s, log, { type: 'economy/shop', foodId: 'protein_bar', qty: 2.9 })
    expect(s.economy.fridge.protein_bar).toBeUndefined()
  })
})

describe('the door', () => {
  it('waits at your door while you are out in the hallway, and is taken there from the hallway side', () => {
    const { s, log } = start()
    s.economy.hunger = 20
    goTo(s, log, 'room')
    act(s, log, { type: 'economy/order', foodId: 'oat_latte' })
    play(s, log, s.economy.delivery!.eta - 1.5)
    act(s, log, { type: 'player/look', view: 'hallway' }) // through your door just before the doorbell
    play(s, log, 2)
    expect(count(log, 'deliveryArrived')).toBe(1)
    expect(s.player).toMatchObject({ view: 'hallway', busy: null })
    expect(s.economy.delivery?.eta).toBe(0) // at the door: no negative timer
    play(s, log, 3)
    expect(s.economy.delivery).not.toBeNull() // nobody fetches it for you
    act(s, log, { type: 'player/use' }) // Up outside your door
    expect(s.player.busy).toMatchObject({ kind: 'delivery', then: 'hallway' })
    expect(s.economy.caffeineSec).toBeGreaterThan(0) // the latte's buzz
    play(s, log, ECONOMY.doorSec + 0.1)
    expect(s.player).toMatchObject({ busy: null, view: 'hallway' })
    expect(s.economy.delivery).toBeNull()
  })

  it('does not move while paused, and is eaten cold if bedtime beats it', () => {
    const { s, log } = start()
    s.economy.hunger = 20
    goTo(s, log, 'room')
    act(s, log, { type: 'economy/order', foodId: 'ship_it_sushi' })
    play(s, log, 5)
    const eta = s.economy.delivery!.eta
    act(s, log, { type: 'clock/pause', paused: true })
    play(s, log, 60)
    expect(s.economy.delivery!.eta).toBe(eta)
    act(s, log, { type: 'clock/pause', paused: false })

    const hunger = s.economy.hunger
    sleepNow(s)
    expect(s.economy.delivery).toBeNull()
    expect(s.economy.hunger).toBe(Math.min(100, hunger + 85))
    expect(s.summary?.notes.some((n) => /cold/.test(n.label))).toBe(true)
    nextMorning(s, log)
    expect(count(log, 'deliveryArrived')).toBe(0)
    expect(s.player.busy).toBeNull()
  })

  it('declines an order you cannot pay for', () => {
    const { s, log } = start()
    s.economy.hunger = 20
    goTo(s, log, 'room')
    charge(s, s.economy.money - 10, 'Test: a bad week')
    act(s, log, { type: 'economy/order', foodId: 'delivery_burrito' })
    expect(s.economy.delivery).toBeNull()
    expect(s.economy.money).toBe(10)
  })
})

describe('mods at the extremes', () => {
  it('keeps hunger inside 0..100 whatever hungerRate says', () => {
    const { s, log } = start()
    s.mods.hungerRate = 0
    const h = s.economy.hunger
    play(s, log, 60)
    expect(s.economy.hunger).toBe(h)

    s.mods.hungerRate = 500
    play(s, log, 5)
    expect(s.economy.hunger).toBe(0)
    expect(count(log, 'hungry')).toBe(1)

    s.mods.hungerRate = -500 // a generous (or broken) life upgrade
    play(s, log, 5)
    expect(s.economy.hunger).toBe(100)
    expect(typingFactor(s)).toBe(1)
  })

  it('caps the coffee buzz however much you drink', () => {
    const { s, log } = start()
    s.economy.fridge = { energy_drink: ECONOMY.fridgeSize }
    goTo(s, log, 'room')
    for (let i = 0; i < ECONOMY.fridgeSize; i++) {
      act(s, log, { type: 'economy/eat', foodId: 'energy_drink' })
      play(s, log, 1.6)
    }
    expect(s.economy.caffeineSec).toBeLessThanOrEqual(ECONOMY.caffeineMaxSec)
    play(s, log, ECONOMY.caffeineMaxSec + 1)
    expect(s.economy.caffeineSec).toBe(0)
    expect(typingFactor(s)).toBe(1)
  })
})

describe('garbage from other units', () => {
  it('ignores NaN, infinite and negative amounts instead of poisoning money', () => {
    const { s } = start()
    for (const x of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, -5, 0]) {
      earn(s, x, 'Test: garbage')
      charge(s, x, 'Test: garbage')
    }
    expect(spend(s, Number.NaN, 'Test: garbage')).toBe(false)
    expect(spend(s, -5, 'Test: garbage')).toBe(false)
    expect(spend(s, 0, 'Test: free')).toBe(true)
    expect(s.economy.money).toBe(ECONOMY.startMoney)
    expect(s.economy.ledger).toEqual([])
  })
})

describe('going broke over real days', () => {
  it('counts three overdrawn bedtimes, then ends the run on the third summary', () => {
    const { s, log } = start()
    charge(s, 5000, 'Test: a debt no salary covers in three days')
    for (let night = 1; night <= 3; night++) {
      expect(s.clock.phase).toBe('day')
      playToBedtime(s, log)
      expect(s.economy.brokeDays).toBe(night)
      expect(s.summary?.notes.some((n) => n.label.includes(`(${night} of 3)`))).toBe(true)
      if (night < 3) {
        expect(s.clock.phase).toBe('summary')
        nextMorning(s, log)
      }
    }
    expect(s.clock.phase).toBe('lost')
    expect(s.ending).toMatchObject({ kind: 'broke', days: 3 })
    expect(count(log, 'ended')).toBe(1)
  })

  it('forgives the streak the first night you end in the black', () => {
    const { s, log } = start()
    charge(s, s.economy.money + 1000, 'Test: a bad week, deeper than a day of pay')
    playToBedtime(s, log)
    expect(s.economy.brokeDays).toBe(1)
    nextMorning(s, log)
    earn(s, 10_000, 'Test: a windfall')
    playToBedtime(s, log)
    expect(s.economy.brokeDays).toBe(0)
    expect(s.summary?.notes.some((n) => /overdrawn/i.test(n.label))).toBe(false)
  })
})

// ---------- a long, chaotic run ----------

/** Deterministic test-side randomness (the sim's own rng stays untouched by the bot). */
function botRng(seed: number): () => number {
  let t = seed >>> 0
  return () => {
    t = (t + 0x6d2b79f5) >>> 0
    let x = Math.imul(t ^ (t >>> 15), t | 1)
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}

const VIEWS: View[] = ['work', 'home', 'room', 'hallway']
const SPOTS: SpotId[] = ['room/fridge', 'room/fridge', 'room/door', 'room/desk', 'room/bed', 'hallway/4E', 'laundry/vending', 'street/bodega']
const FOOD_IDS = [...FOODS.map((f) => f.id), 'caviar']
const QTYS = [1, 2, 3, 0, -1, 2.5, 1e9, Number.NaN]

function randomAction(r: () => number): Action {
  const one = <T>(xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]!
  switch (Math.floor(r() * 8)) {
    case 0: return { type: 'player/look', view: one(VIEWS) }
    case 1: return { type: 'economy/eat', foodId: one(FOOD_IDS) }
    case 2: return { type: 'economy/order', foodId: one(FOOD_IDS) }
    case 3: return { type: 'player/goTo', spot: 'street/bodega', use: false } // out to the shop that stocks the fridge
    case 4: return { type: 'clock/pause', paused: r() < 0.3 }
    case 5: return { type: 'player/goTo', spot: one(SPOTS), use: r() < 0.5 } // to the fridge, a shop, the door (takes a delivery)
    case 6: return { type: 'economy/shop', foodId: one(FOOD_IDS), qty: one(QTYS) }
    default: return { type: 'player/look', view: 'room' }
  }
}

/** What is wrong with the economy slice right now, in words. Plain checks: this runs every tick. */
function economyProblems(s: GameState): string[] {
  const e = s.economy
  const bad: string[] = []
  const num = (name: string, x: number, lo: number, hi: number) => {
    if (!(x >= lo && x <= hi)) bad.push(`${name} = ${x}, outside ${lo}..${hi}`)
  }
  num('money', e.money, -1e9, 1e9)
  num('hunger', e.hunger, 0, 100)
  num('caffeineSec', e.caffeineSec, 0, ECONOMY.caffeineMaxSec)
  if (e.delivery) num('delivery.eta', e.delivery.eta, 0, ECONOMY.deliverySec.max)
  if (e.delivery && !(e.delivery.window.to - e.delivery.window.from === (ECONOMY.deliverySec.max - ECONOMY.deliverySec.min) * 2)) bad.push('delivery.window')
  num('fridge things', fridgeCount(s), 0, ECONOMY.fridgeSize)
  for (const [id, n] of Object.entries(e.fridge)) {
    if (!FOODS.some((f) => f.id === id && !f.delivery)) bad.push(`fridge holds ${id}`)
    if (!(Number.isInteger(n) && n > 0)) bad.push(`fridge.${id} = ${n}`)
  }
  num('ledger.length', e.ledger.length, 0, FOODS.length * 2 + 12) // one line per label, not one per charge
  for (const l of e.ledger) num(`ledger "${l.label}"`, l.amount, -1e9, 1e9)
  num('brokeDays', e.brokeDays, 0, ECONOMY.brokeDaysToLose)
  if (s.player.busy) num('busy.remaining', s.player.busy.remaining, Number.MIN_VALUE, 60)
  num('toasts.length', s.toasts.length, 0, MAX_TOASTS)
  return bad
}

describe('a long run', () => {
  it.each<[Realism, number, boolean]>([
    ['vibes', 101, true],
    ['standard', 202, true],
    ['staff', 303, false],
  ])('survives a button-mashing player for up to 25 days (%s, seed %i, solvent %s)', (realism, seed, solvent) => {
    const r = botRng(seed)
    const { s } = start(seed, realism)
    const sink: Log = []
    if (!solvent) charge(s, 20_000, 'Test: a debt no salary covers')
    const firstProblem = (where: string) => {
      const bad = economyProblems(s)
      return bad.length ? `day ${s.clock.day} ${where} at minute ${s.clock.minute.toFixed(1)}: ${bad.join('; ')}` : ''
    }
    let problem = ''
    let days = 0
    const seen = { ate: 0, deliveryArrived: 0, hungry: 0 }
    const tally = () => {
      for (const ev of sink) if (ev.type in seen) seen[ev.type as keyof typeof seen]++
      sink.length = 0
    }
    while (days < 25 && !problem && !s.ending) {
      if (s.clock.phase === 'brief') act(s, sink, { type: 'clock/startDay' })
      while (s.clock.phase === 'day' && !problem) {
        if (r() < 0.05) act(s, sink, randomAction(r))
        if (s.clock.paused && r() < 0.2) act(s, sink, { type: 'clock/pause', paused: false })
        tick(s, sink)
        tally()
        problem = firstProblem('day')
      }
      if (problem || s.clock.phase !== 'summary') break
      if (solvent) {
        earn(s, 260, 'Test: stand-in salary')
        act(s, sink, { type: 'clock/pause', paused: false }) // delivers the money event
      }
      problem = firstProblem('summary')
      act(s, sink, { type: 'clock/nextDay' })
      days++
    }
    expect(problem).toBe('')
    expect(seen.ate).toBeGreaterThan(0) // the bot really did eat from the fridge
    if (solvent) {
      expect(seen.deliveryArrived).toBeGreaterThan(0) // and, with money, ordered to the door
      expect(days).toBe(25)
      expect(s.ending).toBeNull()
    } else {
      expect(s.ending?.kind).toBe('broke')
      expect(s.ending?.days).toBe(ECONOMY.brokeDaysToLose)
    }
  })
})

describe('replay', () => {
  it('ends in the same money, food and accounts from the same seed and the same inputs', () => {
    const playTwoDays = () => {
      const r = botRng(77)
      const { s } = start(77)
      const sink: Log = []
      for (let day = 0; day < 2; day++) {
        if (s.clock.phase === 'brief') act(s, sink, { type: 'clock/startDay' })
        while (s.clock.phase === 'day') {
          if (r() < 0.05) act(s, sink, randomAction(r))
          if (s.clock.paused) act(s, sink, { type: 'clock/pause', paused: false })
          tick(s, sink)
        }
        act(s, sink, { type: 'clock/nextDay' })
      }
      return JSON.stringify([s.economy, s.compute, s.player, s.rng])
    }
    expect(playTwoDays()).toBe(playTwoDays())
  })
})
