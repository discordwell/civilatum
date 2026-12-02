// Economy: money (the ledger, rent, going broke) and your body (hunger, food, coffee, delivery).
// See docs/DESIGN.md, "Money and food". Food needs you there: the fridge, a shop's spot, your door for a delivery
// (sim/world.ts); the phone works anywhere you stand.
import { BASE_BEDTIME_MIN, DAY_START_MIN, SIM_MIN_PER_SEC } from '../../types'
import type { DaySummary, GameState, System, Toast } from '../../types'
import type { FoodDef } from '../../../content/types'
import { FOODS, GROCERIES } from '../../../content/food'
import { BROKE_ENDINGS } from '../../../content/endings'
import { busyHere, canUse, canUseAt, clamp, emit, endGame, fmtClock, fmtMoney, standingIn, toast } from '../../util'
import { ROOM_DOOR, YOUR_DOOR, shopFor, spot, whereOf, within } from '../../world'
import { pickEnding } from '../project/endings'

// Balance knobs that no upgrade touches. Upgrade-driven ones (hungerRate) live in state.mods.
export const ECONOMY = {
  startMoney: 300,
  startHunger: 80,
  startFridge: { ramen: 2, cold_pizza: 1 } as Record<string, number>,
  rentPerDay: 75,
  hungerPerDay: 75, // points lost over a tier-0 day (9:00 AM to 6:00 PM) at hungerRate 1
  hangryBelow: 25,
  fullAt: 95, // at or above this you are full: food that only fills you stays in the fridge
  hangryTyping: 0.6, // typing speed while hangry
  caffeineTyping: 1.25, // typing speed while buzzed
  caffeineMaxSec: 180,
  deliveryEtaSec: 25,
  doorSec: 2, // taking a delivery at your door; the walk there and back is the rest of what it costs
  brokeDaysToLose: 3, // broke day-ends in a row that end the run
  maxBuyQty: 20,
}

export const RENT_LABEL = 'Rent and utilities'
export const FOOD_LABEL = 'Food and delivery' // the night summary's one line for the day's food purchases
const DELIVERY_PREFIX = 'Delivery: '
const GROCERIES_PREFIX = 'Groceries: '
const SHOP_PREFIX = 'Shop: '
const TIER0_DAY_SEC = (BASE_BEDTIME_MIN - DAY_START_MIN) / SIM_MIN_PER_SEC

export function foodDef(id: string): FoodDef | undefined {
  return FOODS.find((f) => f.id === id)
}

// ---------- money ----------

// Today's ledger keeps one line per label, so a stream of small charges reads as one total.
function record(s: GameState, label: string, amount: number): void {
  const same = s.economy.ledger.find((l) => l.label === label && Math.sign(l.amount) === Math.sign(amount))
  if (same) same.amount += amount
  else s.economy.ledger.push({ label, amount })
}

// Other units call earn, spend and charge. A NaN or infinite amount would poison money for the rest of the run
// (NaN < 0 is false, so you could never be broke or suspended again), so they do nothing with one.
const isAmount = (x: number): boolean => Number.isFinite(x) && x > 0

export function earn(s: GameState, amount: number, label: string): void {
  if (!isAmount(amount)) return
  s.economy.money += amount
  record(s, label, amount)
  emit(s, { type: 'money', delta: amount, label })
}

/** A purchase the player chose. Refused (returns false) when they cannot afford it. */
export function spend(s: GameState, amount: number, label: string): boolean {
  if (!(amount === 0 || isAmount(amount)) || amount > s.economy.money) return false
  charge(s, amount, label)
  return true
}

/** A bill. Always lands, and can push money below zero. */
export function charge(s: GameState, amount: number, label: string): void {
  if (!isAmount(amount)) return
  s.economy.money -= amount
  record(s, label, -amount)
  emit(s, { type: 'money', delta: -amount, label })
}

// ---------- body ----------

export function isHangry(s: GameState): boolean {
  return s.economy.hunger < ECONOMY.hangryBelow
}

/** Multiplier on typing speed from your body: below 1 when hangry, above 1 on coffee. */
export function typingFactor(s: GameState): number {
  return (isHangry(s) ? ECONOMY.hangryTyping : 1) * (s.economy.caffeineSec > 0 ? ECONOMY.caffeineTyping : 1)
}

/** Body news follows your eyes. */
function sideHere(s: GameState): Toast['side'] {
  const v = s.player.view
  return v === 'work' || v === 'home' ? v : 'room'
}

