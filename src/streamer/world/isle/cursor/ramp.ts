import { say } from '../../ride/moments'
import { gateOf } from '../../places/heap/gate'
import { ACTS, rampHalf, refereeOf } from '../../places/heap/way/acts'
import { beside, locate } from '../../places/heap/way/route'
import type { State, V3, World } from '../../types'
import { drop, mark, putBack } from './boxes'
import { go } from './hand'
import { DOWN, type Cursor } from './state'

// The last act of the way up in 1.0, the ramp out over nothing: there it is again. Plank after plank turns blue under him, and goes as soon as he is off it. It never gets as far as
// he is, and what is behind him is back before he could need it: the way is as hard as it was. A fine joke, once: whoever has fallen out there has all of it until he is past ("three falls of four, because
// it pulls the road from under me", a stranger, 2026-12-31).

const RAMP = ACTS.at(-1)!
const fellThere = (s: State): boolean => (refereeOf(s)?.falls[ACTS.length - 1] ?? 0) > 0
/** How long a plank is, how far behind him it goes, how long that takes, and for how long it is gone. */
const LONG = 2.9, BEHIND = 4.2, NOTICE = 0.5, GONE = 4
const name = (n: number): string => `r${n}`

/** True while it is at it. */
export function stepRamp(me: Cursor, s: State, w: World): boolean {
  const r = s.ride, here = r.kind === 'wheel' && r.at[1] > 30 && !s.held && !gateOf(s)?.shut ? locate(r.at, 5) : null
  const on = !!here && !s.fall && !fellThere(s) && here.d > RAMP.from + 1 && here.d < RAMP.to + 6
  if (!on) {
    if (!me.boxes.some((b) => b.id[0] === 'r')) return false
    // He is off it: all of it is there again.
    for (const b of [...me.boxes]) if (b.id[0] === 'r') b.is === 'marked' ? drop(me, s, b.id) : b.is === 'gone' && s.tick > b.tick + 20 && putBack(me, s, b.id)
    return true
  }
  // Whoever turns round finds everything where it was.
  for (const b of me.boxes) if (b.id[0] === 'r' && b.is === 'gone' && RAMP.from + (Number(b.id.slice(1)) + 1) * LONG > here.d - 2.6) putBack(me, s, b.id)
  if (r.v < 1.5 || Math.cos(r.yaw - here.yaw) < 0.5) return true
  const n = Math.floor((here.d - RAMP.from - BEHIND) / LONG)
  if (n < 0 || n <= (me.boxes.filter((b) => b.id[0] === 'r').map((b) => Number(b.id.slice(1))).at(-1) ?? -1) || RAMP.from + (n + 1) * LONG > RAMP.to) return true
  const d = RAMP.from + (n + 0.5) * LONG, [a, b] = [beside(d - 0.5), beside(d + 0.5)], at = beside(d)
  if (!mark(me, s, w, name(n), { at, yaw: Math.atan2(a[2] - b[2], b[0] - a[0]), half: [LONG / 2 - 0.05, rampHalf(d) + 0.7], high: 1.6, thing: true })) return true
  Object.assign(me.boxes.find((x) => x.id === name(n))!, { is: 'marked', tick: s.tick, slim: true, due: { tick: s.tick + NOTICE * 60, seconds: GONE } })
  // On the mountain's side of it, where it is not before the eye.
  const tip: V3 = beside(d, -rampHalf(d) - 1.8, 0.5)
  go(me, s, tip, DOWN, 0.16, 1.4)
  me.press = s.tick + 10
  say(s, 'bites', 1, at, 0.5)
  return true
}
