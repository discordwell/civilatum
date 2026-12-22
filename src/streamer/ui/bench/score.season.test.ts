// The score's two lines and the limit, held to the owner's words by whole runs. (user, 2026-12-21) "The deadlines Be
// generous enough that even when you're figuring it out the first time, and if you're not great at video games, you can
// do it. Note that a human who is bad is different from an agent playing that just keeps doing the same boneheaded thing
// over and over and over. The point is to make the human who is bad have to actually Kind of optimize." And (user,
// 2026-12-14) "money is your primary limit". The players are sim/beginner.ts's and sim/bot.ts's follower, who does what
// the bench says; they live here because what the bench says is the page's (adviser.ts). scripts/balance/
// streamer-money.ts prints the same runs as a table, on pools of 16 seeds.
import { beforeAll, describe, expect, it } from 'vitest'
import { addLimits, moneyShort, noLimits, tickLimits } from '../../../../scripts/balance/limits'
import type { Limits } from '../../../../scripts/balance/limits'
import { PROFILES, makeBot, playDay } from '../../sim/bot'
import type { BotProfile } from '../../sim/bot'
import { createGame } from '../../sim/core'
import { CLOCK } from '../../sim/systems/clock'
import { isBroke } from '../../sim/systems/money'
import { TICK_SEC } from '../../sim/types'
import { benchAdviser } from './adviser'

interface Run {
  day: number | null // the day it published
  broke: number // mornings with under a ball's price
  build: Limits // over the building days, day 2 to the day before publishing
  saving: number // benches that ended with something to save for
  benches: number
}

function run(profile: BotProfile, seed: number, cap = 40): Run {
  const s = createGame(seed)
  const bot = makeBot(profile, seed, benchAdviser)
  const out: Run = { day: null, broke: 0, build: noLimits(), saving: 0, benches: 0 }
  const won = (): boolean => s.clock.phase === 'won'
  for (let d = 1; d <= cap && !won(); d++) {
    if (d > 1 && isBroke(s)) out.broke++
    const l = noLimits()
    playDay(s, bot, (x) => tickLimits(l, x, bot.coder, TICK_SEC))
    if (d > 1 && s.build.points < 10_000) {
      out.benches++
      if (bot.person!.saving !== null) out.saving++
    }
    if (d > 1 && !won()) addLimits(out.build, l)
  }
  out.day = won() ? s.clock.score!.day : null
  return out
}

const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length

describe('the score and the limit, over whole runs', () => {
  let beginner: Run[] = []
  let follower: Run[] = []
  beforeAll(() => {
    beginner = [1, 2, 3].map((seed) => run(PROFILES.beginner, seed))
    follower = [1, 2, 3].map((seed) => run(PROFILES.follower, seed))
  }, 900_000)

  it('a beginner who learns is out on time, broke on two mornings at the most', () => {
    for (const r of beginner) expect(r.broke).toBeLessThanOrEqual(2)
    expect(beginner.every((r) => r.day !== null)).toBe(true)
    expect(beginner.filter((r) => r.day! < CLOCK.lateFrom).length).toBeGreaterThanOrEqual(beginner.length - 1)
    expect(mean(beginner.map((r) => r.day!))).toBeLessThan(CLOCK.lateFrom - 1)
  })

  it('the same hands on the same first day every day are nowhere near done by then', () => {
    const s = createGame(1)
    const bot = makeBot(PROFILES.stuck, 1, benchAdviser)
    for (let d = 1; d < CLOCK.lateFrom; d++) playDay(s, bot)
    expect(s.build.points).toBeGreaterThan(0)
    expect(s.build.points).toBeLessThan(5_000)
  }, 60_000)

  it('money holds back a player who does what the bench says, more than their hands or anything else', () => {
    const all = noLimits()
    for (const r of follower) {
      expect(r.day).not.toBeNull()
      expect(moneyShort(r.build)).toBeGreaterThan(0)
      addLimits(all, r.build)
    }
    const short = moneyShort(all)
    for (const other of [all.hands, all.agents, all.play]) expect(short).toBeGreaterThan(other)
    // Most benches while there is something to build end with a thing the money does not reach yet.
    expect(follower.reduce((a, r) => a + r.saving, 0) / follower.reduce((a, r) => a + r.benches, 0)).toBeGreaterThan(0.5)
  })

  it('and that player publishes before the beginner', () => {
    expect(mean(follower.map((r) => r.day!))).toBeLessThan(mean(beginner.map((r) => r.day!)))
  })
})
