import { describe, expect, it } from 'vitest'
import { createGame, dispatch, step } from '../../core'
import { viewTripSec } from '../../world'
import { TICK_SEC } from '../../types'
import type { GameEvent, GameState, View } from '../../types'
import { makeAgent } from '../agents'
import { charge, earn } from '../economy'
import { agentSlots, assignAccount, burnUsage, drawUsage, planDef, usageLeft } from '.'
import { sleepNow } from '../../testkit'

const DESK_TO_BED = viewTripSec('work', 'home') // the walk across the room, and the sit

function run(s: GameState, seconds: number): void {
  for (let i = 0; i < Math.round(seconds / TICK_SEC); i++) step(s, TICK_SEC)
}
function newDay(seed = 1): GameState {
  const s = createGame(seed)
  dispatch(s, { type: 'clock/startDay' })
  return s
}
function lookAt(s: GameState, view: View): void {
  dispatch(s, { type: 'player/look', view })
  run(s, DESK_TO_BED + 0.1) // the walk
}
/** Go to bed now, then wake up and start the next day. */
function sleepThroughNight(s: GameState): void {
  sleepNow(s)
  dispatch(s, { type: 'clock/nextDay' })
  dispatch(s, { type: 'clock/startDay' })
}
const PRO = planDef('pro')
const MAX5 = planDef('max5')
const MAX20 = planDef('max20')
const moneyLine = (s: GameState, label: RegExp) => s.summary?.money.find((l) => label.test(l.label))
const events = (s: GameState, type: GameEvent['type']) => s.outbox.filter((e) => e.type === type)

describe('accounts', () => {
  it('starts you on one Pro account of your own and opens more only as research allows', () => {
    const s = newDay()
    lookAt(s, 'home')
    expect(s.compute.accounts).toHaveLength(1)
    expect(s.compute.accounts[0]).toMatchObject({ owner: 'self', plan: 'pro', cap: PRO.cap, used: 0 })
    expect(s.compute.accounts[0]!.label).toMatch(/^MAIN/)

    dispatch(s, { type: 'compute/addAccount' })
    expect(s.compute.accounts).toHaveLength(1) // maxSelfAccounts starts at 1

    s.mods.maxSelfAccounts = 3 // research: second email, LLC
    for (let i = 0; i < 4; i++) dispatch(s, { type: 'compute/addAccount' })
    expect(s.compute.accounts.map((a) => a.label.split(' ')[0])).toEqual(['MAIN', 'ALT', 'BURNER'])
    expect(s.compute.accounts.every((a) => a.note && a.note.length > 0)).toBe(true)
    expect(events(s, 'accountAdded')).toHaveLength(2)
  })

  it('stops at three accounts of your own however much research raises the limit', () => {
    const s = newDay()
    lookAt(s, 'home')
    s.mods.maxSelfAccounts = 9
    for (let i = 0; i < 5; i++) dispatch(s, { type: 'compute/addAccount' })
    expect(s.compute.accounts.filter((a) => a.owner === 'self')).toHaveLength(3)
  })

  it('needs your hands on the home laptop', () => {
    const s = newDay()
    s.mods.maxSelfAccounts = 3
    dispatch(s, { type: 'compute/addAccount' }) // still looking at the work laptop
    dispatch(s, { type: 'compute/rentCloud', boxes: 2 })
    expect(s.compute.accounts).toHaveLength(1)
    expect(s.compute.cloudBoxes).toBe(0)
  })
})

