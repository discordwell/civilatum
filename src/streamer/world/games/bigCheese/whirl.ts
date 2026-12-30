import { say } from '../../ride'
import { blink } from '../../ride/body'
import { TWIRL } from '../../ride/tuning'
import { untilDown } from '../../ride/twirl'
import type { State, World } from '../../types'

// Space once more in the air whirls the cheese round (ride/twirl.ts), and nobody had found that out by himself (2026-12-30). So in his first big jumps the cheese itches: time all but
// stands, it twists to and fro under him, and the key is there. Whoever has done it once is never told again, and nobody more than three times.

export interface Whirl { told: number; done: boolean; /** The tick at which it began to itch, 0 for not now. */ at: number }
const TELLS = 3
/** Seconds more than he needs that are left when it begins; and how slow it is, for so many ticks. */
const SPARE = { least: 0.1, most: 0.22 }, HANGS = { ticks: 54, rate: 0.16 }

export const whirl = (): Whirl => ({ told: 0, done: false, at: 0 })

export function tells(me: Whirl, s: State, w: World, may: boolean): void {
  const r = s.ride
  if (r.kind !== 'wheel') return
  if (s.moments.some((m) => m.kind === 'twirl' && m.tick === s.tick)) {
    me.done = true
    if (me.at) r.blink = null
  }
  const left = me.done || !may || s.fall || s.held || s.hang || !r.air || !r.leapt || r.carried || s.top?.id === 'propeller' ? 0 : untilDown(w, r)
  if (me.at) {
    const t = s.tick - me.at
    if (left < TWIRL.sure || t > HANGS.ticks) me.at = 0
    r.itch = me.at ? 0.5 * Math.sin(t * 0.42) * Math.min(1, t / 8) : undefined
  } else if (me.told < TELLS && left > TWIRL.sure + SPARE.least && left < TWIRL.sure + SPARE.most) {
    me.at = s.tick
    me.told++
    blink(r, HANGS.ticks, HANGS.rate)
    say(s, 'now', 1, r.at)
  }
}
