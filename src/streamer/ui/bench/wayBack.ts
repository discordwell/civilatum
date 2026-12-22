// The way back after a dead stream, a broke till or a channel far down (user, 2026-12-19: "If you really run dead
// streams and burn yourself into poverty you just lose audience each time and you do have to play deadwatch to build up
// a critical audience again. but you can do that"). A dead stream costs the day's fans and nothing else, and Deadwatch
// costs nothing to play, so the night and the bench say both, with Deadwatch's key, and how far the climb has come
// against the critical audience (money criticalFans()) while the channel is under it. Pure: the screens draw these.
import { WAY_BACK_TEXT as W } from '../../content/screens'
import { AGENTS, goOnCost, outOfTokens } from '../../sim/systems/agents'
import { criticalFans, isBroke } from '../../sim/systems/money'
import type { GameState } from '../../sim/types'
import { fmtInt, fmtMoney } from '../format'
import { keyCap } from '../KeyCap'
import { guestComing } from './notes'

const fill = (t: string, v: Record<string, string | number>): string =>
  t.replace(/\{(\w+)\}/g, (a, k: string) => String(v[k] ?? a))

/** What the way back says, and the key that takes it. */
export interface WayBack {
  lead: string // what happened: the fans that left or came back, the money gone; empty when the climb says it all
  climb: string | null // "Fans: 12,000 of 35,969.": while the channel is under the critical audience
  climbWhy: string // what the critical audience is, for the climb's title
  way: string // "The way back: Deadwatch is free."
  key: string // Alt 3
  then: string // "puts it on stream."
}

/**
 * Under the critical audience the comeback still pays (audience comeback() wins fans back under AUDIENCE.startFans,
 * which is over it) and a stream's income does not yet pay for code: the way back is worth naming. (play3: the bench
 * named it only under half the first fans, 20,000, and went silent from there to the critical audience.)
 */
const climbing = (fans: number): boolean => fans < criticalFans()

const climbOf = (fans: number, bench: boolean): string | null =>
  climbing(fans) ? fill(bench ? W.climbBench : W.climb, { fans: fmtInt(fans), critical: fmtInt(criticalFans()) }) : null

const way = (lead: string, fans: number, bench = false): WayBack => ({
  lead,
  climb: climbOf(fans, bench),
  climbWhy: fill(W.climbWhy, { critical: fmtInt(criticalFans()) }),
  way: W.way,
  key: keyCap('deadwatch'),
  then: fill(W.key, { key: '' }).trim(),
})

/**
 * The night's way back. After a dead stream: the fans that left today (the day's open less its close, the dead
 * stream's cost taken before the close) and that nothing else was lost. After a day that closed under the critical
 * audience: the fans that came back today. Then how far the climb has come, and the way back. Null on a night chat did
 * not leave, on a channel at or over the critical audience.
 */
export function nightBack(s: GameState): WayBack | null {
  const a = s.audience.today
  if (s.clock.endedBy === 'dead') {
    const left = Math.round(a.openFans - a.closeFans)
    const fans = left > 0 ? `${fill(W.fans, { fans: fmtInt(left) })} ` : ''
    return way(`${fans}${W.kept}`, a.closeFans)
  }
  if (!climbing(a.closeFans)) return null
  const came = Math.round(a.closeFans - a.openFans)
  return way(came > 0 ? fill(W.came, { fans: fmtInt(came) }) : W.cameNone, a.closeFans)
}

/**
 * A broke till's lead: the money is gone, and what waits for chat to pay. On a guest's day, only that the guest's token
 * credit pays for code once the invite is accepted (play3-holes: the bench said the money was gone while the guest's
 * credit paid $10,000 of the day's tokens, and code on stream did twice as well in fans as Deadwatch).
 */
function brokeLead(s: GameState): string {
  const g = guestComing(s)
  if (!g) return isBroke(s) ? W.broke : dryLead(s)
  const when = g.when === 'golive' ? W.guestGoLive : W.guestInbox
  return fill(W.brokeGuest, { guest: g.guest, when, credit: fmtMoney(g.credit) })
}

/** Money for a ball and next to none for tokens: how many jobs stopped, and what gets the first back to work. */
function dryLead(s: GameState): string {
  const n = s.agents.terminals.filter((t) => t.job?.wait === 'money').length
  const { first, all, stretch } = goOnCost(s)
  const have = s.money.balance
  const sec = Math.round((have / stretch) * AGENTS.resumeSec)
  const lead = n === 1 ? W.dryOne : n > 1 ? W.dryMany : have < first ? W.dry : W.dryThin
  const said = fill(lead, { n, sec, need: fmtMoney(first), all: fmtMoney(all) })
  return s.agents.fast ? `${said} ${W.dryFast}` : said
}

/**
 * The bench's way back, in one line where the pace and the levers are: after a dead stream, on a broke till, both when
 * both hold (verify-screens-w3i-r4: the floored bench, $0 after a dead stream, said only the dead stream's line), or
 * else on a channel under the critical audience, with how far the climb has come. Null on a channel doing fine.
 */
export function benchBack(s: GameState): WayBack | null {
  const y = s.audience.yesterday
  const fans = s.audience.fans
  const leads: string[] = []
  if (s.clock.endedBy === 'dead' && y) {
    const left = Math.round(y.openFans - y.closeFans)
    leads.push(left > 0 ? fill(W.dead, { fans: fmtInt(left) }) : W.deadNone)
  }
  if (isBroke(s) || outOfTokens(s)) leads.push(brokeLead(s))
  // A channel only under the critical audience: the climb's distance is the whole lead.
  return leads.length || climbing(fans) ? way(leads.join(' '), fans, true) : null
}