describe('usage', () => {
  it('runs an agent on its account until the account is spent, then refills each morning', () => {
    const s = newDay()
    const agent = makeAgent(s)
    expect(drawUsage(s, agent, 100)).toBe(true)
    expect(usageLeft(s)).toBe(PRO.cap - 100)
    expect(drawUsage(s, agent, PRO.cap - 100)).toBe(true)
    expect(drawUsage(s, agent, 1)).toBe(false)
    run(s, TICK_SEC)
    expect(events(s, 'usageLimit')).toEqual([{ type: 'usageLimit', accountId: s.compute.accounts[0]!.id }])

    sleepThroughNight(s)
    expect(usageLeft(s)).toBe(PRO.cap)
    expect(drawUsage(s, agent, 1)).toBe(true)
  })

  it('lets an off-the-rails agent waste usage, which can spend the account', () => {
    const s = newDay()
    const acct = s.compute.accounts[0]!
    burnUsage(s, acct.id, 500)
    expect(acct.used).toBe(acct.cap)
    run(s, TICK_SEC)
    expect(events(s, 'usageLimit')).toHaveLength(1)
  })

  it('keeps a spent agent going on overage at $0.25 a unit, billed as it goes', () => {
    const s = newDay()
    const agent = makeAgent(s)
    drawUsage(s, agent, PRO.cap)
    lookAt(s, 'home')
    dispatch(s, { type: 'compute/setOverage', on: true })
    const before = s.economy.money
    expect(drawUsage(s, agent, 40)).toBe(true)
    expect(s.economy.money).toBe(before - 10)
    expect(s.compute.overageSpentToday).toBe(10)

    sleepNow(s)
    expect(moneyLine(s, /overage/i)?.amount).toBe(-10)
  })

  it('switches a spent agent to an account with usage left before paying overage, once researched', () => {
    const s = newDay()
    lookAt(s, 'home')
    s.mods.maxSelfAccounts = 2
    dispatch(s, { type: 'compute/addAccount' })
    dispatch(s, { type: 'compute/setOverage', on: true })
    const [first, second] = s.compute.accounts
    const agent = makeAgent(s)
    agent.accountId = first!.id
    burnUsage(s, first!.id, first!.cap)

    s.mods.autoSwitchAccounts = true
    const before = s.economy.money
    expect(drawUsage(s, agent, 10)).toBe(true)
    expect(agent.accountId).toBe(second!.id)
    expect(second!.used).toBe(10)
    expect(s.economy.money).toBe(before)
  })

  it('leaves a spent agent limited without overage until you switch its account', () => {
    const s = newDay()
    lookAt(s, 'home')
    s.mods.maxSelfAccounts = 2
    dispatch(s, { type: 'compute/addAccount' })
    const [first, second] = s.compute.accounts
    const agent = makeAgent(s)
    agent.accountId = first!.id
    burnUsage(s, first!.id, first!.cap)
    expect(drawUsage(s, agent, 1)).toBe(false)
    expect(assignAccount(s, agent)).toBe(true) // the switch-account button
    expect(agent.accountId).toBe(second!.id)
    expect(drawUsage(s, agent, 1)).toBe(true)
  })
})

describe('money below zero', () => {
  it('suspends every account until you are back in the black', () => {
    const s = newDay()
    const agent = makeAgent(s)
    drawUsage(s, agent, PRO.cap)
    lookAt(s, 'home')
    dispatch(s, { type: 'compute/setOverage', on: true })
    charge(s, s.economy.money - 3, 'Test: a bad week')
    expect(drawUsage(s, agent, 40)).toBe(true) // $10 of overage takes you to -$7
    expect(s.economy.money).toBe(-7)
    expect(s.compute.accounts.every((a) => a.suspended)).toBe(true)
    expect(usageLeft(s)).toBe(0)
    expect(drawUsage(s, agent, 1)).toBe(false) // overage is declined too

    charge(s, 2000, 'Test: a worse week') // deep enough that a day's salary will not cover it
    sleepThroughNight(s)
    expect(s.compute.accounts[0]!.used).toBe(0) // usage resets in the morning...
    expect(drawUsage(s, agent, 1)).toBe(false) // ...but you are still in the red

    earn(s, 5000, 'Test: a windfall')
    run(s, TICK_SEC)
    expect(s.compute.accounts.every((a) => !a.suspended)).toBe(true)
    expect(drawUsage(s, agent, 1)).toBe(true)
  })

  it('declines new accounts, plan upgrades and more cloud boxes while you are in the red', () => {
    const s = newDay()
    lookAt(s, 'home')
    s.mods.maxSelfAccounts = 2
    charge(s, s.economy.money + 50, 'Test: a bad week')
    run(s, TICK_SEC)
    const acct = s.compute.accounts[0]!
    dispatch(s, { type: 'compute/addAccount' })
    dispatch(s, { type: 'compute/setPlan', accountId: acct.id, plan: 'max5' })
    dispatch(s, { type: 'compute/rentCloud', boxes: 1 })
    expect(s.compute.accounts).toHaveLength(1)
    expect(acct.plan).toBe('pro')
    expect(s.compute.cloudBoxes).toBe(0)
  })
})

