// A day's till slip: its lines, as printed, add up to its NET as printed.
import { describe, expect, it } from 'vitest'
import { PROFILES, makeBot, playDay } from '../sim/bot'
import { createGame, dispatch } from '../sim/core'
import type { Receipts } from '../sim/systems/money/types'
import { amountOf, dayReceipt } from './receipt'
import type { DayReceipt } from './receipt'
import { DAY_RECEIPT } from '../content/screens'

/** The slip's dollars as the player reads them: each line's, and NET's. */
function printed(r: DayReceipt): { lines: number; net: number } {
  const dollars = (text: string): number => Number(text.replace(/[^\d−-]/g, '').replace('−', '-'))
  const lines = r.lines.filter((l) => l.amount !== 0).reduce((a, l) => a + dollars(amountOf(l).split(' ').at(-1)!), 0)
  return { lines, net: Math.round(r.net) }
}

describe('a day\'s receipt', () => {
  // Regression (verify-shell-w3e-r2, 2026-12-17): SUBS $289, TIPS $35, GACHA NET −$3,776 and TOKENS −$194 came to
  // −$3,646 under a NET of −$3,645: each line was rounded on its own.
  it('prints lines that add up to its NET, the cents of every line counted', () => {
    const r: Receipts = {
      openBalance: 10_000,
      closeBalance: 10_000 - 3645.2,
      income: { subs: 289.4, donations: 35.4, gifts: 0, payouts: 0, sponsors: 0, gacha: 1000 },
      spent: { tokens: 194.4, gacha: 4775.6, upgrades: 0, scams: 0 },
      creditUsed: 0,
      donations: 2,
      biggestDonation: 20,
    }
    const slip = dayReceipt(r, 2)
    expect(printed(slip)).toEqual({ lines: -3645, net: -3645 })
    for (const l of slip.lines) expect(Math.abs(l.amount - Math.round(l.amount))).toBe(0)
    // Regression (play-first10): "TIPS ×2" read as twice the money; the tips are counted.
    expect(slip.lines.find((l) => l.label === DAY_RECEIPT.lines.tips)?.note).toBe('(2)')
  })

  // Regression (verify-money-w3g-r1 nit 7, -r2): on a guest's day the slip printed PAID BY CREDIT $10,200 in the
  // money column, its lines came to -$12,058 with it, and NET read -$22,258. TOKENS now bills the whole token use and
  // PAID BY CREDIT gives the credit's part back, so every printed line counts.
  it('counts the credit as a line, so every line printed adds up to NET', () => {
    const r: Receipts = {
      openBalance: 30_000,
      closeBalance: 30_000 - 22_258,
      income: { subs: 9_000, donations: 4_000, gifts: 0, payouts: 0, sponsors: 0, gacha: 2_000 },
      spent: { tokens: 34_258, gacha: 3_000, upgrades: 0, scams: 0 },
      creditUsed: 10_200,
      donations: 40,
      biggestDonation: 500,
    }
    const slip = dayReceipt(r, 3)
    const dollars = (text: string): number => Number(text.replace(/[^\d−-]/g, '').replace('−', '-'))
    const every = slip.lines.reduce((a, l) => a + dollars(amountOf(l).split(' ').at(-1)!), 0)
    expect(every).toBe(-22_258)
    expect(slip.lines.find((l) => l.label === DAY_RECEIPT.lines.credit)!.amount).toBe(10_200)
    expect(slip.lines.find((l) => l.label === DAY_RECEIPT.lines.tokens)!.amount).toBe(-44_458)
  })

  it('adds up to its NET on every day a bot streams', () => {
    let days = 0
    for (const profile of ['keys', 'expert', 'absent'] as const)
      for (const seed of [1, 8282]) {
        const s = createGame(seed)
        const bot = makeBot(PROFILES[profile], seed)
        for (let d = 0; d < 3; d++) {
          playDay(s, bot)
          const p = printed(dayReceipt(s.money.today, s.clock.day))
          expect(p.lines, `${profile} ${seed} day ${s.clock.day}`).toBe(p.net)
          days++
          if (s.clock.phase === 'summary') dispatch(s, { type: 'clock/nextDay' })
        }
      }
    expect(days).toBe(18)
  })
})
