// A day's till slip: what came in and went out, by kind, the zero lines left off, and the net. The night summary prints
// it, and the next bench's Yesterday shows the same lines from the same function, so the two agree line for line
// (play-w3d: the bench's Earned counted Gacha Gamblor's payouts and left out its bets, so it matched nothing).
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

export function dayReceipt(r: Receipts, day: number): DayReceipt {
  const L = DAY_RECEIPT.lines
  const all: ReceiptLine[] = [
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
    { label: L.tokens, amount: -r.spent.tokens },
    { label: L.credit, amount: 0, note: r.creditUsed > 0 ? fmtMoney(r.creditUsed) : undefined },
    { label: L.upgrades, amount: -r.spent.upgrades },
    { label: L.scams, amount: -(r.spent.scams ?? 0) },
  ]
  // The lines add up to the net: what came in and went out is every change to the balance. Credit moves no money.
  const net = r.closeBalance - r.openBalance
  const money = all.filter((l) => l.label !== L.credit)
  const whole = wholeDollars(
    money.map((l) => l.amount),
    Math.round(net),
  )
  money.forEach((l, i) => (l.amount = whole[i]!))
  const shown = (l: ReceiptLine, i: number): boolean =>
    i === 0 || l.amount !== 0 || (l.label === L.credit && l.note !== undefined)
  const lines = all.filter(shown)
  const footer = DAY_RECEIPT.footers[day % DAY_RECEIPT.footers.length]!
  return { lines, net, footer }
}

/** A receipt line's right side: its note alone when it moves no money (credit), else the note and the sum. */
export const amountOf = (l: ReceiptLine): string =>
  l.note && l.amount === 0 ? l.note : `${l.note ? `${l.note} ` : ''}${fmtMoney(l.amount)}`
