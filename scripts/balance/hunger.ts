// What hunger costs a player, and whether it sends them out into the building (the hunger unit, 2026-12-06). For each
// profile over N seeds: the finish day and real minutes to ship, seconds hangry a day, food money a day, seconds a day
// off both laptops for food, and the day of the first bodega trip.
//   npx tsx scripts/balance/hunger.ts [seeds] [profiles] [realism] [maxDays]
//   npx tsx scripts/balance/hunger.ts 30 expert,average,delivery-only standard 25
//
// Off both laptops for food: from the moment a food task (the fridge, the phone, the door, a shop, a regular) has you
// on your feet until you sit down again, unless another errand takes over on the way (a knock, an errand, a visit).
import { FINAL_TIER } from '../../src/content/tiers'
import { PROFILES, isProfileName } from '../../src/bot/policies'
import { median, runGame } from '../../src/bot/run'
import { ECONOMY } from '../../src/sim/systems/economy'
import { isSeat } from '../../src/sim/world'
import type { GameEvent, Realism } from '../../src/sim/types'

const seeds = Number(process.argv[2] ?? 30)
const names = (process.argv[3] ?? 'expert,average,delivery-only').split(',').filter(isProfileName)
const realism = (process.argv[4] ?? 'standard') as Realism
const maxDays = Number(process.argv[5] ?? 25)

/** The bot's food tasks (policies.ts labels). */
const FOOD_TASKS = new Set(['eat', 'order', 'bodega', 'shop', 'delivery', 'stock', 'regular'])
/** The ledger's food lines (sim/systems/economy). */
const FOOD_MONEY = /^(Delivery|Groceries|Shop): /

interface Day {
  hangry: number
  money: number
  off: number
}

interface Game {
  won: boolean
  endDay: number
  minutes: number | null
  days: Day[]
  bodegaDay: number | null
}

function play(name: (typeof names)[number], seed: number): Game {
  const days = new Map<number, Day>()
  const dayOf = (d: number): Day => {
    let x = days.get(d)
    if (!x) days.set(d, (x = { hangry: 0, money: 0, off: 0 }))
    return x
  }
  let bodegaDay: number | null = null
  let spanFood = false
  const r = runGame({
    seed,
    profile: PROFILES[name],
    realism,
    maxDays,
    instrument: (p) => {
      const update = p.update.bind(p)
      p.update = (dt: number) => {
        update(dt)
        const s = p.s
        const d = dayOf(s.clock.day)
        if (s.economy.hunger < ECONOMY.hangryBelow) d.hangry += dt
        const off = !isSeat(s.player.view)
        const label = p.doing
        const busy = s.player.busy?.kind
        const food = (label !== null && FOOD_TASKS.has(label)) || busy === 'eating' || busy === 'delivery'
        if (!off) spanFood = false
        else if (food) spanFood = true
        else if (label !== null && !label.startsWith('look ')) spanFood = false
        if (off && spanFood) d.off += dt
      }
      const observe = p.observe.bind(p)
      p.observe = (events: readonly GameEvent[]) => {
        for (const ev of events) {
          if (ev.type !== 'money' || ev.delta >= 0 || !FOOD_MONEY.test(ev.label)) continue
          dayOf(p.s.clock.day).money -= ev.delta
          if (p.s.player.view === 'street' && bodegaDay === null) bodegaDay = p.s.clock.day
        }
        observe(events)
      }
    },
  })
  const ship = r.milestones.tiers.find((t) => t.tier === FINAL_TIER)
  return {
    won: r.outcome === 'won',
    endDay: r.endDay,
    minutes: ship ? ship.sec / 60 : null,
    days: r.days.map((rec) => dayOf(rec.day)),
    bodegaDay,
  }
}

const f1 = (x: number): string => (Number.isFinite(x) ? (Math.round(x * 10) / 10).toFixed(1) : '-')
const perDay = (games: Game[], k: keyof Day): number => {
  const all = games.flatMap((g) => g.days)
  return all.reduce((t, d) => t + d[k], 0) / Math.max(1, all.length)
}
const byDay = (games: Game[], k: keyof Day, n = 8): string =>
  Array.from({ length: n }, (_, i) => {
    const xs = games.flatMap((g) => (g.days[i] ? [g.days[i]![k]] : []))
    return xs.length ? f1(xs.reduce((t, x) => t + x, 0) / xs.length) : '-'
  }).join(' ')

console.log(`${seeds} seeds, ${realism}, ${maxDays} days at most`)
for (const name of names) {
  const games = Array.from({ length: seeds }, (_, i) => play(name, i + 1))
  const won = games.filter((g) => g.won)
  const ends = won.map((g) => g.endDay)
  const mins = won.flatMap((g) => (g.minutes === null ? [] : [g.minutes]))
  const bodega = games.flatMap((g) => (g.bodegaDay === null ? [] : [g.bodegaDay]))
  console.log(
    `${name.padEnd(14)} won ${won.length}/${seeds}` +
      `  finish day ${ends.length ? `${median(ends)} (${Math.min(...ends)}-${Math.max(...ends)})` : '-'}` +
      `  ${mins.length ? f1(median(mins)) : '-'} min` +
      `  | hangry ${f1(perDay(games, 'hangry'))} s/day  food $${f1(perDay(games, 'money'))}/day  off laptops for food ${f1(perDay(games, 'off'))} s/day` +
      `  | first bodega trip ${bodega.length ? `day ${median(bodega)} (${bodega.length}/${seeds} games)` : 'never'}`,
  )
  console.log(`  d1..8  hangry s: ${byDay(games, 'hangry')}   food $: ${byDay(games, 'money')}   off for food s: ${byDay(games, 'off')}`)
}
