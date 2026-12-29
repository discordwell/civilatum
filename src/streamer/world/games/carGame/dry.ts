import { turned } from '../../../deadwatch/ending/mesh'
import { clamp, ease, wrap } from '../../../roll/math'
import { say } from '../../ride/moments'
import type { Actor, Site } from '../../types'
import { LANE, LANES } from './lanes'
import { down, pen, SEA, stroke } from './paper'
import { fishOf, stampAbove } from './water'

// In the second round the water is not there yet, and nobody has told the shark. It hops through its lane on its stick, snaps once at whoever comes by, and
// falls over. (A newcomer had driven eight seconds through an empty lane, 2026-12-29.)

const DT = 1 / 60
/** Seconds of a hop, of its bite, and of how long it lies there; metres a second, from how near it wants him, and so far beside him it waits. */
const T = { hop: 0.42, bite: 0.36, lies: 4.5, fast: 6.5, idle: 2.4, comes: 50, beside: 4.3 }
/** Where the water goes. */
const POOL = { from: 48, to: 94 }

export interface Dry { u: number; w: number; yaw: number; /** Which way it goes across when nobody is there. */ way: 1 | -1; hop: number; bite: number; /** The tick at which it fell over, 0 as long as it stands. */ fell: number }

const actor = (n: number): Actor<Dry> => {
  const l = LANES[n]!
  return {
    id: `dry.${n}`, at: l.at((POOL.from + POOL.to) / 2, 0), wakes: 400, seen: 400,
    begin: () => ({ u: 70, w: 5, yaw: Math.PI / 2, way: -1, hop: 0, bite: 0, fell: 0 }),
    step(me, s) {
      if (me.fell) {
        if (s.tick - me.fell > T.lies * 60) Object.assign(me, { fell: 0, bite: 0, hop: 0 })
        return
      }
      if (me.bite) {
        me.bite += DT
        me.w += (me.yaw > 0 ? -1 : 1) * 3 * DT
        if (me.bite < T.bite) return
        me.fell = s.tick
        return void say(s, 'topple', 2, l.at(me.u, me.w), 0.4)
      }
      const [hu, hw] = l.uw(s.ride.at), before = me.u - hu, here = Math.abs(hw) < LANE.half && before > -2 && before < T.comes
      const was = me.hop
      me.hop = (me.hop + DT / T.hop) % 1
      if (me.hop < was) say(s, 'plonk', 1, l.at(me.u, me.w), here ? 0.5 : 0.25)
      // Across the lane and back, so that one sees that it is a shark; and beside whoever comes, its mouth to him.
      // On his right, where the eye is.
      const side = hw > 7 ? -1 : 1
      if (!here && Math.abs(me.w) > 9) me.way = me.w > 0 ? -1 : 1
      const goal = here ? hw + side * T.beside : me.w + me.way * 4, off = goal - me.w, there = here && Math.abs(off) < 0.6
      const looks = (there ? -side : Math.sign(off)) < 0 ? Math.PI / 2 : -Math.PI / 2
      me.yaw = wrap(me.yaw + clamp(wrap(looks - me.yaw), -9 * DT, 9 * DT))
      if (!there) me.w = clamp(me.w + Math.sign(off) * (here ? T.fast : T.idle) * Math.sin(Math.PI * me.hop) * 1.5 * DT, -LANE.half + 2, LANE.half - 2)
      if (!here || before > 5.5 || Math.abs(off) > 3) return
      me.bite = DT
      say(s, 'nom', 4, l.at(me.u, me.w, 1), 1, 'dry')
    },
    draw(me, sink, s) {
      const bites = me.bite && !me.fell ? Math.sin(clamp(me.bite / T.bite) * Math.PI) : 0
      const since = me.fell ? (s.tick - me.fell) / 60 : 0, lies = me.fell ? ease(since / 0.22) * (1 - ease((since - T.lies + 0.4) / 0.4)) : 0
      // On its side it goes on trying.
      const flops = lies * 0.35 * Math.abs(Math.sin(since * 8)) * Math.exp(-((since % 1.5) * 2.2))
      const y = me.fell ? flops : 0.8 * Math.sin(Math.PI * me.hop) + bites * 0.5
      stampAbove(sink, fishOf(), turned(l.at(me.u, me.w, y), l.yaw + me.yaw, lies * 1.45, me.fell ? flops * 0.8 : 0.24 * Math.sin(2 * Math.PI * me.hop) - bites * 0.55))
    },
  }
}

/** Dashes round where it goes, and what goes there. */
function outline(site: Site, n: number): void {
  const l = LANES[n]!
  site.draw((s) => {
    const f = down(turned(l.at(0, 0, 0.03), l.yaw)), half = LANE.half - 2
    const dash = (a: readonly [number, number], b: readonly [number, number]) => {
      const many = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3.4)
      const at = (k: number): [number, number] => [a[0] + ((b[0] - a[0]) * k) / many, a[1] + ((b[1] - a[1]) * k) / many]
      for (let i = 0; i < many; i++) stroke(s, f, [at(i + 0.15), at(i + 0.75)], 0.22, SEA)
    }
    dash([-half, POOL.from], [half, POOL.from])
    dash([half, POOL.from], [half, POOL.to])
    dash([half, POOL.to], [-half, POOL.to])
    dash([-half, POOL.to], [-half, POOL.from])
    pen(s, down(turned(l.at(POOL.from + 9, 0, 0.03), l.yaw)), 'water goes here', { high: 2.2, wide: 20, colour: SEA, fat: 0.6, seed: 9, long: 1.7 })
  })
}

export function dry(site: Site, n: number): void {
  outline(site, n)
  site.actor(actor(n))
}
