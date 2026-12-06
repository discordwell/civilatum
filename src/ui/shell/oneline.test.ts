// Out of your apartment the room's toasts are one line each (DayScreen.css), so a longer line loses its end. The food
// rules (user, 2026-12-06) send you out into the building, and every line they raise there has to fit that one line.
// Regression (check, 2026-12-06): out in the building the hangry toast lost its instruction, the Hungr order its
// window, and five food lines their ends. Measured in the browser at the toast's 12.5 px, these lines run 6.5 to 6.9 px
// a character, so 66 characters is about 455 px at most, inside the 496 px a toast holds.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ASKS } from '../../content/asks'
import { DELIVERY_MENU } from '../../content/food'
import { REGULARS } from '../../content/neighbors'
import { createGame, dispatch, step } from '../../sim/core'
import { ECONOMY, HANGRY_LINE, HUNGR_NOT_YET, isHangry } from '../../sim/systems/economy'
import { NEIGHBOR_TUNING, yourDoorFrom } from '../../sim/systems/neighbors'
import { holdOthersStill } from '../../sim/testkit'
import { TICK_SEC } from '../../sim/types'
import type { Action, GameState, SpotId } from '../../sim/types'
import { spot } from '../../sim/world'

const ONE_LINE = 66

function day(): GameState {
  const s = createGame(1)
  holdOthersStill(s)
  dispatch(s, { type: 'clock/startDay' })
  return s
}
function until(s: GameState, done: (s: GameState) => boolean, maxSec = 200): void {
  for (let i = 0; i < maxSec / TICK_SEC && !done(s); i++) step(s, TICK_SEC)
}
function walk(s: GameState, to: SpotId): void {
  dispatch(s, { type: 'player/goTo', spot: to, use: false })
  until(s, (st) => st.player.goTo === null && st.player.busy === null)
}
/** Every toast raised from here on, as text. */
function raised(s: GameState, act: () => void): string[] {
  const seen = new Set(s.toasts.map((t) => t.id))
  act()
  return s.toasts.filter((t) => !seen.has(t.id)).map((t) => t.text)
}

/** The food lines a player meets out in the building: Hungr, the bodega, errands and the regulars. */
function foodLines(): string[] {
  const lines: string[] = []

  // Turning hangry in the lobby, then Hungr from there: refused, ordered (at the widest window, two-digit hours on
  // both ends), one at a time, declined, and the doorbell.
  const s = day()
  walk(s, 'lobby/mail')
  s.economy.hunger = ECONOMY.hangryBelow + 0.2
  lines.push(...raised(s, () => until(s, isHangry)))
  const fed = day()
  walk(fed, 'lobby/mail')
  lines.push(...raised(fed, () => dispatch(fed, { type: 'economy/order', foodId: DELIVERY_MENU[0]!.id })))
  for (const food of DELIVERY_MENU) {
    const o = day()
    walk(o, 'lobby/mail')
    o.economy.hunger = 10
    o.clock.minute = 11 * 60 + 56
    lines.push(...raised(o, () => dispatch(o, { type: 'economy/order', foodId: food.id })))
    for (const next of DELIVERY_MENU) lines.push(...raised(o, () => dispatch(o, { type: 'economy/order', foodId: next.id })))
    lines.push(...raised(o, () => until(o, (st) => st.economy.delivery?.eta === 0)))
    const broke = day()
    walk(broke, 'lobby/mail')
    broke.economy.hunger = 10
    broke.economy.money = 0
    lines.push(...raised(broke, () => dispatch(broke, { type: 'economy/order', foodId: food.id })))
  }

  // The bodega: every line it sells into the fridge, cut to fit, refused when full, filling it, and declined.
  for (const line of spot('street/bodega').stock) {
    const b = day()
    walk(b, 'street/bodega')
    b.economy.money = 500
    b.economy.fridge = { ramen: 3 }
    lines.push(...raised(b, () => dispatch(b, { type: 'economy/shop', foodId: line.foodId, qty: 3 })))
    lines.push(...raised(b, () => dispatch(b, { type: 'economy/shop', foodId: line.foodId, qty: 1 })))
    b.economy.fridge = {}
    lines.push(...raised(b, () => dispatch(b, { type: 'economy/shop', foodId: line.foodId, qty: ECONOMY.fridgeSize })))
    b.economy.fridge = {}
    b.economy.money = 0
    lines.push(...raised(b, () => dispatch(b, { type: 'economy/shop', foodId: line.foodId, qty: 1 })))
  }

  // Every errand that ends in food, done where it sends you.
  for (const a of ASKS.filter((x) => x.fed)) {
    const e = day()
    e.neighbors.knock = { neighborId: a.who, why: { kind: 'ask', askId: a.id }, timeLeft: NEIGHBOR_TUNING.knockSec, timeTotal: NEIGHBOR_TUNING.knockSec, open: false }
    dispatch(e, { type: 'player/goTo', spot: yourDoorFrom(e) }) // and open it
    until(e, (st) => st.player.goTo === null && st.player.busy === null)
    dispatch(e, { type: 'neighbors/answer', option: 0 } as Action)
    const thanks = raised(e, () => {
      dispatch(e, { type: 'player/goTo', spot: e.neighbors.errand!.spot })
      until(e, (st) => st.neighbors.errand === null)
    })
    expect(thanks.some((t) => t.includes(a.thanks)), a.id).toBe(true)
    lines.push(...thanks)
  }

  // Each regular's share, walking up to them.
  for (const r of REGULARS) {
    const g = day()
    g.neighbors.list.find((n) => n.id === r.id)!.friendship = NEIGHBOR_TUNING.sharesAt
    g.economy.hunger = 30
    const shared = raised(g, () => walk(g, r.at))
    expect(shared.some((t) => t.includes(r.shares.line)), r.id).toBe(true)
    lines.push(...shared)
  }
  return lines
}

describe('the food lines out in the building fit the one-line toast', () => {
  it('holds the calibration: out of the apartment a room toast is one line, 520 px wide, in 12.5 px type', () => {
    const css = readFileSync(new URL('./DayScreen.css', import.meta.url), 'utf8')
    expect(css).toMatch(/\.day-toasts-room \{[^}]*\bwidth: 520px;/)
    expect(css).toMatch(/\.day-toasts-room > \.k-toast \{[^}]*\bfont-size: 12\.5px;/)
    expect(css).toMatch(/\.day-toasts-room \.k-toast-text \{[^}]*\bwhite-space: nowrap;/)
  })

  it(`each is ${ONE_LINE} characters or fewer, the hangry toast, the Hungr order's window and every food line among them`, () => {
    const lines = [...new Set(foodLines())]
    expect(lines).toContain(HANGRY_LINE)
    expect(lines).toContain(HUNGR_NOT_YET)
    expect(lines.filter((t) => / at your door \d/.test(t))).toHaveLength(DELIVERY_MENU.length)
    expect(lines.filter((t) => t.includes('the fridge is full'))).not.toHaveLength(0)
    const long = lines.filter((t) => t.length > ONE_LINE).map((t) => `${t.length}: ${t}`)
    expect(long).toEqual([])
  })
})
