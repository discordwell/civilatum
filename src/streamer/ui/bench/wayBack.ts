// The way back after a dead stream, a broke till or a channel far down (user, 2026-12-19: "If you really run dead
// streams and burn yourself into poverty you just lose audience each time and you do have to play deadwatch to build up
// a critical audience again. but you can do that"). A dead stream costs the day's fans and nothing else, and Overlock
// costs nothing to play, so the night and the bench say both, with Overlock's key. Pure: the screens draw these.
import { WAY_BACK_TEXT as W } from '../../content/screens'
import { AUDIENCE } from '../../sim/systems/audience'
import { isBroke } from '../../sim/systems/money'
import type { GameState } from '../../sim/types'
import { fmtInt } from '../format'
import { keyCap } from '../KeyCap'

const fill = (t: string, v: Record<string, string | number>): string =>
  t.replace(/\{(\w+)\}/g, (a, k: string) => String(v[k] ?? a))

/** A channel under this share of its first fans is far down: the bench names the way back. */
export const FAR_DOWN = 0.5

/** What the way back says, and the key that takes it. */
export interface WayBack {
  lead: string // what happened: the fans that left, the money gone, the fans left
  way: string // "The way back: Overlock is free."
  key: string // Alt 3
  then: string // "puts it on stream."
}

const way = (lead: string): WayBack => ({
  lead,
  way: W.way,
  key: keyCap('overlock'),
  then: fill(W.key, { key: '' }).trim(),
})

/**
 * The night of a dead stream: the fans that left today (the day's open less its close, the dead stream's cost taken
 * before the close), that nothing else was lost, and the way back. Null on a night chat did not leave.
 */
export function deadNight(s: GameState): WayBack | null {
  if (s.clock.endedBy !== 'dead') return null
  const a = s.audience.today
  const left = Math.round(a.openFans - a.closeFans)
  const fans = left > 0 ? `${fill(W.fans, { fans: fmtInt(left) })} ` : ''
  return way(`${fans}${W.kept}`)
}

/**
 * The bench's way back, in one line where the pace and the levers are: after a dead stream, on a broke till, both when
 * both hold (verify-screens-w3i-r4: the floored bench, $0 after a dead stream, said only the dead stream's line), or
 * else on a channel under FAR_DOWN of its first fans. Null on a channel doing fine.
 */
export function benchBack(s: GameState): WayBack | null {
  const y = s.audience.yesterday
  const leads: string[] = []
  if (s.clock.endedBy === 'dead' && y) {
    const left = Math.round(y.openFans - y.closeFans)
    leads.push(left > 0 ? fill(W.dead, { fans: fmtInt(left) }) : W.deadNone)
  }
  if (isBroke(s)) leads.push(W.broke)
  if (!leads.length && s.audience.fans < AUDIENCE.startFans * FAR_DOWN)
    leads.push(fill(W.down, { fans: fmtInt(s.audience.fans), start: fmtInt(AUDIENCE.startFans) }))
  return leads.length ? way(leads.join(' ')) : null
}

/** The whole line as text: "… The way back: Overlock is free. Alt 3 puts it on stream." */
export const wayBackLine = (w: WayBack): string => `${w.lead} ${w.way} ${w.key} ${w.then}`
