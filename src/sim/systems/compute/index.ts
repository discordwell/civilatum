// Compute: Claude accounts, their daily usage, overage, cloud boxes, and the bills they run up.
// See docs/DESIGN.md, "Compute and accounts".
import type { Account, Agent, DaySummary, GameState, PlanId, System } from '../../types'
import { PLANS, SELF_ACCOUNTS } from '../../../content/plans'
import { TIERS } from '../../../content/tiers'
import { canUse, emit, fmtMoney, toast } from '../../util'
import { charge } from '../economy'

// Balance knobs that no upgrade touches. Upgrade-driven ones live in state.mods.
export const COMPUTE = {
  overagePerUnit: 0.25, // dollars per usage unit once an agent's account is spent
  maxCloudBoxes: 6,
  startPlan: 'pro' as PlanId,
}

export const SUBSCRIPTIONS_LABEL = 'Claude subscriptions'
export const CLOUD_LABEL = 'Cloud boxes'
export const OVERAGE_LABEL = 'API overage'

export function planDef(id: PlanId) {
  return PLANS.find((p) => p.id === id)!
}

/** What a plan costs per day after research discounts. */
export function planPrice(s: GameState, id: PlanId): number {
  return planDef(id).pricePerDay * s.mods.planDiscount
}

/** How many agents can run at once: your laptop plus rented cloud boxes. */
export function agentSlots(s: GameState): number {
  return s.mods.localSlots + s.compute.cloudBoxes
}

/** Usage one working agent burns per second: the model's (mods.usagePerOutput) times the tier's (content/tiers.ts
 * usageMult: the bigger the codebase, the more every run reads). */
export function usagePerSec(s: GameState): number {
  return s.mods.usagePerOutput * (TIERS[s.project.tier]?.usageMult ?? 1)
}

export function usageLeft(s: GameState): number {
  return s.compute.accounts.reduce((sum, a) => sum + (a.suspended ? 0 : Math.max(0, a.cap - a.used)), 0)
}
export function usageCap(s: GameState): number {
  return s.compute.accounts.reduce((sum, a) => sum + (a.suspended ? 0 : a.cap), 0)
}

/** How many accounts of your own you may hold: research raises it, the list of your identities caps it. */
export function selfAccountLimit(s: GameState): number {
  return Math.min(Math.floor(s.mods.maxSelfAccounts), SELF_ACCOUNTS.length)
}

const findAccount = (s: GameState, id: string | null): Account | undefined => s.compute.accounts.find((a) => a.id === id)
const hasUsage = (a: Account | undefined): a is Account => !!a && !a.suspended && a.used < a.cap

/** Put the agent on an account that has usage left: its own if it still has some, else the fullest one.
 * False when none has. */
export function assignAccount(s: GameState, agent: Agent): boolean {
  if (hasUsage(findAccount(s, agent.accountId))) return true
  let best: Account | undefined
  for (const a of s.compute.accounts) if (hasUsage(a) && (!best || a.cap - a.used > best.cap - best.used)) best = a
  if (best) agent.accountId = best.id
  return !!best
}

/** Burn `units` of usage for a working agent. Draws from its account; when that is spent, moves it to another
 * account (mods.autoSwitchAccounts), else pays overage. False when none of those works: the agent is limited. */
export function drawUsage(s: GameState, agent: Agent, units: number): boolean {
  if (!(units > 0)) return true // nothing to draw (and a NaN must not reach acct.used)
  let acct = findAccount(s, agent.accountId)
  if (!hasUsage(acct) && s.mods.autoSwitchAccounts && assignAccount(s, agent)) acct = findAccount(s, agent.accountId)
  if (hasUsage(acct)) {
    useUp(s, acct, units)
    return true
  }
  if (s.compute.overage && s.economy.money >= 0) {
    payOverage(s, units)
    return true
  }
  return false
}

/** Waste `units` of usage on an account (an off-the-rails agent burned it). */
export function burnUsage(s: GameState, accountId: string | null, units: number): void {
  const acct = findAccount(s, accountId)
  if (acct && units > 0) useUp(s, acct, units)
}

