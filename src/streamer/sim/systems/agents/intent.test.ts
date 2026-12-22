// The owner's intent for the code (brief, 2026-12-14), played by the bot through actions only: big agent workflows buy
// speed with efficiency, fast mode costs more, the game ships only after playtesting, sloppy harnesses let bugs
// through, and a broke streamer stalls and builds back.
import { describe, expect, it } from 'vitest'
import { BUG_IDS, TIERS } from '../../../builds'
import { EVENT_REPLIES } from '../../../content/coding'
import { MAIL_BY_ID } from '../../../content/mail'
import { CODE_STYLES, PROFILES, makeBot, playDay } from '../../bot'
import type { BotProfile } from '../../bot'
import { createGame, dispatch } from '../../core'
import { beaten, measureOption } from '../../options'
import type { Option } from '../../options'
import { capAt } from '../../testkit'
import type { GameState } from '../../types'
import { buildTo } from '../build'
import type { CodeStyle } from './bot'
import { presetHarness } from './cards'
import { AGENTS } from './tuning'
import type { CardKind, SpellWord } from './types'

const SEEDS = [1, 2, 3]
/** Seeds 1-24: where a check holds on the seeds together, since one stream is one sample of its dice. */
const POOL = Array.from({ length: 24 }, (_, i) => i + 1)

/** A streamer who talks and keeps the layout, and codes in one terminal with one spell, typing whenever it is idle. */
function coder(code: Partial<CodeStyle>): BotProfile {
  const style: CodeStyle = {
    ...CODE_STYLES.expert,
    terminals: 1,
    cps: 8,
    share: 1,
    seeTurn: 0.25,
    permSec: 5,
    permRight: 0.75,
    fast: false,
    playtest: false,
    publish: false,
    ...code,
  }
  return { ...PROFILES.expert, name: 'coder', content: 'keep', code: style }
}

/**
 * Days of shopping done: every card, the Exo Rig, a worker cap, a harness per spell, and the money a channel that
 * bought all that has. (Since tokens cost $8 a worker-second, build-economy-w3e, a nine-agent swarm burns a first
 * day's $12,000 in under three minutes; these tests compare speed and cost, not whether day 1 can pay.)
 */
function equipped(seed: number, spells: SpellWord[], cap: 4 | 8 | 16 | 32 = 16): GameState {
  const s = createGame(seed)
  s.money.balance = 200_000
  const a = s.agents
  a.cards = ['builder', 'planner', 'tester', 'judge', 'swarm', 'conductor'] satisfies CardKind[]
  a.strap = 'exo'
  capAt(s, cap)
  a.harnesses = spells.map((sp) => presetHarness(sp, a.cards, 'exo'))
  return s
}

/**
 * One stream of coding with a spell (or raw): points made, dollars of tokens, seconds, and when 600 points were in.
 * It starts at the first playable build, past the new project's fast start (AGENTS.greenfield), which would make the
 * first 300 points of every harness alike.
 */
function stream(seed: number, spells: CodeStyle['spells'], fast = false) {
  const s = equipped(seed, ['COOK IT', 'SWARM IT', 'CRANK IT'])
  buildTo(s, TIERS[1]!.points)
  const start = s.build.points
  let at600: number | null = null
  const log = playDay(s, makeBot(coder({ spells, fast }), seed), (x) => {
    if (at600 === null && x.build.points - start >= 600) at600 = x.clock.sec
  })
  expect(log.endedBy).toBe('time')
  return { points: s.build.points - start, cost: s.money.tokens, sec: log.sec, at600 }
}

type Measured = { perPoint: number; perSec: number; at600: number[]; cost: number[] }
const measured = new Map<string, Measured>()

/** Over three streams (or the seeds given): dollars a point and points a second (each setup played once and kept). */
function measure(spells: CodeStyle['spells'], fast = false, seeds: readonly number[] = SEEDS): Measured {
  const key = `${spells}:${fast}:${seeds.join()}`
  if (!measured.has(key)) measured.set(key, measureNow(spells, fast, seeds))
  return measured.get(key)!
}

