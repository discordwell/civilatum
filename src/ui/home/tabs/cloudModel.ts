// What the Cloud tab shows: accounts, slots and tonight's bill. Pure, so it is unit-tested.
// Prices, caps, limits and the bill's labels all come from the compute and economy systems.
import { PLANS, SELF_ACCOUNTS } from '../../../content/plans'
import { UPGRADES } from '../../../content/upgrades'
import type { SelfAccountDef } from '../../../content/types'
import type { Account, GameState, PlanId, UpgradeDef } from '../../../sim/types'
import { CLOUD_LABEL, COMPUTE, OVERAGE_LABEL, SUBSCRIPTIONS_LABEL, agentSlots, planDef, planPrice, selfAccountLimit } from '../../../sim/systems/compute'
import { ECONOMY, RENT_LABEL } from '../../../sim/systems/economy'

export { COMPUTE, planPrice }
export const PLAN_IDS: PlanId[] = PLANS.map((p) => p.id)

export function planName(plan: PlanId): string {
  return planDef(plan)?.name ?? plan
}

/** A downgrade waiting for the morning reset: tonight you still pay for the plan you hold. */
export function pendingPlan(a: Account): PlanId | null {
  return a.pendingPlan ?? null
}

export interface BillLine {
  label: string
  amount: number
  kind: 'compute' | 'rent'
  /** Already taken during the day: overage is charged a whole dollar at a time as it runs. */
  paid?: number
}
export interface Bill {
  lines: BillLine[]
  /** What leaves the account at bedtime: every line less what it already paid. */
  total: number
  boxes: number // the count tonight's cloud line charges for: today's peak
  overage: number // spent today; most of it is already charged as it ran
}

/**
 * Tonight's bill so far, line for line as the night summary will print it: rent, then the compute system's lines
 * (only the ones it prints: subscriptions at the plans you hold today, cloud boxes at today's peak, overage, with
 * the whole dollars of it already charged marked paid).
 */
export function tonightsBill(s: GameState): Bill {
  const c = s.compute
  const lines: BillLine[] = [{ label: RENT_LABEL, amount: ECONOMY.rentPerDay, kind: 'rent' }]
  const subs = c.accounts.reduce((sum, a) => sum + planPrice(s, a.plan), 0)
  if (subs > 0) lines.push({ label: `${SUBSCRIPTIONS_LABEL} (${c.accounts.length})`, amount: subs, kind: 'compute' })
  const boxes = Math.max(c.cloudPeakToday, c.cloudBoxes)
  if (boxes > 0) lines.push({ label: `${CLOUD_LABEL} (peak ${boxes})`, amount: boxes * s.mods.cloudBoxCost, kind: 'compute' })
  if (c.overageSpentToday > 0) lines.push({ label: OVERAGE_LABEL, amount: c.overageSpentToday, kind: 'compute', paid: Math.floor(c.overageSpentToday) })
  return { lines, total: lines.reduce((sum, l) => sum + l.amount - (l.paid ?? 0), 0), boxes, overage: c.overageSpentToday }
}

export type UsageState = 'ok' | 'high' | 'spent' | 'suspended'

export function usageState(a: Account): UsageState {
  if (a.suspended) return 'suspended'
  if (a.used >= a.cap) return 'spent'
  if (a.cap > 0 && a.used / a.cap >= 0.75) return 'high'
  return 'ok'
}

export type AddAccount =
  | { kind: 'can'; mine: number; limit: number; next: SelfAccountDef; broke: boolean }
  | { kind: 'research'; mine: number; limit: number; next: UpgradeDef | null }
  | { kind: 'hallway'; mine: number }

/** Whether you can open another account of your own, and if not, what gets you one. */
export function addAccountState(s: GameState): AddAccount {
  const mine = s.compute.accounts.filter((a) => a.owner === 'self').length
  const limit = selfAccountLimit(s)
  if (mine < limit) {
    // The identity the compute system opens next: the first one you do not hold yet.
    const next = SELF_ACCOUNTS.find((d) => !s.compute.accounts.some((a) => a.label === d.label)) ?? SELF_ACCOUNTS[mine]!
    return { kind: 'can', mine, limit, next, broke: s.economy.money < 0 }
  }
  if (limit >= SELF_ACCOUNTS.length) return { kind: 'hallway', mine }
  const next =
    UPGRADES.filter((u) => !s.upgrades.owned.includes(u.id) && u.mods.some((m) => m.key === 'maxSelfAccounts')).sort((a, b) => a.tier - b.tier || a.cost - b.cost)[0] ?? null
  return { kind: 'research', mine, limit, next }
}

/** Past this many accounts of your own, the rest come from the hallway. */
export const SELF_ACCOUNT_CEILING = SELF_ACCOUNTS.length

export interface Slots {
  local: number
  cloud: number
  total: number
  running: number // agents that have a slot
  offline: number // agents without one
}

export function slots(s: GameState): Slots {
  const offline = s.agents.list.filter((a) => a.status === 'offline').length
  const total = agentSlots(s)
  return { local: total - s.compute.cloudBoxes, cloud: s.compute.cloudBoxes, total, running: s.agents.list.length - offline, offline }
}

/** "$4.25" for amounts that build up by the cent, like overage. */
export function fmtCents(n: number): string {
  return `${n < 0 ? '-' : ''}$${Math.abs(n).toFixed(2)}`
}