describe('day-end bills', () => {
  it('bills every subscription and cloud box as summary money lines', () => {
    const s = newDay()
    lookAt(s, 'home')
    s.mods.maxSelfAccounts = 2
    dispatch(s, { type: 'compute/addAccount' })
    dispatch(s, { type: 'compute/setPlan', accountId: s.compute.accounts[1]!.id, plan: 'max5' })
    dispatch(s, { type: 'compute/rentCloud', boxes: 2 })
    sleepNow(s)

    const subs = -(PRO.pricePerDay + MAX5.pricePerDay)
    expect(moneyLine(s, /subscriptions/i)?.amount).toBe(subs)
    expect(moneyLine(s, /cloud/i)?.amount).toBe(-60)
    expect(s.economy.ledger).toEqual(expect.arrayContaining([
      { label: 'Claude subscriptions', amount: subs },
      { label: 'Cloud boxes', amount: -60 },
    ]))
  })

  it('applies research discounts to subscriptions and cloud boxes', () => {
    const s = newDay()
    lookAt(s, 'home')
    dispatch(s, { type: 'compute/rentCloud', boxes: 1 })
    s.mods.planDiscount = 0.8
    s.mods.cloudBoxCost = 20
    sleepNow(s)
    expect(moneyLine(s, /subscriptions/i)?.amount).toBeCloseTo(-4)
    expect(moneyLine(s, /cloud/i)?.amount).toBe(-20)
  })

  it('bills cloud boxes for the peak count of the day, and keeps them rented', () => {
    const s = newDay()
    lookAt(s, 'home')
    dispatch(s, { type: 'compute/rentCloud', boxes: 3 })
    expect(agentSlots(s)).toBe(s.mods.localSlots + 3)
    dispatch(s, { type: 'compute/rentCloud', boxes: 1 })
    expect(agentSlots(s)).toBe(s.mods.localSlots + 1)
    sleepNow(s)
    expect(moneyLine(s, /cloud/i)?.amount).toBe(-90)

    dispatch(s, { type: 'clock/nextDay' })
    dispatch(s, { type: 'clock/startDay' })
    expect(s.compute.cloudBoxes).toBe(1)
    sleepNow(s)
    expect(moneyLine(s, /cloud/i)?.amount).toBe(-30)
  })

  it('upgrades a plan at once but holds a downgrade until the morning', () => {
    const s = newDay()
    lookAt(s, 'home')
    const acct = s.compute.accounts[0]!
    dispatch(s, { type: 'compute/setPlan', accountId: acct.id, plan: 'max20' })
    expect(acct).toMatchObject({ plan: 'max20', cap: MAX20.cap })

    dispatch(s, { type: 'compute/setPlan', accountId: acct.id, plan: 'pro' })
    expect(acct).toMatchObject({ plan: 'max20', cap: MAX20.cap }) // no dodging tonight's bill
    sleepNow(s)
    expect(moneyLine(s, /subscriptions/i)?.amount).toBe(-MAX20.pricePerDay)

    dispatch(s, { type: 'clock/nextDay' })
    expect(acct).toMatchObject({ plan: 'pro', cap: PRO.cap })
    dispatch(s, { type: 'clock/startDay' })
    sleepNow(s)
    expect(moneyLine(s, /subscriptions/i)?.amount).toBe(-PRO.pricePerDay)
  })
})
