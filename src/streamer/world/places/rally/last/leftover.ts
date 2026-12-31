import { add, clamp, cross, hex, mul, stamp, Sink, turned, type Frame, type V3 } from '../../../../deadwatch/ending/mesh'
import { line } from '../../../../roll/props/kit'
import { duck } from '../../../cast'
import { lives } from '../../../cast/craft/alive'
import { blank } from '../../../cast/figures/cone'
import { sized } from '../../../cast/paint'
import { FACES } from '../../../hero/faces'
import { wears } from '../../../hero/worn'
import { beats, nearer, quiet, which, type Beat } from '../../../isle/beat'
import { say } from '../../../ride/moments'
import { smalls } from '../../../things/small'
import { STUFF, type Actor, type Site, type State } from '../../../types'

// They have been so quick that one of them has not let go yet: he has the hose of the wheel gun in his bill, and comes along on his behind. The second time everything has gone right, but for one nut, and it is faster than he is.

interface Over extends Beat { left: { at: V3; yaw: number; v: number } | null }
const ID = 'rally.pit.last', DRAGS = 82, BESIDE = 22, SITS = 60 * 9, NUT = 150
const theirs = (s: State): Over | undefined => s.cast[ID] as Over | undefined
const HOSE = hex(0x2b2f45), GUN = hex(0xffb020)
/** A little behind him and on his right, where the picture is open. */
const place = (t: number): readonly [back: number, right: number] => [-0.4 - 1.3 * Math.min(1, t / 16) + 0.25 * Math.sin(t * 0.11), 1.7 + 1.2 * Math.min(1, t / 20) + 0.35 * Math.sin(t * 0.16)]