function measureNow(spells: CodeStyle['spells'], fast: boolean, seeds: readonly number[]): Measured {
  const runs = seeds.map((seed) => stream(seed, spells, fast))
  const points = runs.reduce((a, r) => a + r.points, 0)
  return {
    perPoint: runs.reduce((a, r) => a + r.cost, 0) / points,
    perSec: points / runs.reduce((a, r) => a + r.sec, 0),
    at600: runs.map((r) => r.at600 ?? Infinity),
    cost: runs.map((r) => r.cost),
  }
}

describe("the owner's intent for the code", () => {
  // (user, 2026-12-14) "if you use more like large agent workflows then you can get more results at the cost of less
  // efficiency: faster results, less efficiency"
  // One stream's price a point is one day's wrong turns: a raw prompt in fast mode cost 0.73 to 1.41 times a Regular
  // one's on seeds 1-24, and seeds 1-3, the three this was checked on, pooled 1.04 (tidysim-w3f). So 24 together.
  it('a lone regular agent is the cheapest per point and the slowest', () => {
    const raw = measure('raw', false, POOL)
    for (const spell of ['SWARM IT', 'COOK IT', 'CRANK IT', 'raw fast'] as const) {
      const other = spell === 'raw fast' ? measure('raw', true, POOL) : measure(spell, false, POOL)
      expect(raw.perPoint, spell).toBeLessThan(other.perPoint)
      expect(raw.perSec, spell).toBeLessThan(other.perSec)
    }
  }, 120_000)

  // A day's wrong turns move one stream's price a point: on seeds 1-20 nine builders cost 1.54 to 2.53 times a lone
  // agent's a point (pooled 2.16), and seeds 1-3 pooled came to 1.99 once item 4 of tidysim-w3f moved the dice. So
  // sooner and dearer are held on every seed, and twice the price a point on the 24 together.
  it('a large workflow finishes sooner and wastes more', () => {
    const raw = measure('raw', false, POOL)
    const big = measure('CRANK IT', false, POOL) // two Swarms: nine builders a job
    for (let i = 0; i < POOL.length; i++) {
      expect(big.at600[i]!).toBeLessThan(raw.at600[i]!)
      expect(big.cost[i]!).toBeGreaterThan(raw.cost[i]!)
    }
    expect(big.perPoint).toBeGreaterThan(2 * raw.perPoint)
  }, 120_000)

  // (user, 2026-12-14) "You can switch between fast mode and regular mode." Fast mode is 2x the speed for 2.5x the
  // spend a second (it was 2.5x for 5x, twice the price a point: tidysim-w3f), so a point costs a quarter more in it,
  // less what a day's wrong turns move. One day's stream is one sample: on seeds 1-24 a raw prompt's price a point in
  // fast mode ran 0.73 to 1.41 of Regular's, and COOK IT's 0.84 to 1.55 (pooled: 1.14 and 1.23). So the price is held
  // on the 24 together, where the mean's own spread is about 0.035; the speed, about twice Regular's, there too.
  it('fast mode costs more per point', () => {
    for (const spell of ['raw', 'COOK IT'] as const) {
      const slow = measure(spell, false, POOL)
      const fast = measure(spell, true, POOL)
      expect(fast.perPoint).toBeGreaterThan(slow.perPoint)
      expect(fast.perSec).toBeGreaterThan(1.5 * slow.perSec)
    }
  }, 120_000)

  // The words the game says about fast mode are its numbers (tidysim-w3f: they were written into the mail and the
  // terminal's reply as text, and would have gone on saying 2.5x and 5x). Regression (verify-tidysim-w3f-r1): the
  // toast the switch shows still said 2.5x and 5x.
  it('what the terminal, the toast and the billing mail say fast mode does is what it does', () => {
    const s = createGame(1)
    dispatch(s, { type: 'agents/fast', on: true })
    const toast = s.outbox.flatMap((e) => (e.type === 'agents/notice' ? [e.text] : []))
    expect(toast.length).toBe(1)
    const said = [
      ...EVENT_REPLIES.filter((r) => r.event === 'fastOn').map((r) => r.text),
      MAIL_BY_ID['fast-mode-receipt']!.body,
      ...toast,
    ].filter((text) => /speed/.test(text))
    expect(said.length).toBe(3)
    const x = (n: number): string => `(${n}x|${n} times)`
    const numbers = new RegExp(`${x(AGENTS.fastSpeed)} the speed, ${x(AGENTS.fastCost)} the`)
    for (const text of said) expect(text).toMatch(numbers)
  })

  // (user, 2026-12-14) "faster results, less efficiency". Every step up in what the agents cost buys speed: no way of
  // running them is beaten on both price and speed by another the player owns. Regression (w3e-open economy, tidysim-
  // w3f): a raw prompt in fast mode was both slower and dearer than SWARM IT in Regular ($20.60 a point at 1.29
  // points a second against $17.00 at 1.32). A prompt has an overhead fast mode does not shorten (typing it, and for
  // a keys player the Say box on the same keyboard), so fast mode's 2.5x was worth about 1.9x over a stream, as much
  // as one size of swarm, for twice the price a point. Now fast mode is the small step between swarm sizes.
  // The narrowest steps are about 10% apart in price (SWARM IT to CRANK IT at cap 4, SWARM IT fast to CRANK IT at cap
  // 8): over ten pools of six seeds (41-100) the narrowest ran 9.7% to 10.6% on the mean with a spread of 1.7% to
  // 2.9% between pools, and no option was beaten in any pool (verify-tidysim-w3f-r1). Twelve seeds together put the
  // rule four or five spreads from failing.
  it('every step up in spend buys speed, for the average and keys players and the best hands, at caps 4 and 8', () => {
    const steps: Option[] = (['raw', 'SWARM IT', 'CRANK IT'] as const).flatMap((spell) => [
      { spell, fast: false },
      { spell, fast: true },
    ])
    const seeds = Array.from({ length: 12 }, (_, i) => 51 + i)
    for (const player of [PROFILES.average, PROFILES.keys, PROFILES.best])
      for (const cap of [4, 8]) {
        const rows = steps.map((o) => measureOption(player, o, cap, seeds))
        expect(beaten(rows), `${player.name} at cap ${cap}`).toEqual([])
      }
  }, 240_000)

  // Regression (verify-tidysim-w3f-r1): on seeds 51-56 the average player's CRANK IT at cap 4 came out at $29.50 a
  // point, tied with SWARM IT fast, which needs a Swarm and a sleeve fewer. The stream's last job was billed to
  // midnight and its points left for the next day; that job is a bigger share of a Regular stream than of a fast one.
  // Priced by the jobs it finished, CRANK IT costs about 13% less a point.
  it('the options measure prices finished jobs: CRANK IT at cap 4 costs less a point than SWARM IT fast', () => {
    const seeds = [51, 52, 53, 54, 55, 56]
    const crank = measureOption(PROFILES.average, { spell: 'CRANK IT', fast: false }, 4, seeds)
    const swarmFast = measureOption(PROFILES.average, { spell: 'SWARM IT', fast: true }, 4, seeds)
    expect(crank.perPoint).toBeLessThan(swarmFast.perPoint)
    expect(crank.perSec).toBeLessThan(swarmFast.perSec)
  }, 60_000)

  // (user, 2026-12-14) "you are going to have to make the partial games because one of the steps is to playtest them"
  it('the game cannot be published without playtesting', () => {
    // Both keep the best thing on stream: with the frame empty, every stream after day 1's floor dies within a minute
    // and a half, before a playtest can come back.
    const streamer = (code: Partial<CodeStyle>): BotProfile => ({ ...coder(code), content: 'auto' })
    for (const seed of SEEDS) {
      const never = createGame(seed)
      const tried = createGame(seed)
      buildTo(never, 10_000)
      buildTo(tried, 10_000)
      const neverBot = makeBot(streamer({ playtest: false, publish: true, terminals: 0 }), seed)
      const triedBot = makeBot(streamer({ playtest: true, publish: true, terminals: 0 }), seed)
      for (let day = 0; day < 3; day++) {
        if (never.clock.phase === 'bench' || never.clock.phase === 'summary') playDay(never, neverBot)
        if (tried.clock.phase === 'bench' || tried.clock.phase === 'summary') playDay(tried, triedBot)
      }
      expect(never.build.published).toBe(false)
      expect(never.clock.phase).not.toBe('won')
      expect(tried.build.published).toBe(true)
      expect(tried.clock.phase).toBe('won')
    }
  })

  it('sloppy harnesses let more bugs through than careful ones', () => {
    // Bugs still hidden after two streams of each harness, 24 seeds each: a few hundred points a stream bring a
    // handful of bugs, so one stream says little and the pool says it plainly. Six seeds were too few (land-desk-w3e):
    // over 144 seeds SWARM IT lets 2.65x COOK IT's bugs through per point, yet blocks of six seeds ran from 1.35x to
    // 4.5x, so a change to any system's dice could sink the 2x below. Blocks of 24 stayed at 2.21x or more. (A worker
    // makes 1 point a second since build-economy-w3e, not 2.5, so each stream brings fewer bugs than when that ran.)
    const played = new Map<SpellWord, { bugs: number; points: number }>()
    const of = (spell: SpellWord) => {
      if (!played.has(spell)) {
        const sum = { bugs: 0, points: 0 }
        for (let seed = 1; seed <= 24; seed++) {
          const s = equipped(seed, [spell])
          const bot = makeBot(coder({ spells: spell }), seed)
          for (let day = 0; day < 2; day++) playDay(s, bot)
          sum.bugs += BUG_IDS.filter((b) => s.build.bugs[b] === 'hidden').length
          sum.points += s.build.points
        }
        played.set(spell, sum)
      }
      return played.get(spell)!
    }
    const sum = (spells: SpellWord[], k: 'bugs' | 'points') => spells.reduce((a, sp) => a + of(sp)[k], 0)
    const through = (spells: SpellWord[]) => (1000 * sum(spells, 'bugs')) / sum(spells, 'points')
    // No Planner, no Tester, no Judge against all three.
    expect(through(['GO GO GO', 'SWARM IT'])).toBeGreaterThan(1.5 * through(['COOK IT', 'DO THE THING']))
    expect(through(['SWARM IT'])).toBeGreaterThan(2 * through(['COOK IT']))
  })

  // (user, 2026-12-14) "If you're struggling or you make some bad decisions and you run out of money ... you have to
  // spend money on Claude tokens." Going broke never ends the run (SPEC 3): the jobs wait, and the stream builds back.
  it('a player who runs out of money stalls and recovers', () => {
    for (const seed of SEEDS) {
      // Nine builders in fast mode burn many times what a first stream earns. Since a worker-second costs $33 and the
      // money follows interest more steeply (fix-money-w3g-r1) three such jobs, stalled together, take back so little
      // a slice that no stage ends before midnight: the way back from broke is a smaller burn (the owner: "You can
      // switch between fast mode and regular mode"), and one job of nine is still far past what the stream pays.
      // Its Deadwatch is the skilled aimbot, as until build-aim-w3k (deadwatch/bot.ts), an upper bound: with a person's
      // best hand (the pro's) seed 1's stream earns $24,134 and the balance reaches $16,958 of the $23,760 that starts
      // the job again, so no work comes back before midnight; seeds 2 and 3 recover (build-aim-w3k broke.ts).
      const s = equipped(seed, ['CRANK IT'], 32)
      s.money.balance = 20_000 // its start, 10 s of $1,584 a second, and no more
      const crank = coder({ spells: 'CRANK IT', fast: true, terminals: 1 })
      const bot = makeBot({ ...crank, content: 'auto', deadwatch: 'skilled' }, seed)
      let stalledAt: number | null = null
      let pointsAtStall = 0
      const log = playDay(s, bot, (x) => {
        if (stalledAt === null && x.agents.terminals.some((t) => t.job?.wait === 'money')) {
          stalledAt = x.clock.sec
          pointsAtStall = x.build.points
        }
      })
      expect(stalledAt).not.toBeNull()
      expect(log.endedBy).toBe('time') // broke is a state, never an ending
      expect(s.build.points).toBeGreaterThan(pointsAtStall + 100) // the money came back and so did the work
      expect(s.money.balance).toBeGreaterThanOrEqual(0)
    }
  })
})
