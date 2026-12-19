// The way back from the floor (user, 2026-12-19): "If you really run dead streams and burn yourself into poverty you
// just lose audience each time and you do have to play deadwatch to build up a critical audience again. but you can do
// that". A floored, broke channel (fixture 'floored') played on Overlock by the keys player's stream with each kind of
// aim, day by day, until its fans reach the critical audience (money criticalFans()); and by a person's hands, as the
// play-test measured them (bot.ts CLIMBERS, systems/overlock/hand.ts).
import { describe, expect, it } from 'vitest'
import { CLIMBERS, PROFILES, makeBot, playDay } from './bot'
import type { BotProfile } from './bot'
import { fixtureState } from './fixtures'
import { AUDIENCE } from './systems/audience'
import { criticalFans } from './systems/money'

const SEEDS = [1, 2, 3, 4]
const CRIT = criticalFans()

type Kind = 'skilled' | 'casual' | 'novice' | 'idle' | 'silent' | 'autopilot' | 'absent' | keyof typeof CLIMBERS

/**
 * The keys player's stream with Overlock on air all day and this aim; silent plays casually and says nothing;
 * autopilot holds the aim frozen; absent leaves Overlock up and does nothing at all. The hands: bot.ts CLIMBERS.
 */
function climber(kind: Kind): BotProfile {
  const base: BotProfile = { ...PROFILES.keys, content: 'overlock', code: undefined, shop: undefined, mail: undefined }
  if (kind === 'silent') return { ...base, overlock: 'casual', talk: 0, react: 0, answers: 0, shouts: 0, grin: false }
  if (kind === 'autopilot') return { ...base, overlock: 'frozen' }
  if (kind === 'absent') return { ...PROFILES.absent, content: 'overlock' }
  if (kind in CLIMBERS) return CLIMBERS[kind as keyof typeof CLIMBERS]
  return { ...base, overlock: kind as 'skilled' | 'casual' | 'novice' | 'idle' }
}

/** Each day's closing fans from the floor, for `days` days or until the critical audience. */
function climb(kind: Kind, seed: number, days: number): { closes: number[]; ended: string[]; reached: number | null } {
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

  // The direction on every seed, the days on the mean of the pool (build-rules-w3i, seeds 1-4: casual 3 days on each,
  // novice 4 or 5, skilled 3 with more fans each night; build-comeback-w3j, seeds 1-4: casual, novice and skilled
  // 3).
  it('takes Overlock played with ordinary aim 2 to 4 days, a novice at most 8, a skilled hand no longer', () => {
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

  // (user, 2026-12-19) the floor is not comfortable: what wins the fans back is play.
  it('Overlock left idle, on autopilot, played in silence or with nobody there, wins nothing back', () => {
    for (const seed of SEEDS.slice(0, 2)) {
      for (const kind of ['idle', 'autopilot', 'silent', 'absent'] as const) {
        const c = climb(kind, seed, 8)
        expect(c.reached, `${kind} seed ${seed}`).toBeNull()
        expect(Math.max(...c.closes), `${kind} seed ${seed}: ${c.closes}`).toBeLessThan(AUDIENCE.fanFloor * 1.05)
      }
    }
  })
})