export function setLeftover(site: Site, at: V3): void {
  const me: Actor<Over> = {
    id: ID, at, wakes: 130, seen: 120, sudden: true,
    begin: () => ({ ...quiet(), left: null }),
    step(m, s) {
      const r = s.ride, t = s.tick - m.tick
      if (r.kind === 'wheel' && s.moments.some((o) => o.tick === s.tick && o.kind === 'pitstop')) { if (beats(m, s)) m.left = null; return }
      if (t > 200 || m.n < 1) return
      if (which(m, 2) === 1) {
        if (t === 12 || t === 30) say(s, 'clink', 1, r.at, 0.7)
        if (t === 84) say(s, 'lid', 1, r.at, 0.5)
        return
      }
      if (!m.left && t % 17 === 3) say(s, 'quack', 2, r.at, 1)
      if (m.left || (t < DRAGS && !s.fall && !s.held)) return
      const [a, b] = place(t), [c, n] = [Math.cos(r.yaw), -Math.sin(r.yaw)], x = r.at[0] + c * a - n * b, z = r.at[2] + n * a + c * b
      m.left = { at: [x, site.land(x, z), z], yaw: r.yaw, v: r.v * 0.92 }
      say(s, 'gone', 2, m.left.at, 1)
    },
    // As long as it is beside him it is drawn with him: what is so large and near would have to go (draw/way.ts), and one would not see it let go.
    draw(m, sink, s) { if (s.tick - m.tick - DRAGS > BESIDE) sits(sink, s, m) },
  }
  site.actor(me)
}
/** It has let go: round and round it slides until the road has stopped it, and there it sits and has to think. */
function sits(sink: Sink, s: State, m: Over): void {
  const u = s.tick - m.tick - DRAGS
  if (!m.left || which(m, 2) !== 0 || u < 0 || u > SITS) return
  const { at: [x, y, z], yaw, v } = m.left, slides = v * (1 - Math.exp(-u / 26)) * (26 / 60), off = 3.2 * (1 - Math.exp(-u / 20)), hop = u > SITS - 40 ? (u - SITS + 40) / 40 : 0, o: V3 = [x + Math.cos(yaw) * slides + Math.sin(yaw) * off, y + 0.3 * Math.abs(Math.sin(u * 0.3)) * Math.exp(-u / 20) + hop * 2, z - Math.sin(yaw) * slides + Math.cos(yaw) * off]
  const d = duck(sink, sized(turned(o, yaw + 1.4 + 9 * (1 - Math.exp(-u / 24))), 0.86 * (1 - hop)), { live: lives(s, m, 27), nod: 0.25 * Math.sin(u * 0.3) * Math.exp(-u / 70), quack: u < 30 ? 0.6 : 0, flap: Math.exp(-u / 18), mien: { wide: 1 } })
  if (!hop) blank(sink, sized({ ...d.crown, o: add(d.crown.o, d.crown.y, -0.1) }, 0.4))
}
let nut: Sink | null = null
wears(ID, {
  pose(p, s) {
    const m = theirs(s), t = m && m.n > 0 ? s.tick - m.tick : -1
    if (!m || t < 0 || s.fall) return
    if (which(m, 2) === 1 && t > 18 && t < NUT) Object.assign(p, { ...(t > 60 ? FACES.unsure : {}), gaze: [2.2 + t * 0.02, -1.4, 1.5], you: 0 })
  },
  draw(sink, s, _at, shot) {
    const m = theirs(s), t = m && m.n > 0 ? s.tick - m.tick : -1, r = s.ride, near = nearer(shot)
    if (!m || t < 0 || s.fall || r.kind !== 'wheel') return
    const [c, n] = [Math.cos(r.yaw), -Math.sin(r.yaw)], on = (a: number, b: number, y: number): V3 => [r.at[0] + c * a - n * b, r.at[1] + y, r.at[2] + n * a + c * b]
    if (which(m, 2) === 0) {
      if (m.left) return s.tick - m.tick - DRAGS <= BESIDE ? sits(sink, s, m) : undefined
      if (t > DRAGS) return
      const [a, wide] = place(t), b = wide * near, bounce = Math.abs(Math.sin(t * 0.33)) * 0.34, f = turned(on(a, b, 0.04 + bounce), r.yaw + 1.4 + 0.2 * Math.sin(t * 0.21), 0.16 * Math.sin(t * 0.27), 0.4 + 0.14 * Math.sin(t * 0.33))
      const d = duck(sink, sized(f, 0.86), { flap: 0.6 + 0.4 * Math.sin(t * 0.9), quack: 0.35, nod: -0.25, live: lives(s, m, 27), mien: { wide: 1, brow: 0.7 } })
      blank(sink, sized({ ...d.crown, o: add(d.crown.o, d.crown.y, -0.1) }, 0.4))
      // The hose is as tight as a string.
      const hub = on(-0.1, 0.62, 1), bill = add(d.bill.o, d.bill.x, 0.1)
      line(sink, turned([0, 0, 0], 0), hub, bill, 0.05, HOSE, 6, STUFF.rubber)
      line(sink, turned([0, 0, 0], 0), hub, on(0.12, 1.02, 1.05), 0.13, GUN, 8, STUFF.gloss)
      return
    }
    if (t > NUT) return
    nut ??= new Sink()
    if (!nut.n) smalls.nut!.draw(nut)
    // On its edge past him, and then round and round until it lies.
    const k = 3.4, a = -4 + t * 0.115 - Math.max(0, t - 74) * 0.075, b = (1.9 + 0.25 * Math.sin(t * 0.05)) * near, falls = clamp((t - 66) / 60), tip = (1 - falls) ** 1.6, spin = t * 0.34, high = 0.15 * k * tip + 0.02
    const roll: Frame = { o: on(a, b, high + (t < 60 ? 0.12 * Math.abs(Math.sin(t * 0.2)) : 0)), x: [c, 0, n], y: [0, 1, 0], z: [-n, 0, c] }, way = falls > 0 ? spin * 0.6 : 0
    // Its axis: across the road while it rolls, and up once it lies.
    const axis: V3 = falls >= 1 ? [0, 1, 0] : [(-n * Math.cos(way) + c * Math.sin(way)) * tip, Math.sqrt(Math.max(0, 1 - tip * tip)), (c * Math.cos(way) + n * Math.sin(way)) * tip]
    const e = cross(axis, Math.abs(axis[1]) > 0.95 ? roll.x : [0, 1, 0]), l = Math.hypot(...e) || 1, ex = mul(e, 1 / l), ez = cross(ex, axis), x = add(mul(ex, Math.cos(spin)), ez, Math.sin(spin))
    stamp(sink, nut, { o: add(roll.o, axis, -0.06 * k), x, y: axis, z: cross(x, axis) }, k)
  },
})
