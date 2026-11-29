// Numbers the end-of-day report derives for display: the receipt's rows and running balance, and how far the tier
// bar moved today. Pure, so they are unit-tested.
import { FOODS } from '../../content/food'
import { TIERS } from '../../content/tiers'
import { FOOD_LABEL } from '../../sim/systems/economy'
import type { LedgerEntry, SummaryLine } from '../../sim/types'

export interface LedgerRow {
  label: string
  amount: number
  balance: number // after this row
  tone: SummaryLine['tone']
}

const priced = (l: SummaryLine): l is SummaryLine & { amount: number } => typeof l.amount === 'number' && Number.isFinite(l.amount)
const sum = (xs: readonly { amount: number }[]): number => xs.reduce((t, x) => t + x.amount, 0)

/** Food bought today: the economy writes it to the ledger as "<how>: <food name>" and sums it as one summary line. */
const isFood = (e: LedgerEntry): boolean => FOODS.some((f) => e.label.endsWith(`: ${f.name}`))

/** Does one of the summary's lines already account for this ledger entry? */
function covered(e: LedgerEntry, lines: readonly SummaryLine[]): boolean {
  return lines.some((l) => l.label === e.label || l.label.startsWith(`${e.label} (`) || (l.label === FOOD_LABEL && isFood(e)))
}

/**
 * The night's receipt, from the sim's own records. The economy's ledger holds every dollar that moved today, so
 * the day opened at `closing` minus its total. The rows are the summary's money lines, then each ledger entry the
 * summary leaves out (research bought during the day, a neighbour's price, an agent's mess), then one line for any
 * difference still left, so the column always runs from the true opening balance to `closing`.
 */
export function ledgerRows(lines: readonly SummaryLine[], ledger: readonly LedgerEntry[], closing: number): { opening: number; rows: LedgerRow[] } {
  const opening = closing - sum(ledger)
  const items: Omit<LedgerRow, 'balance'>[] = lines.filter(priced).map((l) => ({ label: l.label, amount: l.amount, tone: l.tone }))
  for (const e of ledger) if (!covered(e, lines) && Math.abs(e.amount) >= 0.005) items.push({ label: e.label, amount: e.amount, tone: e.amount > 0 ? 'good' : 'neutral' })
  const rest = closing - opening - sum(items)
  if (Math.abs(rest) >= 0.5) items.push({ label: rest > 0 ? 'Other income' : 'Other spending', amount: rest, tone: 'neutral' })
  let balance = opening
  const rows = items.map((r) => {
    balance += r.amount
    return { ...r, balance }
  })
  return { opening, rows }
}

/** Position on the tier bar: whole tiers done plus the share of the current one. */
export function tierPosition(tier: number, progress: number): number {
  const t = Math.max(0, Math.min(TIERS.length - 1, tier))
  const need = TIERS[t]!.need
  return need > 0 ? t + Math.min(1, Math.max(0, progress / need)) : t
}

/** Where the tier bar stood before today's `gained` units, walking back across tiers reached today. */
export function tierPositionBefore(tier: number, progress: number, gained: number): number {
  let t = Math.max(0, Math.min(TIERS.length - 1, tier))
  let p = Math.max(0, progress)
  let left = Math.max(0, gained)
  while (left > 0) {
    if (left <= p) {
      p -= left
      left = 0
    } else {
      left -= p
      if (t === 0) {
        p = 0
        break
      }
      t -= 1
      p = TIERS[t]!.need
    }
  }
  return tierPosition(t, p)
}

/** "89 of 90": progress toward a tier, never rounded up to look finished. */
export function progressUnits(progress: number): string {
  return Math.max(0, Math.floor(progress + 1e-6)).toLocaleString('en-US')
}

/** Whole percent toward the next tier, never rounded up to 100 before the tier lands. */
export function progressPct(progress: number, need: number): number {
  return need > 0 ? Math.min(100, Math.max(0, Math.floor((progress / need) * 100 + 1e-6))) : 100
}
