// Scenario tests: play the compute rules through createGame / dispatch / step for whole in-game days.
// A test agent draws usage every tick the way the agents unit does (drawUsage(usagePerSec * dt)), so these
// hold once the real agents, job and incident systems merge in.
import { describe, expect, it } from 'vitest'
import { bedtimeFor, createGame, dispatch, drainOutbox, step } from '../../core'
import { viewTripSec } from '../../world'
import { TICK_SEC } from '../../types'
import type { Action, Agent, GameEvent, GameState, PlanId, Realism, View } from '../../types'
import { endGame } from '../../util'
import { makeAgent } from '../agents'
import { charge, earn } from '../economy'
import { PLANS, SELF_ACCOUNTS } from '../../../content/plans'
import { PEOPLE } from '../../../content/neighbors'
import { TIERS } from '../../../content/tiers'
import { NEIGHBOR_TUNING } from '../neighbors'
import { addAccount, agentSlots, assignAccount, burnUsage, COMPUTE, drawUsage, planDef, planPrice, removeAccount, usageCap, usageLeft, usagePerSec } from '.'
import { holdOthersStill, skipToEvening } from '../../testkit'

const DESK_TO_BED = viewTripSec('work', 'home') // the walk across the room, and the sit

type Log = GameEvent[]

/** Getting fired and the breach are other units' rules. Hold them off so these scenarios can play whole days
 * without depending on how those units are tuned once they merge in. */
