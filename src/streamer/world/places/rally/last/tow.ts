import { add, clamp, cross, mix3, smooth, stamp, turned, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { line } from '../../../../roll/props/kit'
import { FACES } from '../../../hero/faces'
import { wears } from '../../../hero/worn'
import { beats, quiet, which, type Beat } from '../../../isle/beat'
import { say } from '../../../ride/moments'
import { STUFF, type Actor, type Site, type State } from '../../../types'

// Everybody who has ever been on a ski tow knows what the bar does when one lets go of it: it swings after him. The first time it takes his helmet along, and up that goes with everything that sits on it; the second time
// it is over his eyes. (The other way round nobody saw it: a second later he has the crown.)

interface Bar extends Beat { yaw: number }
const ID = 'rally.tow.last', HITS = 15, LONG = 2.4
const theirs = (s: State): Bar | undefined => s.cast[ID] as Bar | undefined
const since = (s: State): number => { const m = theirs(s); return m && m.n > 0 && !s.fall ? s.tick - m.tick : -1 }
/** How far it swings after him, and back. */
const swing = (t: number): number => (t < HITS ? 0.78 * Math.sin((t / HITS) * (Math.PI / 2)) : 0.78 * Math.cos((t - HITS) * 0.115) * Math.exp(-(t - HITS) / 46))
/** Up and down again, once and a little once more. */
const TOSSED = 44
const tossed = (u: number): number => (u < TOSSED ? 4 * (u / TOSSED) * (1 - u / TOSSED) : u < TOSSED + 14 ? 0.09 * 4 * ((u - TOSSED) / 14) * (1 - (u - TOSSED) / 14) : 0)

/** `hook`: where the last bar hangs from the rope; `handle` draws it. */
export function bar(site: Site, id: string, hook: V3, steel: readonly [number, number, number], handle: () => Sink): void {
  const me: Actor<Bar> = {
    id: ID, at: hook, wakes: 60, seen: 90, sudden: true,
    begin: () => ({ ...quiet(), yaw: 0 }),
    step(m, s) {
      const r = s.ride, t = s.tick - m.tick
      if (r.kind === 'wheel' && !s.fall && s.moments.some((o) => o.tick === s.tick && o.kind === 'off' && o.what === id) && Math.hypot(r.at[0] - hook[0], r.at[2] - hook[2]) < 5) {
        if (!beats(m, s)) return
        m.yaw = r.yaw
      }
      if (t === HITS && !s.fall) say(s, 'lid', 3, r.at, 1)
      if (t === HITS + TOSSED && which(m, 2) === 0 && !s.fall) say(s, 'tonk', 2, r.at, 0.8)
    },
    draw(m, sink, s) {
      const t = s.tick - m.tick
      if (m.n < 1 || t < 0 || t > 320) return
      const a = swing(t), go: V3 = [Math.cos(m.yaw), 0, -Math.sin(m.yaw)], down: V3 = [go[0] * Math.sin(a), -Math.cos(a), go[2] * Math.sin(a)], low = add(hook, down, LONG), z = cross(down, go)
      line(sink, turned([0, 0, 0], 0), hook, low, 0.035, steel, 4, STUFF.metal)
      stamp(sink, handle(), { o: low, x: go, y: [-down[0], -down[1], -down[2]], z })
    },
  }
  site.actor(me)
}
wears(ID, {
  pose(p, s) {
    const m = theirs(s), t = since(s) - HITS
    if (!m || t < 0 || t > 110) return
    const nods = Math.exp(-t / 9)
    p.nod -= 0.5 * nods
    p.roll -= 0.3 * nods
    if (which(m, 2) === 1) {
      // Down over his eyes it is, until he has pushed it up again.
      const k = smooth(clamp(t / 4)) * (1 - smooth((t - 62) / 9)), lifts = smooth((t - 48) / 10) * (1 - smooth((t - 76) / 10))
      p.slip -= 0.62 * k
      p.shell -= 0.1 * k
      p.hands = [mix3(p.hands[0], [0.34, 0.78, -0.42], lifts), mix3(p.hands[1], [0.34, 0.78, 0.42], lifts)]
      Object.assign(p, t < 62 ? FACES.ouch : FACES.sheepish)
    } else {
      p.shell += 2.6 * tossed(t)
      p.slip += t < TOSSED ? 0.5 * Math.sin((t / TOSSED) * Math.PI * 2) : -0.3 * (1 - smooth((t - TOSSED - 20) / 20))
      if (t < TOSSED) Object.assign(p, { ...FACES.alarm, nod: p.nod + 0.35 * Math.sin((t / TOSSED) * Math.PI), ears: 1, gaze: [0.6, 7, 0], you: 0 })
    }
  },
})
