// The money system: income from subs and donations as the stream runs, one charge() for every spend, and the day's
// receipts. Money never goes below 0: whatever the balance cannot cover is refused (economy.md).
import { chancePerSec, pickWeighted } from '../../rng'
import type { GameState, System } from '../../types'
import { emit } from '../../util'
import { AGENTS } from '../agents/tuning'
import { interestTarget, viewerTarget } from '../audience'
import { CLOCK } from '../clock/tuning'
import { MONEY } from './tuning'
import type { IncomeKind, Receipts, SpendKind } from './types'

export { MONEY }

function freshReceipts(balance: number): Receipts {
  return {
    openBalance: balance,
    closeBalance: balance,
    income: { sales: 0, subs: 0, donations: 0, gifts: 0, payouts: 0, sponsors: 0, gacha: 0, lamp: 0 },
    spent: { tokens: 0, gacha: 0, autoSpin: 0, scams: 0, stuff: 0, claude: 0 },
    creditUsed: 0,
    donations: 0,
    biggestDonation: 0,
  }
}

export const moneySystem: System = {
  id: 'money',
  init(s) {
    s.money = {
      balance: MONEY.startMoney,
      credit: 0,
      rate: { in: 0, out: 0 },
      flow: { in: 0, out: 0 },
      today: freshReceipts(MONEY.startMoney),
      yesterday: null,
      earned: 0,
      spent: 0,
      tokens: 0,
    }
  },
  onDayStart(s) {
    const m = s.money
    if (s.clock.day > 1) m.yesterday = m.today
    m.today = freshReceipts(m.balance)
  },
  onGoLive(s) {
    s.money.rate = { in: 0, out: 0 }
    s.money.flow = { in: 0, out: 0 }
  },
  // Runs after the audience, so income reads this tick's viewers and interest. At interest 0 both stop.
  tick(s, dt) {
    const m = s.money
    const { viewers, interest } = s.audience
    earn(s, (viewers / 1000) * MONEY.subPer1k * (interest / 100) ** MONEY.subPower * dt, 'subs')
    const tips = s.audience.inputs.guests ? MONEY.guestTips : 1
    const donoRate = tips * MONEY.donoPer50k * (viewers / 50_000) * (interest / 100) ** MONEY.donoPower
    if (chancePerSec(s, donoRate, dt)) {
      const amount = pickWeighted(s, MONEY.donoSizes, MONEY.donoWeights)
      m.today.donations++
      m.today.biggestDonation = Math.max(m.today.biggestDonation, amount)
      earn(s, amount, 'donations')
    }
    const k = Math.min(1, dt / MONEY.rateTauSec)
    m.rate.in += (m.flow.in / dt - m.rate.in) * k
    m.rate.out += (m.flow.out / dt - m.rate.out) * k
    m.flow = { in: 0, out: 0 }
  },
  // Gifted credit is for the stream it came in: overnight it is gone (economy.md).
  onDayEnd(s) {
    s.money.credit = 0
    s.money.today.closeBalance = s.money.balance
  },
}

/** Money comes in. Sums that arrive at once (not the steady subs) are an event the UI can ding. */
export function earn(s: GameState, amount: number, kind: IncomeKind): void {
  if (!(amount > 0)) return
  const m = s.money
  m.balance += amount
  m.today.income[kind] += amount
  m.earned += amount
  m.flow.in += amount
  if (kind !== 'subs' && kind !== 'sales') emit(s, { type: 'money/in', kind, amount })
}

/** Whether charge() would take this. */
export function canAfford(s: GameState, amount: number, kind: SpendKind): boolean {
  return s.money.balance + (kind === 'tokens' ? s.money.credit : 0) >= amount
}

/**
 * The one way to spend. Tokens take gifted credit first, then money; anything else takes money. What the balance
 * cannot cover is refused whole: nothing is charged and it returns false.
 */
export function charge(s: GameState, amount: number, kind: SpendKind): boolean {
  if (!(amount >= 0)) throw new Error(`charge of ${amount}`)
  if (amount === 0) return true
  const m = s.money
  if (!canAfford(s, amount, kind)) {
    emit(s, { type: 'money/refused', kind, amount })
    return false
  }
  const credit = kind === 'tokens' ? Math.min(m.credit, amount) : 0
  const cash = amount - credit
  m.credit -= credit
  m.balance = Math.max(0, m.balance - cash)
  m.today.spent[kind] += cash
  m.today.creditUsed += credit
  m.spent += cash
  if (kind === 'tokens') m.tokens += amount
  // The rate is what keeps going out, tokens and balls: Auto-Spin's price in it read "Burned in 0:01".
  if (kind === 'tokens' || kind === 'gacha') m.flow.out += cash
  emit(s, { type: 'money/out', kind, amount, credit })
  return true
}

/** Gifted tokens (the guests, a promotional email): spent on tokens before money, and gone when the stream ends. */
export function giftCredit(s: GameState, amount: number): void {
  if (amount > 0) s.money.credit += amount
}

/** What a day earned outside Gacha Gamblor's own payouts: subs, donations, gifts and mail. */
export const earnedOf = (r: Receipts): number =>
  (r.income.sales ?? 0) + r.income.subs + r.income.donations + r.income.gifts + r.income.payouts + r.income.sponsors

/** Income a live second, Gacha Gamblor's payouts left out: today's so far, or yesterday's before a minute is in. */
export function incomeRate(s: GameState): number {
  if (s.clock.phase === 'live' && s.clock.sec >= 60) return earnedOf(s.money.today) / s.clock.sec
  return s.money.yesterday ? earnedOf(s.money.yesterday) / CLOCK.liveSec : 0
}

/** Broke: under the smallest Gacha bet. */
export const isBroke = (s: GameState): boolean => s.money.balance < MONEY.brokeUnder

/** A donation's mean size: MONEY.donoSizes at their shares. */
const meanDonation = (): number => MONEY.donoSizes.reduce((a, x, i) => a + x * MONEY.donoWeights[i]!, 0)

/** What subs and donations bring a live second, on average, at these viewers and this interest (the tick's rates). */
export const incomeAt = (viewers: number, interest: number): number =>
  (viewers / 1000) * MONEY.subPer1k * (interest / 100) ** MONEY.subPower +
  MONEY.donoPer50k * (viewers / 50_000) * (interest / 100) ** MONEY.donoPower * meanDonation()

/**
 * The critical audience: the fans from which an ordinary stream's income pays for agent time again. An ordinary stream
 * is entertainment S of 1 (interest interestTarget(1), 60), with viewers where that interest settles them; agent time
 * is one terminal at work in Regular (AGENTS.costPerSec). Under it, a stream's income buys only a share of that: coding
 * goes on, slowly. A little under a new channel's 40,000 (AUDIENCE.startFans). (user, 2026-12-19) "you do have to play deadwatch to build up a critical
 * audience again. but you can do that"
 */
export function criticalFans(): number {
  const interest = interestTarget(1)
  const perFan = incomeAt(viewerTarget(1, interest), interest)
  return AGENTS.costPerSec / perFan
}