function useUp(s: GameState, acct: Account, units: number): void {
  const wasSpent = acct.used >= acct.cap
  acct.used = Math.min(acct.cap, acct.used + units)
  if (!wasSpent && acct.used >= acct.cap) {
    emit(s, { type: 'usageLimit', accountId: acct.id })
    toast(s, `${acct.label} hit its usage limit. Resets 9:00 AM.`, 'bad', 'home')
  }
}

// Overage lands in whole dollars as it accrues; the last fraction settles at day end.
function payOverage(s: GameState, units: number): void {
  const c = s.compute
  const before = c.overageSpentToday
  c.overageSpentToday += units * COMPUTE.overagePerUnit
  const whole = Math.floor(c.overageSpentToday) - Math.floor(before)
  if (whole > 0) {
    charge(s, whole, OVERAGE_LABEL)
    syncSuspension(s)
  }
}

/**
 * A neighbor opened an account for you (`owner` is their id), or you opened one ('self'). Raises accountAdded;
 * the caller writes the toast. Only 'self' accounts count toward mods.maxSelfAccounts. Every account is billed
 * at its plan price at day end.
 */
export function addAccount(s: GameState, owner: string, label: string, plan: PlanId = 'pro', note?: string): Account {
  const acct = openAccount(s, owner, label, plan, note)
  emit(s, { type: 'accountAdded', accountId: acct.id })
  return acct
}

function openAccount(s: GameState, owner: string, label: string, plan: PlanId, note?: string): Account {
  const acct: Account = { id: `acct${s.compute.nextAccountId++}`, label, owner, plan, used: 0, cap: planDef(plan).cap, suspended: s.economy.money < 0 }
  if (note) acct.note = note
  s.compute.accounts.push(acct)
  return acct
}

/** An account is gone. Raises accountLost; the agents on it move to another account when that event lands. */
export function removeAccount(s: GameState, accountId: string): void {
  if (!findAccount(s, accountId)) return
  s.compute.accounts = s.compute.accounts.filter((a) => a.id !== accountId)
  emit(s, { type: 'accountLost', accountId })
}

/** Every account is suspended exactly while money is below zero. */
function syncSuspension(s: GameState): void {
  const unpaid = s.economy.money < 0
  let changed = false
  for (const a of s.compute.accounts) {
    if (a.suspended === unpaid) continue
    a.suspended = unpaid
    changed = true
  }
  if (!changed) return
  if (unpaid) toast(s, 'Card declined. Every Claude account is suspended until you are out of the red.', 'bad', 'home')
  else toast(s, 'Payment cleared. Your Claude accounts are back.', 'good', 'home')
}

// ---------- player actions ----------

function openSelfAccount(s: GameState): void {
  const mine = s.compute.accounts.filter((a) => a.owner === 'self')
  if (mine.length >= selfAccountLimit(s)) {
    const hint = mine.length >= SELF_ACCOUNTS.length ? 'You are out of identities. Try the hallway.' : 'Research another identity first.'
    toast(s, `No more accounts of your own. ${hint}`, 'info', 'home')
    return
  }
  if (s.economy.money < 0) {
    toast(s, 'Card declined. Get out of the red first.', 'bad', 'home')
    return
  }
  const def = SELF_ACCOUNTS.find((d) => !s.compute.accounts.some((a) => a.label === d.label)) ?? SELF_ACCOUNTS[mine.length]!
  const acct = addAccount(s, 'self', def.label, COMPUTE.startPlan, def.note)
  toast(s, `New account: ${acct.label}. ${planDef(acct.plan).name}, ${fmtMoney(planPrice(s, acct.plan))}/day.`, 'good', 'home')
}

/** Upgrades land now (more usage today). Downgrades wait for the morning reset, so tonight's bill is for the
 * biggest plan you held today. Choosing the current plan cancels a pending downgrade. */
function setPlan(s: GameState, accountId: string, plan: PlanId): void {
  const acct = findAccount(s, accountId)
  if (!acct || !PLANS.some((p) => p.id === plan)) return
  const def = planDef(plan)
  if (plan === acct.plan) {
    if (acct.pendingPlan) {
      delete acct.pendingPlan
      toast(s, `${acct.label} stays on ${def.name}.`, 'info', 'home')
    }
    return
  }
  if (def.pricePerDay < planDef(acct.plan).pricePerDay) {
    acct.pendingPlan = plan
    toast(s, `${acct.label} drops to ${def.name} tomorrow morning.`, 'info', 'home')
    return
  }
  if (s.economy.money < 0) {
    toast(s, 'Card declined. Get out of the red first.', 'bad', 'home')
    return
  }
  acct.plan = plan
  acct.cap = def.cap
  delete acct.pendingPlan
  toast(s, `${acct.label} is on ${def.name}: ${def.cap} usage a day, ${fmtMoney(planPrice(s, plan))}/day.`, 'good', 'home')
}

