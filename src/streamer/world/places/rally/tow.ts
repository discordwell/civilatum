import { add, cross, stamp, Sink, turned, unit, type Frame, type RGB } from '../../../deadwatch/ending/mesh'
import { at, block, lathe, line } from '../../../roll/props/kit'
import { duck } from '../../cast'
import { lives } from '../../cast/craft/alive'
import { sized } from '../../cast/paint'
import { mouths } from '../../isle/mouth'
import { say } from '../../ride/moments'
import { lineOf, onLine } from '../../ride/rails'
import { bar } from './last/tow'
import { charged } from './last/sparks'
import { trackAt } from './line'
import { STUFF, type Actor, type Rail, type Site, type V3 } from '../../types'

// The ducks want to slide, and nobody walks forty metres along the back of a cone for that: so there is a tow, as on a ski slope, from the platform on its tip up to the edge of its foot. It takes whoever rolls
// up to it. Two ducks go round for ever, up the plank, up the tow, down the slide: that is how one sees from below what it is for (a stranger had aimed at the plank four times, 2026-12-31).

export const TOW = 'rally.tow'
const PACE = { walks: 3.1, tow: 6, slides: 11, waits: 1.5 } as const
/** Metres from one handle to the next, and how high over the way the rope is. */
const APART = 7.5, HIGH = 5, HANGS = 2.4
const STEEL: RGB = [0.34, 0.38, 0.5], YELLOW: RGB = [1, 0.76, 0.1], RED: RGB = [0.94, 0.16, 0.2]