function drainHunger(s: GameState, dt: number): void {
  const e = s.economy
  const wasHangry = isHangry(s)
  e.hunger = clamp(e.hunger - (ECONOMY.hungerPerDay / TIER0_DAY_SEC) * s.mods.hungerRate * dt, 0, 100)
  if (!wasHangry && isHangry(s)) {
    emit(s, { type: 'hungry' })
    // Mashing, a key types less (hangryTyping); typing the words, the text ahead fogs over (ui/typing clearTo).
    toast(s, 'You are hangry. Typing is slower until you eat.', 'bad', sideHere(s))
  }
}

function wearOffCaffeine(s: GameState, dt: number): void {
  const e = s.economy
  if (e.caffeineSec <= 0) return
  e.caffeineSec = Math.max(0, e.caffeineSec - dt)
  if (e.caffeineSec === 0) toast(s, 'The caffeine wears off. Your fingers are mortal again.', 'info', sideHere(s))
}

function consume(s: GameState, food: FoodDef): void {
  const e = s.economy
  e.hunger = Math.min(100, e.hunger + food.hunger)
  if (food.buzzSec) e.caffeineSec = Math.min(ECONOMY.caffeineMaxSec, e.caffeineSec + food.buzzSec)
  emit(s, { type: 'ate', foodId: food.id })
}

// ---------- food: the fridge and the door ----------

function eat(s: GameState, foodId: string): void {
  const food = foodDef(foodId)
  if (!food || food.delivery) return
  const fridge = s.economy.fridge
  const have = fridge[foodId] ?? 0
  if (have <= 0) {
    toast(s, `No ${food.name} in the fridge.`, 'info', 'room')
    return
  }
  // Full, and the food does nothing but fill you: keep it for later.
  if (s.economy.hunger >= ECONOMY.fullAt && !food.buzzSec) {
    toast(s, `You are full. The ${food.name} can wait.`, 'info', 'room')
    return
  }
  if (have === 1) delete fridge[foodId]
  else fridge[foodId] = have - 1
  eatNow(s, food)
}

/** Eat it where you stand, taking its eating time. */
function eatNow(s: GameState, food: FoodDef): void {
  if (food.eatSec > 0) s.player.busy = busyHere(s, 'eating', `Eating ${food.name}`, food.eatSec)
  consume(s, food)
}

function order(s: GameState, foodId: string): void {
  const food = foodDef(foodId)
  if (!food || !food.delivery) return
  const e = s.economy
  if (e.delivery) {
    toast(s, `One order at a time. Your ${foodDef(e.delivery.foodId)?.name ?? 'food'} is on the way.`, 'info', 'room')
    return
  }
  if (!spend(s, food.price, `${DELIVERY_PREFIX}${food.name}`)) {
    toast(s, `Card declined. ${food.name} costs ${fmtMoney(food.price)}.`, 'bad', 'room')
    return
  }
  e.delivery = { foodId, eta: ECONOMY.deliveryEtaSec }
  toast(s, `${food.name} ordered. Arrives around ${fmtClock(s.clock.minute + ECONOMY.deliveryEtaSec * SIM_MIN_PER_SEC)}.`, 'good', 'room')
}

// A delivery rides in, rings, then waits at your door until you come and take it (Up at your door, from either
// side). Bedtime finds it there if you never do (billDay).
function advanceDelivery(s: GameState, dt: number): void {
  const d = s.economy.delivery
  if (!d) return
  const food = foodDef(d.foodId)
  if (!food) {
    s.economy.delivery = null
    return
  }
  if (d.eta <= 0) return
  d.eta = Math.max(0, d.eta - dt)
  if (d.eta > 0) return
  emit(s, { type: 'deliveryArrived', foodId: food.id })
  toast(s, `Doorbell! Your ${food.name} is at the door.`, 'info', sideHere(s))
}

/**
 * True when the delivery has come and you stand at your door, either side, with your hands free. A trip under way
 * that reaches your door counts: you take the bag on your way through.
 */
export function canTakeDelivery(s: GameState): boolean {
  const d = s.economy.delivery
  const p = s.player
  if (!d || d.eta > 0 || s.clock.phase !== 'day' || s.clock.paused || p.busy) return false
  const w = whereOf(p)
  return p.view === w.place && (within(w, spot(ROOM_DOOR)) || within(w, spot(YOUR_DOOR)))
}

function takeDelivery(s: GameState): void {
  const d = s.economy.delivery
  const food = d && foodDef(d.foodId)
  if (!food || !canTakeDelivery(s)) return
  s.player.busy = busyHere(s, 'delivery', `Taking the ${food.name} at the door`, ECONOMY.doorSec + food.eatSec)
  s.economy.delivery = null
  consume(s, food)
}

/**
 * At a shop (world.ts stock): ready food is paid for and eaten on the spot, taking its eating time; fridge food goes
 * to your fridge.
 */
