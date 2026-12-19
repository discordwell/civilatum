// The way back from the floor (user, 2026-12-19): "If you really run dead streams and burn yourself into poverty you
// just lose audience each time and you do have to play deadwatch to build up a critical audience again. but you can do
// that". A floored, broke channel (fixture 'floored') played on Overlock by the keys player's stream with each kind of
// aim, day by day, until its fans reach the critical audience (money criticalFans()).
import { describe, expect, it } from 'vitest'
import { PROFILES, makeBot, playDay } from './bot'
import type { BotProfile } from './bot'
import { fixtureState } from './fixtures'
import { AUDIENCE } from './systems/audience'
import { criticalFans } from './systems/money'

const SEEDS = [1, 2, 3, 4]
const CRIT = criticalFans()

type Kind = 'skilled' | 'casual' | 'novice' | 'idle' | 'silent'

/** The keys player's stream with Overlock on air all day and this aim; silent plays casually and says nothing. */
function climber(kind: Kind): BotProfile {
  const base: BotProfile = { ...PROFILES.keys, content: 'overlock', code: undefined, shop: undefined, mail: undefined }
  if (kind === 'silent') return { ...base, overlock: 'casual', talk: 0, react: 0, answers: 0, shouts: 0, grin: false }
  return { ...base, overlock: kind }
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
  // novice 4 or 5, skilled 3 with more fans each night).
  it('takes Overlock played with ordinary aim 2 to 4 days, a novice at most 8, a skilled hand no longer', () => {
    const days = { casual: [] as number[], novice: [] as number[] }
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
    }
    const mean = (xs: number[]): number => xs.reduce((a, x) => a + x, 0) / xs.length
    expect(mean(days.casual), `${days.casual}`).toBeGreaterThanOrEqual(2)
    expect(mean(days.casual), `${days.casual}`).toBeLessThanOrEqual(4)
    expect(mean(days.novice), `${days.novice}`).toBeLessThanOrEqual(8)
  })

  // (user, 2026-12-19) the floor is not comfortable: what wins the fans back is play.
  it('Overlock left idle, or played in silence, wins nothing back', () => {
    for (const seed of SEEDS.slice(0, 2)) {
      for (const kind of ['idle', 'silent'] as const) {
        const c = climb(kind, seed, 8)
        expect(c.reached, `${kind} seed ${seed}`).toBeNull()
        expect(Math.max(...c.closes), `${kind} seed ${seed}: ${c.closes}`).toBeLessThan(AUDIENCE.fanFloor * 1.05)
      }
    }
  })
})