export function tow(site: Site, plank: readonly [V3, V3], points: readonly V3[], slide: Rail): void {
  const rail: Rail = { id: TOW, kind: 'lift', reach: 2.6, speed: 0.2, push: PACE.tow, points }
  site.rail(rail)
  const way = lineOf(rail), down = lineOf(slide), rope = (d: number): V3 => add(onLine(way, d).at, [0, 1, 0], HIGH)
  // Posts that lean out over it from the left, for the eye is on the other side, and the rope from wheel to wheel.
  site.draw((s) => {
    const n = Math.round(way.long / 1.5)
    for (let i = 0; i < n; i++) line(s, turned([0, 0, 0], 0), rope((way.long * i) / n), rope((way.long * (i + 1)) / n), 0.045, STEEL, 5, STUFF.metal)
    for (const u of [0.04, 0.34, 0.66, 0.97]) {
      const { at: p, go } = onLine(way, way.long * u), side = unit(cross([0, 1, 0], [go[0], 0, go[2]])), foot = add(add(p, side, 2.1), [0, -1, 0], 1.6), top = add(add(p, side, 1.9), [0, 1, 0], HIGH + 0.5)
      line(s, turned([0, 0, 0], 0), foot, top, 0.13, RED, 8, STUFF.metal)
      line(s, turned([0, 0, 0], 0), top, add(p, [0, 1, 0], HIGH + 0.25), 0.09, RED, 7, STUFF.metal)
      lathe(s, turned(add(p, [0, 1, 0], HIGH + 0.12), Math.atan2(-go[2], go[0]), Math.PI / 2), [[-0.06, 0.34], [0.06, 0.34]], YELLOW, 14, STUFF.metal)
    }
  }, { seen: 300 })
  const long = Math.hypot(plank[1][0] - plank[0][0], plank[1][1] - plank[0][1], plank[1][2] - plank[0][2])
  const T = [long / PACE.walks, way.long / PACE.tow, PACE.waits, down.long / PACE.slides, 2.4] as const, all = T.reduce((a, b) => a + b, 0)
  /** Where a duck is `t` seconds after it has set foot on the plank, and what it does. */
  const where = (t: number): { f: Frame; does: number; u: number } => {
    let left = t % all, does = 0
    while (does < 4 && left > T[does]!) left -= T[does++]!
    const u = left / T[does]!
    if (does === 0) { const p = add(plank[0], add(plank[1], plank[0], -1), u); return { f: turned(p, Math.atan2(plank[0][2] - plank[1][2], plank[1][0] - plank[0][0])), does, u } }
    if (does === 1) { const { at: p, go } = onLine(way, way.long * u); return { f: turned(p, Math.atan2(-go[2], go[0])), does, u } }
    if (does === 2) { const a = points.at(-1)!, b = slide.points[0]!, p = add(a, add(b, a, -1), u); return { f: turned(p, Math.atan2(a[2] - b[2], b[0] - a[0])), does, u } }
    const { at: p, go } = onLine(down, down.long * (does === 3 ? u * u * 0.6 + u * 0.4 : 1))
    return { f: turned(p, Math.atan2(-go[2], go[0]), 0, does === 3 ? Math.asin(Math.max(-1, Math.min(1, go[1]))) : 0), does, u }
  }
  // Down there he rolls on to the road the way everybody drives, and not across it into the tyres and the sea.
  const on = trackAt(446, 2)
  mouths(site, 'rally.slide.out', [{ at: on.at, yaw: on.yaw, seen: [286.6, 6, 92], deep: 27, run: 6 }])
  const ducks: Actor<{ at: number }> = {
    id: 'rally.sliders', at: points[3]!, wakes: 170, seen: 260,
    begin: () => ({ at: 0 }),
    step(me, s) {
      // The handles go round with the rope; and one of them comes to where his paws are.
      me.at = (me.at + PACE.tow / 60) % APART
      if (s.rail?.id === TOW) me.at = (me.at + ((((s.rail.along + 0.75 - me.at) % APART) + APART * 1.5) % APART - APART / 2) * 0.1 + APART) % APART
      // On its last metres the slide runs out in sand: at 25 m/s he had flown over the car park and into the tyres on the far side of the road.
      if (s.rail?.id === slide.id && s.rail.along > down.long - 13 && s.rail.v > 12) s.rail.v -= 0.9
      for (const k of [0, 1]) {
        const now = where(s.tick / 60 + (k * all) / 2), was = where((s.tick - 1) / 60 + (k * all) / 2)
        if (now.does === 3 && was.does === 2) say(s, 'quack', 1, now.f.o, 0.8, 'one')
      }
    },
    draw(me, sink, s, shot) {
      const t = s.tick / 60
      // The handles: from the rope down to where one's hands are, one with each metre it has moved.
      for (let d = me.at; d < way.long; d += APART) {
        const top = rope(d), low = add(top, [0, 1, 0], -HANGS)
        if (Math.hypot(top[0] - shot.at[0], top[1] - shot.at[1], top[2] - shot.at[2]) > 130) continue
        line(sink, turned([0, 0, 0], 0), top, low, 0.035, STEEL, 4, STUFF.metal)
        stamp(sink, handle(), turned(low, Math.atan2(-onLine(way, d).go[2], onLine(way, d).go[0])))
      }
      for (const k of [0, 1]) {
        const { f, does, u } = where(t + (k * all) / 2)
        if (Math.hypot(f.o[0] - shot.at[0], f.o[1] - shot.at[1], f.o[2] - shot.at[2]) > 260) continue
        const walks = does === 0 || does === 2, step = Math.sin(t * 13 + k * 2)
        const g = { ...f, o: add(f.o, [0, 1, 0], walks ? Math.abs(step) * 0.12 : does === 4 ? Math.max(0, Math.sin(u * 9)) * 0.7 * (1 - u) : 0.05) }
        duck(sink, sized(at(g, [0, 0, 0], 0, walks ? step * 0.12 : 0), 1.25), { style: k + 1, look: does === 1 ? 0.3 : 0, nod: does === 3 ? -0.4 : 0, flap: does === 3 ? 0.6 + 0.4 * Math.sin(t * 30) : does === 1 ? 0.5 : 0, live: lives(s, me, 21 + k) })
      }
    },
  }
  site.actor(ducks)
  bar(site, TOW, rope(way.long), STEEL, handle)
  charged(site, slide.id, slide.points.at(-1)!)
}
let grip: Sink | null = null
function handle(): Sink {
  if (!grip) block((grip = new Sink()), turned([0, 0, 0], 0), [0.07, 0.07, 0.62], YELLOW, 0.05, STUFF.gloss)
  return grip
}