function shop(s: GameState, foodId: string, qty: number): void {
  const at = shopFor(whereOf(s.player), foodId)
  const food = foodDef(foodId)
  if (!at || !food) return
  const n = at.line.ready ? 1 : Math.min(ECONOMY.maxBuyQty, Math.floor(qty))
  if (!(n >= 1)) return
  const label = at.line.ready ? `${SHOP_PREFIX}${food.name}` : `${GROCERIES_PREFIX}${food.name}`
  if (!spend(s, at.line.price * n, label)) {
    toast(s, `Card declined. ${food.name} costs ${fmtMoney(at.line.price * n)}.`, 'bad', 'room')
    return
  }
  if (!at.line.ready) {
    s.economy.fridge[foodId] = (s.economy.fridge[foodId] ?? 0) + n
    toast(s, `${n} ${food.name} for the fridge.`, 'good', 'room')
    return
  }
  eatNow(s, food)
}

/** True when your hands are free and you are on your feet: the phone works anywhere you stand, a shop at its spot. */
function onYourFeet(s: GameState): boolean {
  const place = standingIn(s)
  return place !== null && canUse(s, place)
}

function buyFood(s: GameState, foodId: string, qty: number): void {
  if (s.clock.phase !== 'summary' && !onYourFeet(s)) return
  const food = GROCERIES.find((f) => f.id === foodId)
  const n = Math.min(ECONOMY.maxBuyQty, Math.floor(qty))
  if (!food || !(n >= 1)) return
  if (!spend(s, food.price * n, `${GROCERIES_PREFIX}${food.name}`)) {
    toast(s, `Card declined. ${n} ${food.name} costs ${fmtMoney(food.price * n)}.`, 'bad', 'room')
    return
  }
  s.economy.fridge[foodId] = (s.economy.fridge[foodId] ?? 0) + n
  toast(s, `${n} ${food.name} in the fridge.`, 'good', 'room')
}

// ---------- day cycle ----------

const FOOD_PREFIXES = [DELIVERY_PREFIX, GROCERIES_PREFIX, SHOP_PREFIX]

function billDay(s: GameState, summary: DaySummary): void {
  charge(s, ECONOMY.rentPerDay, RENT_LABEL)
  summary.money.push({ label: RENT_LABEL, amount: -ECONOMY.rentPerDay, tone: 'neutral' })
  const food = s.economy.ledger.reduce((sum, l) => (FOOD_PREFIXES.some((x) => l.label.startsWith(x)) ? sum - l.amount : sum), 0)
  if (food > 0) summary.money.push({ label: FOOD_LABEL, amount: -food, tone: 'neutral' })
  const d = s.economy.delivery
  const late = d && foodDef(d.foodId)
  if (late) {
    consume(s, late)
    summary.notes.push({ label: `Your ${late.name} showed up after bedtime. You ate it cold.`, tone: 'neutral' })
  }
  s.economy.delivery = null
}

// Runs on 'dayEnd', after every system's day-end income and bills have landed.
function countBrokeNight(s: GameState): void {
  const e = s.economy
  if (e.money >= 0) {
    e.brokeDays = 0
    return
  }
  e.brokeDays += 1
  s.summary?.notes.push({ label: `Overdrawn at bedtime (${e.brokeDays} of ${ECONOMY.brokeDaysToLose})`, amount: e.money, tone: 'bad' })
  if (e.brokeDays >= ECONOMY.brokeDaysToLose) {
    const end = pickEnding(s, BROKE_ENDINGS)
    endGame(s, 'broke', end.title, end.text)
  }
}

export const economySystem: System = {
  id: 'economy',
  init(s) {
    s.economy = { money: ECONOMY.startMoney, ledger: [], hunger: ECONOMY.startHunger, fridge: { ...ECONOMY.startFridge }, delivery: null, brokeDays: 0, caffeineSec: 0 }
  },
  onDayStart(s) {
    s.economy.ledger = []
    s.economy.caffeineSec = 0
  },
  tick(s, dt) {
    drainHunger(s, dt)
    wearOffCaffeine(s, dt)
    advanceDelivery(s, dt)
  },
  handle(s, a) {
    switch (a.type) {
      case 'economy/eat':
        if (canUseAt(s, 'room/fridge')) eat(s, a.foodId)
        return true
      case 'economy/order':
        if (onYourFeet(s)) order(s, a.foodId)
        return true
      case 'economy/buyFood':
        buyFood(s, a.foodId, a.qty)
        return true
      case 'economy/shop':
        if (onYourFeet(s)) shop(s, a.foodId, a.qty ?? 1)
        return true
      case 'economy/takeDelivery':
        takeDelivery(s)
        return true
      default:
        return false
    }
  },
  onEvent(s, ev) {
    if (ev.type === 'dayEnd') countBrokeNight(s)
  },
  onDayEnd: billDay,
}
