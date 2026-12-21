// The way back from the floor (user, 2026-12-19): "If you really run dead streams and burn yourself into poverty you
// just lose audience each time and you do have to play deadwatch to build up a critical audience again. but you can do
// that". A floored, broke channel (fixture 'floored') played on Deadwatch day by day until its fans reach the critical
// audience (money criticalFans()): by a person's hands across the range a person could have, on the climbers' stream
// (bot.ts CLIMBERS, systems/deadwatch/hand.ts: about 5 to 29 kills a minute), and by Deadwatch's scripted players,
// aimbots that read the state (deadwatch/bot.ts), as the upper bound: on the keys player's stream, and the skilled one
// on the climbers' too.
import { describe, expect, it } from 'vitest'
import { CLIMBERS, PROFILES, makeBot, playDay } from './bot'
import type { BotProfile } from './bot'
import { fixtureState } from './fixtures'
import { AUDIENCE } from './systems/audience'
import { criticalFans } from './systems/money'

const SEEDS = [1, 2, 3, 4]
const CRIT = criticalFans()

type Kind = 'skilled' | 'casual' | 'novice' | 'idle' | 'silent' | 'autopilot' | 'absent' | keyof typeof CLIMBERS
type Hand = 'practised' | 'sharp' | 'pro' | 'aimbot'

/**
 * The keys player's stream with Deadwatch on air all day and this aim (skilled, casual, novice: the aimbots); silent
 * plays with the casual aimbot and says nothing (an upper bound: even so it wins nothing back); autopilot holds the
 * aim frozen; absent leaves Deadwatch up and does nothing at all.
 * The hands: bot.ts CLIMBERS, and the practised ones on the climbers' stream; aimbot is the skilled aimbot on the
 * climbers' stream, so that the range from careless to it differs in the aim alone.
 */
function climber(kind: Kind | Hand): BotProfile {
  if (kind === 'practised' || kind === 'sharp' || kind === 'pro') {
    return { ...CLIMBERS.ordinary, name: kind, deadwatch: kind }
  }
  if (kind === 'aimbot') return { ...CLIMBERS.ordinary, name: kind, deadwatch: 'skilled' }
  const base: BotProfile = { ...PROFILES.keys, content: 'deadwatch', code: undefined, shop: undefined, mail: undefined }
  if (kind === 'silent') return { ...base, deadwatch: 'casual', talk: 0, react: 0, answers: 0, shouts: 0, grin: false }
  if (kind === 'autopilot') return { ...base, deadwatch: 'frozen' }
  if (kind === 'absent') return { ...PROFILES.absent, content: 'deadwatch' }
  if (kind in CLIMBERS) return CLIMBERS[kind as keyof typeof CLIMBERS]
  return { ...base, deadwatch: kind as 'skilled' | 'casual' | 'novice' | 'idle' }
}

type Climb = { closes: number[]; ended: string[]; reached: number | null }
const climbs = new Map<string, Climb>()

/** Each day's closing fans from the floor, for `days` days or until the critical audience (each climb played once). */
function climb(kind: Kind | Hand, seed: number, days: number): Climb {
  const key = `${kind}:${seed}:${days}`
  const known = climbs.get(key)
  if (known) return known
  const got = climbFrom(kind, seed, days)
  climbs.set(key, got)
  return got
}

function climbFrom(kind: Kind | Hand, seed: number, days: number): Climb {
  const s = fixtureState('floored', seed)
  const bot = makeBot(climber(kind), seed * 31 + 7)
  const closes: number[] = []
  const ended: string[] = []
  for (let d = 1; d <= days; d++) {
    const log = playDay(s, bot)
    closes.push(s.audience.today.closeFans)
    ended.push(log.endedBy ?? 'none')
    if (s.audience.fans >= CRIT) return { closes, ended, reached: d }
  }
  return { closes, ended, reached: null }
}

