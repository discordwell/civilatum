// The bench's own advice as a scripted player follows it (sim/bot.ts Adviser): the lever under the forecast, taken as the
// page takes it, its shop rows first and then its button. With none the money carries, what the one to save for needs;
// and when the line says that in Regular the same money builds more, Fast goes off. With every point in, the bigger bet.
// (The page raises a bet live, in the machine's window; the script does it as the bench closes.)
import type { Adviser } from '../../sim/bot'
import { advice, buyOf } from './levers'
import { betToBurn } from './notes'
import { openingOf } from './opening'

export const benchAdviser: Adviser = (s) => {
  const bet = betToBurn(s)
  if (bet !== null) return { steps: [{ type: 'gacha/bet', bet }], saving: null }
  const tip = advice(s, openingOf(s))
  const l = tip?.lever
  if (l) return { steps: l.buy.length > 0 ? [buyOf(l.buy[0]!)] : l.act, saving: null }
  const w = tip?.wanting ?? null
  if (w && w.regular !== null) return { steps: [{ type: 'agents/fast', on: false }], saving: w.need }
  return { steps: [], saving: w?.need ?? null }
}