function holdOffOtherEndings(s: GameState): void {
  if (s.job) s.job.security = Math.max(s.job.security, 50)
  if (s.incident) s.incident.breach = Math.min(s.incident.breach, 50)
}
function start(seed = 21, realism: Realism = 'standard'): { s: GameState; log: Log } {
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
function tick(s: GameState, log: Log, each?: () => void): void {
  step(s, TICK_SEC)
  holdOffOtherEndings(s)
  each?.()
  log.push(...drainOutbox(s))
}
function play(s: GameState, log: Log, seconds: number, each?: () => void): void {
  for (let i = 0; i < Math.round(seconds / TICK_SEC) && s.clock.phase === 'day'; i++) tick(s, log, each)
}
function playUntil(s: GameState, log: Log, minute: number, each?: () => void): void {
  while (s.clock.phase === 'day' && s.clock.minute < minute) tick(s, log, each)
}
const playToBedtime = (s: GameState, log: Log, each?: () => void) => playUntil(s, log, Number.POSITIVE_INFINITY, each)
function goTo(s: GameState, log: Log, view: View): void {
  if (s.player.view === 'hallway' && view !== 'hallway') {
    act(s, log, { type: 'player/look', view: 'room' })
    play(s, log, viewTripSec('hallway', 'room') + TICK_SEC)
  }
  const from = s.player.view
  act(s, log, { type: 'player/look', view })
  play(s, log, viewTripSec(from, view) + TICK_SEC)
}
function nextMorning(s: GameState, log: Log): void {
  act(s, log, { type: 'clock/nextDay' })
  act(s, log, { type: 'clock/startDay' })
}
const at = (h: number, m = 0) => h * 60 + m
const count = (log: Log, type: GameEvent['type']) => log.filter((e) => e.type === type).length
const ledgerLine = (s: GameState, label: string) => s.economy.ledger.find((l) => l.label === label)?.amount
const moneyLine = (s: GameState, label: RegExp) => s.summary?.money.find((l) => label.test(l.label))

/** An agent that works every tick. Counts seconds it ran and seconds it sat limited. */
function worker(s: GameState, agent: Agent) {
  const t = { ran: 0, limited: 0 }
  const each = () => {
    if (drawUsage(s, agent, usagePerSec(s) * TICK_SEC)) t.ran += TICK_SEC
    else t.limited += TICK_SEC
  }
  return { t, each }
}

const PRO = planDef('pro')
const MAX5 = planDef('max5')
const MAX20 = planDef('max20')

describe('a day on one Pro account', () => {
  it(`runs out at ${PRO.cap}, idles without overage, keeps going on overage, and refills next morning`, () => {
    const { s, log } = start()
    const agent = makeAgent(s)
    const { t, each } = worker(s, agent)
    while (t.limited === 0 && s.clock.phase === 'day') tick(s, log, each)
    expect(t.ran).toBeCloseTo(PRO.cap, 0) // the Pro cap at 1 usage per working second
    expect(s.clock.minute).toBeCloseTo(at(9) + PRO.cap * 2, -1) // 2 in-game minutes a second
    expect(count(log, 'usageLimit')).toBe(1)
    expect(s.toasts.some((x) => x.side === 'home' && /usage limit/.test(x.text))).toBe(true)

    play(s, log, 10, each) // no overage: the agent just sits there
    expect(t.limited).toBeCloseTo(10.1, 0)
    expect(ledgerLine(s, 'API overage')).toBeUndefined()

    goTo(s, log, 'home')
    act(s, log, { type: 'compute/setOverage', on: true })
    const ranBefore = t.ran
    play(s, log, 60, each)
    expect(t.ran - ranBefore).toBeCloseTo(60, 0)
    const billedSoFar = -(ledgerLine(s, 'API overage') ?? 0)
    expect(Number.isInteger(billedSoFar)).toBe(true) // whole dollars as it accrues
    expect(billedSoFar).toBeGreaterThanOrEqual(14)
    expect(billedSoFar).toBeLessThanOrEqual(15)

    act(s, log, { type: 'compute/setOverage', on: false })
    const limitedBefore = t.limited
    play(s, log, 5, each)
    expect(t.limited - limitedBefore).toBeCloseTo(5, 0)

    playToBedtime(s, log, each)
    expect(moneyLine(s, /overage/i)?.amount).toBeCloseTo(-15, 6) // 60 s at $0.25
    expect(ledgerLine(s, 'API overage')).toBeCloseTo(-15, 6) // the cents settled at day end
    expect(moneyLine(s, /subscriptions/i)?.amount).toBe(-PRO.pricePerDay)

    nextMorning(s, log)
    expect(usageLeft(s)).toBe(PRO.cap)
    expect(s.compute.overageSpentToday).toBe(0)
    expect(drawUsage(s, agent, 1)).toBe(true)
  })
})

describe('plans across three days', () => {
  it('lands upgrades now, holds downgrades for the morning, and bills the biggest plan held each day', () => {
    const { s, log } = start()
    const acct = s.compute.accounts[0]!
    const agent = makeAgent(s)
    const { t, each } = worker(s, agent)
    const setPlan = (plan: PlanId) => act(s, log, { type: 'compute/setPlan', accountId: acct.id, plan })

    playUntil(s, log, at(10), each)
    goTo(s, log, 'home')
    setPlan('max5')
    expect(acct).toMatchObject({ plan: 'max5', cap: MAX5.cap })
    playUntil(s, log, at(14), each)
    setPlan('pro')
    expect(acct).toMatchObject({ plan: 'max5', cap: MAX5.cap, pendingPlan: 'pro' })
    playToBedtime(s, log, each)
    expect(MAX5.cap).toBeGreaterThan(270)
    expect(t.limited).toBe(0) // 270 s of work never reached the Max 5x cap
    expect(moneyLine(s, /subscriptions/i)?.amount).toBe(-MAX5.pricePerDay)

    nextMorning(s, log)
    expect(acct).toMatchObject({ plan: 'pro', cap: PRO.cap, used: 0 })
    expect(acct.pendingPlan).toBeUndefined()
    goTo(s, log, 'home')
    setPlan('max20')
    setPlan('max5') // a downgrade: pending
    setPlan('max20') // changed your mind: cancels it
    expect(acct.pendingPlan).toBeUndefined()
    playToBedtime(s, log, each)
    expect(moneyLine(s, /subscriptions/i)?.amount).toBe(-MAX20.pricePerDay)

    nextMorning(s, log)
    expect(acct).toMatchObject({ plan: 'max20', cap: MAX20.cap })
  })

  it('gives no free usage to a player who flips plans back and forth all day', () => {
    // Adversarial playtest: up, down, up again every few seconds. A day still holds at most the biggest plan's
    // usage, the night bills that plan once, and the morning lands on the last plan asked for.
    const { s, log } = start()
    s.mods.usagePerOutput = 10 // a hungry fleet, so one worker can spend a Max 20x day
    const acct = s.compute.accounts[0]!
    const agent = makeAgent(s)
    const { t, each } = worker(s, agent)
    goTo(s, log, 'home')
    let n = 0
    playToBedtime(s, log, () => {
      each()
      if (++n % 50 === 0) act(s, log, { type: 'compute/setPlan', accountId: acct.id, plan: n % 100 === 0 ? 'pro' : 'max20' })
    })
    expect(t.ran * s.mods.usagePerOutput).toBeCloseTo(MAX20.cap, -1) // stopped at the Max 20x cap, however often re-bought
    expect(t.limited).toBeGreaterThan(0)
    expect(moneyLine(s, /subscriptions/i)?.amount).toBe(-MAX20.pricePerDay)
    const asked = acct.pendingPlan ?? acct.plan
    nextMorning(s, log)
    expect(acct).toMatchObject({ used: 0, plan: asked, cap: planDef(asked).cap })
  })

  it('lets an upgrade revive a spent account the same day', () => {
    const { s, log } = start()
    const acct = s.compute.accounts[0]!
    const agent = makeAgent(s)
    const { t, each } = worker(s, agent)
    while (t.limited === 0 && s.clock.phase === 'day') tick(s, log, each)
    goTo(s, log, 'home')
    act(s, log, { type: 'compute/setPlan', accountId: acct.id, plan: 'max5' })
    expect(usageLeft(s)).toBeCloseTo(MAX5.cap - PRO.cap, 0)
    const ran = t.ran
    play(s, log, 20, each)
    expect(t.ran - ran).toBeCloseTo(20, 0)
    expect(count(log, 'usageLimit')).toBe(1) // not again until the Max 5x cap
  })
})

describe('cloud boxes across three days', () => {
  it('bills each night for the day’s peak, keeps the rental, and clamps silly counts', () => {
    const { s, log } = start()
    const local = s.mods.localSlots
    playUntil(s, log, at(9, 30))
    goTo(s, log, 'home')
    act(s, log, { type: 'compute/rentCloud', boxes: 2 })
    expect(agentSlots(s)).toBe(local + 2)
    playUntil(s, log, at(12))
    act(s, log, { type: 'compute/rentCloud', boxes: 5 })
    playUntil(s, log, at(16))
    act(s, log, { type: 'compute/rentCloud', boxes: 0 })
    expect(agentSlots(s)).toBe(local)
    playToBedtime(s, log)
    expect(moneyLine(s, /cloud/i)).toMatchObject({ label: 'Cloud boxes (peak 5)', amount: -150 })

    nextMorning(s, log)
    goTo(s, log, 'home')
    act(s, log, { type: 'compute/rentCloud', boxes: 9 })
    expect(s.compute.cloudBoxes).toBe(COMPUTE.maxCloudBoxes)
    act(s, log, { type: 'compute/rentCloud', boxes: -1 })
    expect(s.compute.cloudBoxes).toBe(0)
    act(s, log, { type: 'compute/rentCloud', boxes: 2.7 })
    expect(s.compute.cloudBoxes).toBe(2)
    act(s, log, { type: 'compute/rentCloud', boxes: Number.NaN })
    expect(s.compute.cloudBoxes).toBe(2)
    playToBedtime(s, log)
    expect(moneyLine(s, /cloud/i)?.amount).toBe(-COMPUTE.maxCloudBoxes * 30)

    nextMorning(s, log)
    playToBedtime(s, log) // never touched the cloud tab today
    expect(moneyLine(s, /cloud/i)).toMatchObject({ label: 'Cloud boxes (peak 2)', amount: -60 })
  })

  it('bills nothing for the cloud on a day with no boxes', () => {
    const { s, log } = start()
    playToBedtime(s, log)
    expect(moneyLine(s, /cloud/i)).toBeUndefined()
    expect(ledgerLine(s, 'Cloud boxes')).toBeUndefined()
  })
})

describe('in the red mid-day', () => {
  it('suspends every account and declines overage, upgrades and growth until a payment clears', () => {
    const { s, log } = start()
    s.mods.maxSelfAccounts = 3 // research: second email, LLC
    goTo(s, log, 'home')
    act(s, log, { type: 'compute/addAccount' })
    const [main, alt] = s.compute.accounts
    act(s, log, { type: 'compute/setPlan', accountId: alt!.id, plan: 'max5' })
    act(s, log, { type: 'compute/rentCloud', boxes: 2 })
    act(s, log, { type: 'compute/setOverage', on: true })
    burnUsage(s, main!.id, main!.cap)
    burnUsage(s, alt!.id, alt!.cap)
    charge(s, s.economy.money - 2, 'Test: a bad week') // $2 left

    const agent = makeAgent(s)
    const { t, each } = worker(s, agent)
    while (t.limited === 0 && s.clock.phase === 'day') tick(s, log, each)
    expect(t.ran).toBeCloseTo(12, 0) // $3 of overage at $0.25 a second takes you to -$1
    expect(s.economy.money).toBe(-1)
    expect(s.compute.accounts.every((a) => a.suspended)).toBe(true)
    expect(usageLeft(s)).toBe(0)
    expect(usageCap(s)).toBe(0)
    expect(s.toasts.some((x) => /declined/i.test(x.text))).toBe(true)

    act(s, log, { type: 'compute/addAccount' })
    act(s, log, { type: 'compute/setPlan', accountId: main!.id, plan: 'max20' })
    act(s, log, { type: 'compute/rentCloud', boxes: 3 })
    expect(s.compute.accounts).toHaveLength(2)
    expect(main!.plan).toBe('pro')
    expect(s.compute.cloudBoxes).toBe(2)
    act(s, log, { type: 'compute/setPlan', accountId: alt!.id, plan: 'pro' }) // cutting back is always allowed
    act(s, log, { type: 'compute/rentCloud', boxes: 1 })
    expect(alt!.pendingPlan).toBe('pro')
    expect(s.compute.cloudBoxes).toBe(1)

    earn(s, 500, 'Test: a neighbor paid you back')
    play(s, log, TICK_SEC, each) // the next tick clears it
    expect(s.compute.accounts.every((a) => !a.suspended)).toBe(true)
    expect(s.toasts.some((x) => /cleared/i.test(x.text))).toBe(true)
    expect(drawUsage(s, agent, 1)).toBe(true) // overage again: both accounts are still spent
    const neighbor = addAccount(s, 'neighbor', 'A neighbor')
    expect(neighbor.suspended).toBe(false)
  })

  it('opens a neighbor account already suspended while you are in the red', () => {
    const { s, log } = start()
    charge(s, s.economy.money + 10, 'Test: a bad week')
    play(s, log, TICK_SEC)
    const acct = addAccount(s, 'neighbor', 'A neighbor')
    expect(acct.suspended).toBe(true)
    const agent = makeAgent(s)
    agent.accountId = acct.id
    expect(drawUsage(s, agent, 1)).toBe(false)
    expect(assignAccount(s, agent)).toBe(false)
  })
})

describe('the wrong place, the wrong time', () => {
  const tries = (s: GameState): Action[] => [
    { type: 'compute/addAccount' },
    { type: 'compute/setPlan', accountId: s.compute.accounts[0]!.id, plan: 'max20' },
    { type: 'compute/rentCloud', boxes: 3 },
    { type: 'compute/setOverage', on: true },
  ]
  function expectNothing(s: GameState, log: Log): void {
    const before = JSON.stringify(s.compute)
    for (const a of tries(s)) act(s, log, a)
    expect(JSON.stringify(s.compute)).toBe(before)
  }

  it('changes nothing from the work laptop, the room, the hallway, mid-turn, while busy or paused', () => {
    const { s, log } = start()
    s.mods.maxSelfAccounts = 3
    expectNothing(s, log) // at the work laptop
    goTo(s, log, 'room')
    expectNothing(s, log)
    act(s, log, { type: 'economy/eat', foodId: 'ramen' })
    expectNothing(s, log) // eating
    play(s, log, 5.2)
    act(s, log, { type: 'player/look', view: 'hallway' })
    expectNothing(s, log) // walking
    play(s, log, 3)
    expectNothing(s, log) // in the hallway
    goTo(s, log, 'home')
    act(s, log, { type: 'player/look', view: 'work' })
    expectNothing(s, log) // walking across the room
    play(s, log, DESK_TO_BED + 0.1)
    goTo(s, log, 'home')
    act(s, log, { type: 'clock/pause', paused: true })
    expectNothing(s, log)
    act(s, log, { type: 'clock/pause', paused: false })

    for (const a of tries(s)) act(s, log, a) // and it all works from the home laptop
    expect(s.compute.accounts).toHaveLength(2)
    expect(s.compute.accounts[0]!.plan).toBe('max20')
    expect(s.compute.cloudBoxes).toBe(3)
    expect(s.compute.overage).toBe(true)
  })

  it('changes nothing at the morning brief, the night summary or after the run', () => {
    const s = createGame(9)
    const log: Log = []
    s.mods.maxSelfAccounts = 3
    expectNothing(s, log) // the brief
    act(s, log, { type: 'clock/startDay' })
    act(s, log, { type: 'player/look', view: 'home' })
    skipToEvening(s)
    act(s, log, { type: 'clock/sleep' })
    expectNothing(s, log) // the summary
    endGame(s, 'fired', 'Test', 'Test')
    expectNothing(s, log)
  })
})

describe('the late game outgrows your own accounts (docs/BALANCE.md, "The neighbours pay")', () => {
  /**
   * Closed Beta, where the reveal should come: your three own accounts all on Max 20x, the account router on, and two
   * agents kept working until bedtime, the fleet a quick player runs there. Neighbours' accounts on Max 20x too.
   */
  function closedBeta(neighbours: number) {
    const { s, log } = start(31)
    s.project.tier = 4
    s.clock.bedtime = bedtimeFor(s)
    s.mods.maxSelfAccounts = SELF_ACCOUNTS.length
    s.mods.autoSwitchAccounts = true
    goTo(s, log, 'home')
    while (s.compute.accounts.length < SELF_ACCOUNTS.length) act(s, log, { type: 'compute/addAccount' })
    for (let i = 0; i < neighbours; i++) addAccount(s, PEOPLE[i]!.id, PEOPLE[i]!.name, NEIGHBOR_TUNING.plan)
    s.economy.money = 10_000
    for (const a of s.compute.accounts) act(s, log, { type: 'compute/setPlan', accountId: a.id, plan: 'max20' })
    const fleet = [makeAgent(s), makeAgent(s)].map((agent) => {
      assignAccount(s, agent)
      return worker(s, agent)
    })
    playToBedtime(s, log, () => fleet.forEach((w) => w.each()))
    return { s, log, limited: fleet.reduce((sum, w) => sum + w.t.limited, 0) }
  }

  it("a day's work there costs more usage than every account in your name holds", () => {
    expect(TIERS[4]!.usageMult).toBeGreaterThan(1)
    const { log, limited } = closedBeta(0)
    expect(limited).toBeGreaterThan(30) // the fleet sat out of usage before bedtime
    expect(count(log, 'friendsRevealed')).toBe(1) // and the game said where more is
  })

  it('three neighbour accounts cover it', () => {
    const { limited } = closedBeta(3)
    expect(limited).toBe(0)
  })
})

describe('mods at the extremes', () => {
  it('respects maxSelfAccounts from zero to absurd, whole accounts only', () => {
    for (const [max, expected] of [[0, 1], [1, 1], [2.5, 2], [1e9, SELF_ACCOUNTS.length]] as const) {
      const { s, log } = start()
      goTo(s, log, 'home')
      s.mods.maxSelfAccounts = max
      for (let i = 0; i < 5; i++) act(s, log, { type: 'compute/addAccount' })
      expect(s.compute.accounts.filter((a) => a.owner === 'self')).toHaveLength(expected)
      expect(count(log, 'accountAdded')).toBe(expected - 1)
    }
  })

  it('bills nothing when research makes subscriptions and boxes free', () => {
    const { s, log } = start()
    goTo(s, log, 'home')
    act(s, log, { type: 'compute/rentCloud', boxes: 3 })
    s.mods.planDiscount = 0
    s.mods.cloudBoxCost = 0
    playToBedtime(s, log)
    expect(ledgerLine(s, 'Claude subscriptions')).toBeUndefined()
    expect(ledgerLine(s, 'Cloud boxes')).toBeUndefined()
    for (const l of s.summary!.money) expect(Number.isFinite(l.amount ?? 0)).toBe(true)
  })

  it('survives a model that burns usage absurdly fast', () => {
    const { s, log } = start()
    goTo(s, log, 'home')
    act(s, log, { type: 'compute/setOverage', on: true })
    s.mods.usagePerOutput = 1e6
    const agent = makeAgent(s)
    const { each } = worker(s, agent)
    play(s, log, 2, each)
    expect(s.compute.accounts[0]!.used).toBe(PRO.cap)
    expect(Number.isFinite(s.economy.money)).toBe(true)
    expect(s.economy.money).toBeLessThan(0) // one tick of overage was enough to sink you
    expect(s.compute.accounts[0]!.suspended).toBe(true)
    expect(drawUsage(s, agent, Number.NaN)).toBe(true) // a NaN draw is no draw
    expect(s.compute.accounts[0]!.used).toBe(PRO.cap)
  })
})

// ---------- a long, chaotic run ----------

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
const PLAN_IDS: PlanId[] = PLANS.map((p) => p.id)
const BOXES = [0, 1, 2, 3, 6, 7, -1, 1.5, Number.NaN]

function randomAction(s: GameState, r: () => number): Action {
  const one = <T>(xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]!
  const acct = s.compute.accounts.length ? one(s.compute.accounts).id : 'acct-gone'
  switch (Math.floor(r() * 7)) {
    case 0: return { type: 'player/look', view: one(VIEWS) }
    case 1: return { type: 'compute/addAccount' }
    case 2: return { type: 'compute/setPlan', accountId: r() < 0.1 ? 'acct-bogus' : acct, plan: one(PLAN_IDS) }
    case 3: return { type: 'compute/rentCloud', boxes: one(BOXES) }
    case 4: return { type: 'compute/setOverage', on: r() < 0.5 }
    case 5: return { type: 'clock/pause', paused: r() < 0.3 }
    default: return { type: 'player/look', view: 'home' }
  }
}

/** What is wrong with the compute slice right now, in words. Plain checks: this runs every tick. */
function computeProblems(s: GameState): string[] {
  const c = s.compute
  const bad: string[] = []
  const num = (name: string, x: number, lo: number, hi: number) => {
    if (!(x >= lo && x <= hi)) bad.push(`${name} = ${x}, outside ${lo}..${hi}`)
  }
  num('accounts.length', c.accounts.length, 0, SELF_ACCOUNTS.length + 9)
  num('self accounts', c.accounts.filter((a) => a.owner === 'self').length, 0, SELF_ACCOUNTS.length)
  if (new Set(c.accounts.map((a) => a.id)).size !== c.accounts.length) bad.push('duplicate account ids')
  for (const a of c.accounts) {
    num(`${a.id}.used`, a.used, 0, a.cap)
    if (a.cap !== planDef(a.plan).cap) bad.push(`${a.id}.cap ${a.cap} is not ${a.plan}'s`)
    if (a.suspended !== s.economy.money < 0) bad.push(`${a.id}.suspended ${a.suspended} at money ${s.economy.money}`)
    if (a.pendingPlan && !(planDef(a.pendingPlan).pricePerDay < planDef(a.plan).pricePerDay)) bad.push(`${a.id} pending ${a.pendingPlan} is not a downgrade`)
  }
  if (!Number.isInteger(c.cloudBoxes)) bad.push(`cloudBoxes = ${c.cloudBoxes}`)
  num('cloudBoxes', c.cloudBoxes, 0, COMPUTE.maxCloudBoxes)
  num('cloudPeakToday', c.cloudPeakToday, c.cloudBoxes, COMPUTE.maxCloudBoxes)
  num('overageSpentToday', c.overageSpentToday, 0, 1e9)
  num('usageLeft', usageLeft(s), 0, usageCap(s))
  return bad
}

describe('a long run', () => {
  it.each<[Realism, number, boolean]>([
    ['vibes', 404, true],
    ['standard', 505, true],
    ['staff', 606, false],
  ])('survives a button-mashing player and a fleet on the meter for up to 20 days (%s, seed %i, solvent %s)', (realism, seed, solvent) => {
    const r = botRng(seed)
    const { s } = start(seed, realism)
    const sink: Log = []
    const agents = [makeAgent(s), makeAgent(s), makeAgent(s)]
    const seen = { usageLimit: 0, accountAdded: 0, overageDays: 0 }
    let neighbors = 0
    if (!solvent) charge(s, 20_000, 'Test: a debt no salary covers')
    let problem = ''
    let days = 0
    const check = (where: string) => {
      const bad = computeProblems(s)
      if (bad.length && !problem) problem = `day ${s.clock.day} ${where} at minute ${s.clock.minute.toFixed(1)}: ${bad.join('; ')}`
    }
    while (days < 20 && !problem && !s.ending) {
      if (s.clock.phase === 'brief') act(s, sink, { type: 'clock/startDay' })
      s.mods.maxSelfAccounts = 1 + (days % 3) // research comes and (in this bot's world) goes
      s.mods.autoSwitchAccounts = days % 2 === 1
      while (s.clock.phase === 'day' && !problem) {
        if (r() < 0.05) act(s, sink, randomAction(s, r))
        if (s.clock.paused && r() < 0.2) act(s, sink, { type: 'clock/pause', paused: false })
        if (r() < 0.002) {
          // the neighbors unit: recruit someone, or lose someone
          const theirs = s.compute.accounts.filter((a) => a.owner !== 'self')
          if (theirs.length > 0 && r() < 0.4) removeAccount(s, theirs[0]!.id)
          else if (theirs.length < 9) addAccount(s, `neighbor${neighbors++}`, 'A neighbor')
        }
        if (r() < 0.01) burnUsage(s, agents[0]!.accountId, 30) // an agent off the rails
        tick(s, sink, () => {
          for (const a of agents) if (!drawUsage(s, a, s.mods.usagePerOutput * TICK_SEC) && r() < 0.05) assignAccount(s, a)
        })
        for (const ev of sink) if (ev.type === 'usageLimit' || ev.type === 'accountAdded') seen[ev.type]++
        sink.length = 0
        check('day')
      }
      if (problem || s.clock.phase !== 'summary') break
      if (s.compute.overageSpentToday > 0) seen.overageDays++
      const subs = s.compute.accounts.reduce((sum, a) => sum + planPrice(s, a.plan), 0)
      if (subs > 0) expect(moneyLine(s, /subscriptions/i)?.amount).toBeCloseTo(-subs, 9)
      for (const l of s.summary!.money) if (!Number.isFinite(l.amount ?? 0)) problem = `summary line ${l.label} = ${l.amount}`
      if (solvent) {
        // Enough to cover the bot's worst night: three Max 20x accounts, six boxes, rent and some overage.
        earn(s, 1000, 'Test: stand-in salary and revenue')
        act(s, sink, { type: 'clock/pause', paused: false }) // delivers the money event
      }
      check('summary')
      act(s, sink, { type: 'clock/nextDay' })
      check('morning')
      days++
    }
    expect(problem).toBe('')
    expect(seen.usageLimit).toBeGreaterThan(0)
    if (solvent) {
      expect(days).toBe(20)
      expect(s.ending).toBeNull()
      expect(seen.accountAdded).toBeGreaterThan(0)
      expect(seen.overageDays).toBeGreaterThan(0)
    } else {
      expect(s.ending?.kind).toBe('broke')
    }
  })
})
