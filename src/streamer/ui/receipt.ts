// A day's till slip: what came in and went out, by kind, the zero lines left off, and the net. The night summary prints
// it.
import { AFTER_FOOTERS } from '../content/after'
import { DAY_RECEIPT } from '../content/screens'
import type { Receipts } from '../sim/systems/money/types'
import { fmtInt, fmtMoney } from './format'

export interface ReceiptLine {
  label: string
  amount: number // whole dollars
  note?: string
}

export interface DayReceipt {
  lines: ReceiptLine[]
  net: number
  footer: string
}

/**
 * Whole dollars that add up to the whole-dollar total (verify-shell-w3e-r2: each line rounded on its own came to $1
 * off NET): every amount rounded down, and the dollars still missing to the amounts with the largest remainders.
 */
function wholeDollars(amounts: readonly number[], total: number): number[] {
  const out = amounts.map(Math.floor)
  let missing = total - out.reduce((a, b) => a + b, 0)
  const byRemainder = amounts.map((_, i) => i).sort((i, j) => amounts[j]! - out[j]! - (amounts[i]! - out[i]!))
  for (const i of byRemainder) {
    if (missing <= 0) break
    out[i]!++
    missing--
  }
  return out
}

/** `bought`: what he bought for himself that day, each a line of its own. `copies`: how many of his game were sold, once it is out. */
export function dayReceipt(r: Receipts, day: number, bought: readonly ReceiptLine[] = [], copies?: number): DayReceipt {
  const L = DAY_RECEIPT.lines
  const sales: ReceiptLine = { label: L.sales, amount: r.income.sales ?? 0, note: copies === undefined ? undefined : DAY_RECEIPT.tipCount.replace('{n}', fmtInt(copies)) }
  const all: ReceiptLine[] = [
    ...(copies === undefined ? [] : [sales]), // what he lives on now
    { label: L.subs, amount: r.income.subs },
    {
      label: L.tips,
      amount: r.income.donations,
      note: r.donations > 0 ? DAY_RECEIPT.tipCount.replace('{n}', fmtInt(r.donations)) : undefined,
    },
    { label: L.gifts, amount: r.income.gifts },
    { label: L.sponsors, amount: r.income.sponsors },
    { label: L.payouts, amount: r.income.payouts },
    { label: L.gacha, amount: r.income.gacha - r.spent.gacha },
    { label: L.lamp, amount: r.income.lamp ?? 0 },
    // TOKENS is the whole token bill and PAID BY CREDIT the part a guest's or a mail's credit paid, so every line the
    // slip prints adds up to NET. Regression (verify-money-w3g-r1, -r2): TOKENS was the money part alone and the credit
    // a bare figure in the same column, which read as income NET left out ($10,200 of credit, lines -$12,058, NET
    // -$22,258).
    { label: L.tokens, amount: -(r.spent.tokens + r.creditUsed) },
    { label: L.credit, amount: r.creditUsed },
    { label: L.autoSpin, amount: -r.spent.autoSpin },
    { label: L.scams, amount: -(r.spent.scams ?? 0) },
    ...bought,
    // A price of another version, in a run from before it.
    { label: L.stuff, amount: -(r.spent.stuff ?? 0) - bought.reduce((a, x) => a + x.amount, 0) },
    { label: L.claude, amount: -(r.spent.claude ?? 0) },
    ...(copies === undefined ? [sales] : []),
  ]
  // The lines add up to the net: what came in and went out is every change to the balance.
  const net = r.closeBalance - r.openBalance
  const whole = wholeDollars(
    all.map((l) => l.amount),
    Math.round(net),
  )
  all.forEach((l, i) => (l.amount = whole[i]!))
  const lines = all.filter((l, i) => i === 0 || l.amount !== 0)
  const footers = copies === undefined ? DAY_RECEIPT.footers : AFTER_FOOTERS
  const footer = footers[day % footers.length]!
  return { lines, net, footer }
}
