import { add, cross, dice, lerp, mix3, smooth, sub, unit, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { soft } from '../../../fx/memory'
import { wears } from '../../../hero/worn'
import { throwHim } from '../../../ride/fling'
import { say } from '../../../ride/moments'
import type { Actor, Site, State } from '../../../types'
import { ALP } from '../../stuff'
import { blade } from './hay'
import { seesHim } from './ox'
import { GREG } from './plan'

// What the meadow answers. Hay flies where he goes through it, and some of it stays on him; and whoever comes down off Greg lies in the clover and is looked at.

interface Tuft { at: V3; v: V3; tick: number; much: number }
interface HayMe {
  flies: Tuft[]
  /** The tick at which he last got hay on him, and how much of it there is, 0 to 1. */
  on: number; much: number
  was: V3; last: number
  /** The rail he was on a tick ago. */
  rail: string | null
}
const ID = 'meadow.hay-flies', LASTS = 2.6, STAYS = 60 * 14
/** So high over the turf lies the hay of a row, at a point: 0 where there is none. */
type Lies = (x: number, z: number) => number

export function answers(site: Site, lies: Lies): void {
  const throws = (me: HayMe, s: State, at: V3, v: V3, much: number): void => {
    me.flies = me.flies.filter((f) => s.tick - f.tick < LASTS * 60).slice(-13)
    me.flies.push({ at, v, tick: s.tick, much })
    me.on = s.tick
    me.much = Math.min(1, me.much + much * 0.35)
    if (s.tick - me.last > 9) {
      me.last = s.tick
      say(s, 'hayed', 1, at, much)
    }
  }
  const actor: Actor<HayMe> = {
    id: ID, at: [20, site.land(20, -190), -190], wakes: 230, seen: 230, sudden: true,
    begin: () => ({ flies: [], on: -1e6, much: 0, was: [0, 0, 0], rail: null, last: 0 }),
    step(me, s, w) {
      const r = s.ride, f = s.fall, [x, y, z] = f?.him.at ?? r.at, fast = Math.hypot(x - me.was[0], y - me.was[1], z - me.was[2]) * 60, way = unit(sub([x, y, z], me.was)), falls = me.was[1] - y
      me.was = [x, y, z]
      // The bell is as large as he is: it throws him off, out over the clover.
      if (me.rail === 'meadow.strap' && !s.rail && !f && !s.held) {
        const [a, b] = [Math.sin(GREG.yaw), Math.cos(GREG.yaw)]
        throwHim(s, [a * 5.2, 3.2, b * 5.2], true)
      }
      me.rail = s.rail?.id ?? null
      if (s.tick - me.on > STAYS) me.much = 0
      if (s.held || fast > 60) return
      if (!f && s.rail?.id === 'meadow.hay') {
        // It is a hundred metres of hay in two seconds: more than that nobody has to see.
        if (s.rail.v > 17) s.rail.v += (17 - s.rail.v) * 0.06
        if (s.tick % 4 === 0) throws(me, s, [x, y + 0.5, z], [way[0] * fast * 0.35, 3 + way[1] * fast * 0.2, way[2] * fast * 0.35], 0.55)
        return
      }
      const deep = lies(x, z), on = !f && !r.air && w.solid.under(x, y + 0.6, z), low = y - site.land(x, z) < 1.4
      if (low && deep > 0.15 && fast > 3 && s.tick % 5 === 0) throws(me, s, [x, y + deep * 0.6, z], [way[0] * fast * 0.45, 2.2 + fast * 0.22, way[2] * fast * 0.45], Math.min(1, 0.3 + deep * 0.5))
      // He has come down in it.
      const land = s.moments.at(-1)
      if (land && land.tick === s.tick && land.kind === 'land' && (deep > 0.15 || (on && on.floor === 'cloth' && Math.hypot(x - GREG.at[0], z - GREG.at[1]) > 26))) for (let i = 0; i < 4; i++) throws(me, s, add([x, y + 0.4, z], [Math.cos(i * 1.6), 0, Math.sin(i * 1.6)]), [Math.cos(i * 1.6) * 3.4, 5 + i, Math.sin(i * 1.6) * 3.4], 1)
      // Off Greg, into the clover.
      if (f && f.still <= s.tick && Math.hypot(x - GREG.at[0], z - GREG.at[1]) < 27) seesHim(s)
      if (falls > 40) me.much = 0
    },
    draw(me, sink, s) {
      for (const [n, f] of me.flies.entries()) {
        const t = (s.tick - f.tick) / 60
        if (t > LASTS) continue
        const drag = (1 - Math.exp(-2.4 * t)) / 2.4, ground = site.land(f.at[0], f.at[2]) - 2
        for (let i = 0; i < Math.round(26 * f.much) + 5; i++) {
          const q = f.tick * 0.37 + i * 7.7 + n, own: V3 = [(dice(q) - 0.5) * 5.5, dice(q + 1) * 3.4, (dice(q + 2) - 0.5) * 5.5], fall = (0.9 + 0.9 * dice(q + 3)) * t * t * 0.9, sway = 0.35 * Math.sin(t * (3 + 2 * dice(q + 4)) + q)
          const o: V3 = [f.at[0] + (f.v[0] + own[0]) * drag + sway + 0.5 * t, Math.max(ground, f.at[1] + (f.v[1] + own[1]) * drag - fall), f.at[2] + (f.v[2] + own[2]) * drag + 0.3 * t], a = q + t * (2 + 5 * dice(q + 5)), b = t * 3 * (dice(q + 6) - 0.5) + q * 2
          straw(sink, o, [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)], (0.5 + 1 * dice(q + 7)) * smooth((LASTS - t) * 2.2), 0.034, blade(q))
        }
        // The dust of it, with the sun in it.
        if (t < 1.6) soft({ at: [f.at[0] + f.v[0] * drag * 0.6, f.at[1] + 0.6 + f.v[1] * drag * 0.35, f.at[2] + f.v[2] * drag * 0.6], size: 0.7 + 1.5 * t, tint: [0.72, 0.64, 0.42], thick: 0.16 * f.much * (1 - t / 1.6), odd: (n * 0.31) % 1 })
      }
    },
  }
  site.actor(actor)
}
/** One blade in the air: a strip with a bend in it. */
function straw(s: Sink, o: V3, way: V3, long: number, wide: number, c: RGB): void {
  if (long < 0.02) return
  const side = unit(cross(way, Math.abs(way[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), n = cross(side, way), a = add(o, way, -long / 2), b = add(o, n, long * 0.09), e = add(o, way, long / 2)
  s.room(9)
  for (const [p, q, w0, w1] of [[a, b, wide * 0.6, wide], [b, e, wide, 0]] as const) {
    const four = [add(p, side, w0), add(p, side, -w0), add(q, side, -w1), add(q, side, w1)] as const
    for (const k of w1 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]) s.corner(four[k]![0], four[k]![1], four[k]![2], n[0], n[1], n[2], c, ALP.straw)
  }
}

/** A few of them lie over his helmet and stick behind his ears, until the wind has them, one after the other. */
wears(ID, {
  draw(sink, s, { lid, body }) {
    const me = s.cast[ID] as HayMe | undefined, age = me ? s.tick - me.on : 1e9
    if (!me?.much || age > STAYS) return
    const N = Math.round(9 * me.much)
    for (let i = 0; i < N; i++) {
      // The last to go is the one that lies across his brim.
      if (age > STAYS * (0.35 + 0.6 * ((i + 1) / N))) continue
      const f = i % 3 === 2 ? body : lid, a = i * 2.4 + 0.6, r = f === lid ? 0.62 : 0.5, up = f === lid ? 0.42 + 0.1 * dice(i) : 0.15
      const o = add(add(add(f.o, f.x, Math.cos(a) * r * 0.6), f.z, Math.sin(a) * r), f.y, up), way = unit(add(add(mix3(f.x, f.z, dice(i + 3)), f.y, 0.5 * (dice(i + 6) - 0.4)), f.z, Math.sin(a)))
      straw(sink, o, way, lerp(0.6, 1.25, dice(i + 9)), 0.026, blade(i * 5.3))
    }
  },
})
