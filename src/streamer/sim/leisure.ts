// What a scripted player does once his game is out and there is nothing to build (sim/afterwards.ts): he plays it for most of the day, spins a while, shoots a
// while, reads the reviews out and looks at the mail. His mouth, his face and what he answers are as in any day (bot.ts).
import { likelyMoments } from '../builds/likely'
import type { GameState, Action } from './types'
import { chance } from './rng'
import type { Dice } from './rng'
import type { PaneId } from './systems/desk/types'

/** What he has on, for so many seconds, one after the other, all day long. */
export type Leisure = readonly (readonly [on: PaneId, sec: number])[]
export const LEISURE: Leisure = [['roblox', 150], ['gacha', 35], ['shop', 12], ['roblox', 90], ['deadwatch', 50], ['roblox', 400]]

/** What of it is on at this second of the day, and since when. */
function onNow(plan: Leisure, sec: number): PaneId | null {
  let left = sec
  for (const [on, long] of plan) if ((left -= long) < 0) return on
  return plan.at(-1)?.[0] ?? null
}

/** His hands on the finished game: something is pressed all the time, and now and then he falls. */
const PLAYS_EVERY = 0.5

export function leisure(s: GameState, dice: Dice, plan: Leisure = LEISURE): Action[] {
  const on = onNow(plan, s.clock.sec)
  const out: Action[] = []
  if (on === null) return out // whatever is on drives itself
  if (on === 'shop' || on === 'term:1') {
    if ((s.audience.share.shop < 0.9 && on === 'shop') || (s.audience.share.terminal < 0.9 && on === 'term:1')) out.push({ type: 'desk/focus', pane: on }, { type: 'desk/air', pane: on, zone: 'fill' })
    const last = s.shop.page.at(-1)
    if (on === 'shop' && last && chance(dice, 0.02)) out.push({ type: 'shop/read', id: last.id })
    if (on === 'term:1') out.push({ type: 'agents/mash', term: 1, keys: 1 }, ...(chance(dice, 0.03) ? [{ type: 'agents/send', term: 1 } as const] : []))
    return out
  }
  if (s.desk.focus !== on || s.audience.share[on as 'roblox'] < 0.9) out.push({ type: 'desk/show', pane: on })
  if (on !== 'roblox') return out
  const { playtest } = s.build
  if (!playtest) return [...out, { type: 'build/playtest' }]
  if (Math.floor(s.clock.sec / PLAYS_EVERY) !== Math.floor((s.clock.sec - 0.1) / PLAYS_EVERY)) {
    out.push({ type: 'stream/played' })
    for (const moment of likelyMoments(playtest.tier, dice, PLAYS_EVERY)) out.push({ type: 'build/moment', moment })
  }
  return out
}