function rentCloud(s: GameState, boxes: number): void {
  if (!Number.isFinite(boxes)) return
  const c = s.compute
  const n = Math.max(0, Math.min(COMPUTE.maxCloudBoxes, Math.floor(boxes)))
  if (n === c.cloudBoxes) return
  if (n > c.cloudBoxes && s.economy.money < 0) {
    toast(s, 'Card declined. The cloud does not rent to people in the red.', 'bad', 'home')
    return
  }
  c.cloudBoxes = n
  c.cloudPeakToday = Math.max(c.cloudPeakToday, n)
  const bill = fmtMoney(c.cloudPeakToday * s.mods.cloudBoxCost)
  toast(s, `${n} cloud box${n === 1 ? '' : 'es'} rented. Tonight's bill: ${bill} (today's peak).`, 'info', 'home')
}

function setOverage(s: GameState, on: boolean): void {
  if (s.compute.overage === on) return
  s.compute.overage = on
  if (on) toast(s, `Overage on: spent agents keep going at ${fmtMoney(COMPUTE.overagePerUnit * 100)} per 100 usage.`, 'info', 'home')
  else toast(s, 'Overage off. Spent agents will stop.', 'info', 'home')
}

// ---------- day end ----------

function billDay(s: GameState, summary: DaySummary): void {
  const c = s.compute
  const rest = c.overageSpentToday - Math.floor(c.overageSpentToday)
  if (rest > 1e-9) charge(s, rest, OVERAGE_LABEL)

  const subs = c.accounts.reduce((sum, a) => sum + planPrice(s, a.plan), 0)
  if (subs > 0) {
    charge(s, subs, SUBSCRIPTIONS_LABEL)
    summary.money.push({ label: `${SUBSCRIPTIONS_LABEL} (${c.accounts.length})`, amount: -subs, tone: 'neutral' })
  }
  const boxes = Math.max(c.cloudPeakToday, c.cloudBoxes)
  if (boxes > 0) {
    const cost = boxes * s.mods.cloudBoxCost
    charge(s, cost, CLOUD_LABEL)
    summary.money.push({ label: `${CLOUD_LABEL} (peak ${boxes})`, amount: -cost, tone: 'neutral' })
  }
  if (c.overageSpentToday > 0) summary.money.push({ label: OVERAGE_LABEL, amount: -c.overageSpentToday, tone: 'bad' })
}

function morningReset(s: GameState): void {
  const c = s.compute
  for (const a of c.accounts) {
    if (a.pendingPlan) {
      a.plan = a.pendingPlan
      delete a.pendingPlan
    }
    a.cap = planDef(a.plan).cap
    a.used = 0
  }
  c.overageSpentToday = 0
  c.cloudPeakToday = c.cloudBoxes
}

export const computeSystem: System = {
  id: 'compute',
  init(s) {
    s.compute = { accounts: [], cloudBoxes: 0, cloudPeakToday: 0, overage: false, overageSpentToday: 0, nextAccountId: 1 }
    const first = SELF_ACCOUNTS[0]!
    openAccount(s, 'self', first.label, COMPUTE.startPlan, first.note) // the one you start with: no event
  },
  onDayStart: morningReset,
  tick(s) {
    syncSuspension(s)
  },
  handle(s, a) {
    switch (a.type) {
      case 'compute/addAccount':
        if (canUse(s, 'home')) openSelfAccount(s)
        return true
      case 'compute/setPlan':
        if (canUse(s, 'home')) setPlan(s, a.accountId, a.plan)
        return true
      case 'compute/rentCloud':
        if (canUse(s, 'home')) rentCloud(s, a.boxes)
        return true
      case 'compute/setOverage':
        if (canUse(s, 'home')) setOverage(s, a.on)
        return true
      default:
        return false
    }
  },
  onEvent(s, ev) {
    if (ev.type === 'money') syncSuspension(s)
  },
  onDayEnd: billDay,
}