describe('the way back from the floor', () => {
  it('the critical audience is under a new channel and well over the floor', () => {
    expect(CRIT).toBeGreaterThan(AUDIENCE.fanFloor * 10)
    expect(CRIT).toBeLessThan(AUDIENCE.startFans)
  })

  // The scripted aimbots, an upper bound: they read every gang member's place from the state (deadwatch/bot.ts; casual
  // 41 kills a minute at 81% hits, novice 20, skilled 52). The direction on every seed, the days on the mean of the
  // pool (build-rules-w3i, seeds 1-4: casual 3 days on each, novice 4 or 5, skilled 3 with more fans each night;
  // build-comeback-w3j, seeds 1-4: casual, novice and skilled 3).
  it('takes the aimbots (an upper bound) 2 to 4 days casual, at most 8 novice, no longer skilled', () => {
    const days = { casual: [] as number[], novice: [] as number[], skilled: [] as number[] }
    for (const seed of SEEDS) {
      const casual = climb('casual', seed, 8)
      const novice = climb('novice', seed, 12)
      const skilled = climb('skilled', seed, 8)
      const why = `seed ${seed}: casual ${casual.closes}, novice ${novice.closes}, skilled ${skilled.closes}`
      for (const c of [casual, novice, skilled]) {
        // Every day of the climb lives to midnight and closes with more fans than the last, and it gets there.
        expect(c.ended.every((e) => e === 'time'), why).toBe(true)
        c.closes.forEach((f, i) => expect(f, why).toBeGreaterThan(i === 0 ? AUDIENCE.fanFloor : c.closes[i - 1]!))
        expect(c.reached, why).not.toBeNull()
      }
      expect(skilled.reached!, why).toBeLessThanOrEqual(casual.reached!)
      expect(novice.reached!, why).toBeGreaterThanOrEqual(casual.reached!)
      // Faster: more fans at each close of the climb.
      skilled.closes.slice(0, -1).forEach((f, i) => expect(f, why).toBeGreaterThan(casual.closes[i]!))
      days.casual.push(casual.reached!)
      days.novice.push(novice.reached!)
      days.skilled.push(skilled.reached!)
    }
    const mean = (xs: number[]): number => xs.reduce((a, x) => a + x, 0) / xs.length
    // Even a skilled hand takes more than one stream: the floor is not a day's detour.
    expect(mean(days.skilled), `${days.skilled}`).toBeGreaterThanOrEqual(2)
    expect(mean(days.casual), `${days.casual}`).toBeGreaterThanOrEqual(2)
    expect(mean(days.casual), `${days.casual}`).toBeLessThanOrEqual(4)
    expect(mean(days.novice), `${days.novice}`).toBeLessThanOrEqual(8)
  })

  // A person's hands (play3-climb, in Chrome, seed 2111's floored bench, two days each: careless +22 / +102, ordinary
  // +504 / +1,028, good +1,126 / +1,032; the sim's hands on the rules they were measured on, 8 seeds: +50 / +71, +651 /
  // +855, +959 / +1,342). (user, 2026-12-19) "you do have to play deadwatch to build up a critical audience again. but
  // you can do that": a few stream days for an ordinary player, not two weeks. build-comeback-w3j, seeds 1-8: ordinary
  // 5 days on each, good 4 or 5, careless 6 to 8.
  it('takes a person with an ordinary aim 4 to 6 stream days, a good one 3 to 5, a careless one at most 10, climbing each day', () => {
    const days = { careless: [] as number[], ordinary: [] as number[], good: [] as number[] }
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const careless = climb('careless', seed, 12)
      const ordinary = climb('ordinary', seed, 8)
      const good = climb('good', seed, 8)
      const why = `seed ${seed}: careless ${careless.closes}, ordinary ${ordinary.closes}, good ${good.closes}`
      for (const c of [careless, ordinary, good]) {
        expect(c.ended.every((e) => e === 'time'), why).toBe(true)
        c.closes.forEach((f, i) => expect(f, why).toBeGreaterThan(i === 0 ? AUDIENCE.fanFloor : c.closes[i - 1]!))
        expect(c.reached, why).not.toBeNull()
      }
      expect(good.reached!, why).toBeLessThanOrEqual(ordinary.reached!)
      expect(ordinary.reached!, why).toBeLessThanOrEqual(careless.reached!)
      days.careless.push(careless.reached!)
      days.ordinary.push(ordinary.reached!)
      days.good.push(good.reached!)
    }
    const mean = (xs: number[]): number => xs.reduce((a, x) => a + x, 0) / xs.length
    expect(mean(days.ordinary), `${days.ordinary}`).toBeGreaterThanOrEqual(4)
    expect(mean(days.ordinary), `${days.ordinary}`).toBeLessThanOrEqual(6)
    expect(mean(days.good), `${days.good}`).toBeGreaterThanOrEqual(3)
    expect(mean(days.good), `${days.good}`).toBeLessThanOrEqual(5)
    expect(mean(days.careless), `${days.careless}`).toBeLessThanOrEqual(10)
  })

  // Across the range a person could have, on one stream, the climbers' (build-aim-w3k, seeds 1-8: careless 4.9 kills a
  // minute, 7.5 days; ordinary 7.6, 5; good 9.2, 4.5; practised 14.5, 4; sharp 24.9, 3; pro 28.8, 3;
  // fix-aim-w3k-r1: the skilled aimbot, 52.1, 3).
  // (user, 2026-12-19) "you do have to play deadwatch to build up a critical audience again": not even the best aim, nor an aimbot, is
  // back in one stream; and anyone who plays, talks and reacts is back within 10, a better aim never slower.
  it('takes every aim from careless to pro, and the aimbot, 2 to 10 stream days, never longer for a better one', () => {
    const order = ['careless', 'ordinary', 'good', 'practised', 'sharp', 'pro', 'aimbot'] as const
    const days = Object.fromEntries(order.map((k) => [k, [] as number[]])) as Record<(typeof order)[number], number[]>
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      for (const kind of order) {
        const c = climb(kind, seed, kind === 'careless' ? 12 : 8)
        const why = `${kind}, seed ${seed}: ${c.closes}`
        expect(c.ended.every((e) => e === 'time'), why).toBe(true)
        c.closes.forEach((f, i) => expect(f, why).toBeGreaterThan(i === 0 ? AUDIENCE.fanFloor : c.closes[i - 1]!))
        expect(c.reached, why).not.toBeNull()
        // Not in one stream, whatever the aim.
        expect(c.closes[0]!, why).toBeLessThan(CRIT)
        days[kind].push(c.reached!)
      }
    }
    const mean = (xs: number[]): number => xs.reduce((a, x) => a + x, 0) / xs.length
    for (const kind of order) {
      expect(mean(days[kind]), `${kind}: ${days[kind]}`).toBeGreaterThanOrEqual(2)
      if (kind !== 'aimbot') expect(mean(days[kind]), `${kind}: ${days[kind]}`).toBeLessThanOrEqual(10)
    }
    order.slice(1).forEach((kind, i) => {
      const worse = order[i]!
      const why = `${worse} ${days[worse]} -> ${kind} ${days[kind]}`
      expect(mean(days[kind]), why).toBeLessThanOrEqual(mean(days[worse]))
    })
  })

  // (user, 2026-12-19) the floor is not comfortable: what wins the fans back is play.
  it('Deadwatch left idle, on autopilot, played in silence or with nobody there, wins nothing back', () => {
    for (const seed of SEEDS.slice(0, 2)) {
      for (const kind of ['idle', 'autopilot', 'silent', 'absent'] as const) {
        const c = climb(kind, seed, 8)
        expect(c.reached, `${kind} seed ${seed}`).toBeNull()
        expect(Math.max(...c.closes), `${kind} seed ${seed}: ${c.closes}`).toBeLessThan(AUDIENCE.fanFloor * 1.05)
      }
    }
  })
})
