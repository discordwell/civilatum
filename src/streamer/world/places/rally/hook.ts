import { add, stamp, Sink, turned, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { block, lathe, line } from '../../../roll/props/kit'
import { hatOf } from '../../hero/hats'
import { topOf } from '../../isle/tower'
import { clamp } from '../../land/noise'
import { poise } from '../../ride/body'
import { say } from '../../ride/moments'
import { STUFF, type Actor, type Site, type State } from '../../types'
import { byLower, CUT, LOWER } from './land'
import { GAP, highAt, trackAt, UNDER } from './line'

// "mind your head", it says on the road, and he did, and nothing happened (a stranger, 2026-12-31: "a joke without its end"). Under the bridge that is not there hangs a coat hook on a rope: it comes down to
// just as high as his topmost hat, whatever that is by now, and takes it off him as he goes through. It has a look at it, does not want it, and flings it after him. Without a hat it knocks on his helmet.

/** Along the road below: right under the gap, and how high the beam is from which it hangs. */
const over = trackAt((GAP.from + GAP.to) / 2).at, ALONG = byLower(over[0], over[2]).along - 2.5
const at = (along: number, off: number, y: number): V3 => [LOWER.x + LOWER.dx * along + LOWER.dz * off, y, LOWER.z + LOWER.dz * along - LOWER.dx * off]
const ROAD = highAt(UNDER.from + ALONG), BEAM = ROAD + 9.6
/** It sees him from so far; ticks for which it keeps a hat, and for which that is on its way back. */
const SEES = 34, KEEPS = 62, FLIES = 74, AGAIN = 60 * 9
interface HookMe {
  /** How low it hangs, and how far to the side. */
  y: number
  off: number
  /** Which side of it he is on: metres along the road. */
  was: number
  hat: string | null
  took: number
  from: V3
}

export const hook: Actor<HookMe> = {
  id: 'rally.hook', at: at(ALONG, 0, ROAD + 4), wakes: 1e4, seen: 240,
  begin: () => ({ y: ROAD + 7, off: 0, was: 0, hat: null, took: -1e6, from: [0, 0, 0] }),
  step(me, s) {
    const t = s.tick - me.took
    if (me.hat) return back(me, s, t)
    const { along, off } = byLower(s.ride.at[0], s.ride.at[2]), ahead = along - ALONG, r = s.ride
    const here = r.kind === 'wheel' && !s.fall && !s.held && !s.rail && Math.abs(ahead) < SEES && Math.abs(off) < CUT && Math.abs(r.at[1] - ROAD) < 3 && t > AGAIN
    const top = here ? topOf(s).o[1] : 0
    me.y += ((here ? top - 0.12 : ROAD + 7) - me.y) * (here ? 0.12 : 0.03)
    me.off += ((here ? clamp(off, -CUT + 1, CUT - 1) : 0) - me.off) * 0.1
    if (here && r.kind === 'wheel' && Math.sign(ahead) !== Math.sign(me.was) && Math.abs(ahead) < 1.5 && me.was) {
      me.took = s.tick
      const p = poise(r)
      Object.assign(p, { squash: 0.7, squashV: 0 })
      if (s.hats.length) {
        me.from = topOf(s).o
        me.hat = s.hats.pop()!
        s.sway.pop()
        s.swayV.pop()
        say(s, 'hooked', 3, me.from, 1, hook.id)
      } else {
        r.leanV += 0.5
        say(s, 'tonk', 3, topOf(s).o, 0.8, hook.id)
      }
    }
    me.was = here ? ahead : 0
  },
  draw(me, sink, s) {
    const t = s.tick - me.took, swing = Math.sin(t * 0.13) * 0.35 * Math.exp(-Math.max(0, t) / 60) * (me.took > 0 ? 1 : 0), flick = me.hat && t > KEEPS ? Math.exp(-(t - KEEPS) / 14) : 0
    const top = at(ALONG, me.off, BEAM), len = BEAM - me.y - 0.55, foot = at(ALONG + Math.sin(swing) * len - flick * 2, me.off, BEAM - Math.cos(swing) * len + flick * 1.4)
    line(sink, turned([0, 0, 0], 0), top, foot, 0.045, ROPE, 5)
    stamp(sink, iron(), turned(foot, Math.atan2(-LOWER.dz, LOWER.dx) + 0.9 * Math.exp(-Math.max(0, t) / 25) * Math.sin(t * 0.4), 0, swing + flick))
    if (!me.hat) return
    const p = where(me, s, t), spin = t > KEEPS ? (t - KEEPS) * 0.16 : swing
    let part = drawn.get(me.hat)
    if (!part) drawn.set(me.hat, (part = new Sink())), hatOf(me.hat).draw(part)
    stamp(sink, part, turned(t > KEEPS ? p : add(foot, [0, 1, 0], -0.95), t * 0.03, 0, spin))
  },
}
/** From the hook to the top of his tower, in a high bow, however far he has got. */
function where(me: HookMe, s: State, t: number): V3 {
  if (t < KEEPS) return at(ALONG, me.off, me.y)
  const u = clamp((t - KEEPS) / FLIES), from = at(ALONG, me.off, me.y + 0.5), to = topOf(s).o
  return [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u + 4 * u * (1 - u) * 5.5, from[2] + (to[2] - from[2]) * u]
}
function back(me: HookMe, s: State, t: number): void {
  me.y += (ROAD + 6.4 - me.y) * 0.05
  if (t === KEEPS) say(s, 'throw', 2, at(ALONG, me.off, me.y), 0.8, hook.id)
  // It waits over him until he stands again.
  if (t < KEEPS + FLIES || s.fall || s.held) return
  s.hats.push(me.hat!)
  s.sway.push([0.5, 0])
  s.swayV.push([-2, 0.6])
  say(s, 'hat-back', 3, topOf(s).o, 1, hook.id)
  me.hat = null
}

const ROPE: RGB = [0.86, 0.72, 0.46], IRON: RGB = [0.24, 0.27, 0.36], YELLOW: RGB = [1, 0.78, 0.12], INK: RGB = [0.1, 0.1, 0.16]
const drawn = new Map<string, Sink>()
let made: Sink | null = null
/** A coat hook, as large as he is, with a wooden ball at its end. */
function iron(): Sink {
  if (made) return made
  const s = (made = new Sink()), f = turned([0, 0, 0], 0)
  const p = (i: number): V3 => { const a = -Math.PI * 0.5 + (i / 9) * Math.PI * 1.25; return [Math.sin(a + Math.PI) * 0.42, -0.72 - Math.cos(a) * 0.42, 0] }
  line(s, f, [0, 0.1, 0], [0.42, -0.72, 0], 0.09, IRON, 8, STUFF.metal)
  for (let i = 0; i < 9; i++) line(s, f, p(i), p(i + 1), 0.09, IRON, 8, STUFF.metal)
  lathe(s, turned([p(9)[0], p(9)[1] - 0.05, 0], 0), [[-0.02, 0.05], [0.06, 0.16], [0.16, 0.16], [0.24, 0.05]], YELLOW, 12, STUFF.gloss)
  return s
}
export function lowHook(site: Site): void {
  site.actor(hook)
  // The beam it hangs from: yellow and black, across from wall to wall.
  site.draw((s) => {
    const n = 14, yaw = Math.atan2(LOWER.dx, LOWER.dz)
    for (let i = 0; i < n; i++) block(s, turned(at(ALONG, -CUT - 1.2 + ((i + 0.5) * (2 * CUT + 2.4)) / n, BEAM + 0.2), yaw), [(CUT + 1.2) / n, 0.2, 0.22], i % 2 ? YELLOW : INK, 0.03, STUFF.wood)
    for (const k of [-1, 1]) line(s, turned([0, 0, 0], 0), at(ALONG, k * (CUT + 1.1), ROAD - 1), at(ALONG, k * (CUT + 1.1), BEAM + 0.2), 0.2, [0.56, 0.32, 0.22], 7, STUFF.wood)
  }, { seen: 260 })
}
