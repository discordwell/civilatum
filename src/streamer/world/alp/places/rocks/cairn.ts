import { add, along, box, dice, sub, tube, turned, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { clamp, hills, mix, rise } from '../../../land/noise'
import { say } from '../../../ride/moments'
import { wrap } from '../../../ride/tuning'
import type { Body, Many, Prop, Site, State } from '../../../types'
import { bell } from '../../bells'
import { ALP } from '../../stuff'
import { rock } from '../alp/forms'
import { skin } from '../yard/form'
import { thing } from '../yard/lay'
import { lumps, stone, type Stone } from './skin'

// Nine stones, one on the other, each put there by somebody who had come up. They lie round in a spiral, each a sixth of a turn further than the one below, and as each leans a little one can ride up on them: from stone to stone, and each gives under him.

export const CAIRN = { x: 141, z: -274, y: 99.4 } as const
const TURN = Math.PI / 3, FIRST = (278 + 30) * (Math.PI / 180), LEANS = 0.2, STEP = 0.22
interface Slab { f: Frame; half: V3; round: number; /** The angle of its middle, and how far from the axis one rides on it. */ a: number; r: number; high: number }
const SLABS: readonly Slab[] = (() => {
  const out: Slab[] = []
  let high = CAIRN.y + 0.2 + 0.1 * 6.4
  for (let i = 0; i < 9; i++) {
    const r = 6.4 - 0.43 * i, a = FIRST + i * TURN
    if (i) high += LEANS * 0.5 * (r + 0.43 + r) + STEP
    const thick = i ? 0.2 * r + 0.55 : 1.6, back = 0.34 * r, out_ = r + 1.2, ahead = r * 0.5 + (i < 8 ? 1.7 : 1.2), behind = r * 0.5 + 0.12
    const v = (out_ - back) / 2, u = (ahead - behind) / 2, f0 = turned([0, 0, 0], Math.atan2(-Math.cos(a), -Math.sin(a)), 0, Math.atan(LEANS))
    // Its middle: from the axis so far out, so far on; and its top goes through (r, high).
    const o: V3 = [CAIRN.x + Math.cos(a) * v - Math.sin(a) * u, high + LEANS * u, CAIRN.z + Math.sin(a) * v + Math.cos(a) * u]
    out.push({ f: { ...f0, o: add(o, f0.y, -thick / 2) }, half: [(ahead + behind) / 2, thick / 2, (out_ + back) / 2], round: 24 - i, a, r, high })
  }
  return out
})()
/** The way up, a point every ten degrees. */
const WAY: readonly V3[] = [[CAIRN.x - 16, CAIRN.y, CAIRN.z - 12], [CAIRN.x - 10.5, CAIRN.y, CAIRN.z - 8.9], [CAIRN.x - 5, CAIRN.y, CAIRN.z - 6.9], ...SLABS.flatMap(({ a, r, high }, i) => [-25, -15, -5, 5, 15, 25].map((d): V3 => { const b = a + (d * Math.PI) / 180, k = r - (0.43 * d) / 60; return [CAIRN.x + Math.cos(b) * k, high + LEANS * k * Math.sin((d * Math.PI) / 180) + (i ? 0 : 0), CAIRN.z + Math.sin(b) * k] }))]
/** How far round he is, in degrees, from the first stone (308) to the uppermost (788); before the first one and beside it he is at less than that. */
export function roundOf([x, y, z]: V3): number {
  const a = (Math.atan2(z - CAIRN.z, x - CAIRN.x) * 180) / Math.PI, first = SLABS[0]!.high, about = 308 + (480 * (y - first)) / (SLABS[8]!.high - first)
  return a + 360 * Math.round((about - a) / 360)
}
const SKIN: RGB = [0.52, 0.51, 0.49]
const slab = ({ half: [x, y, z], round }: Slab, i: number): Stone => ({ seed: 300 + i * 17, r: [x * 1.02, y * 1.02, z * 1.02], round, rough: 0.34,
  planes: [[[1, 0, 0], 1], [[-1, 0, 0], 1], [[0, 1, 0], 1], [[0, -1, 0], 1], [[0, 0, 1], 1], [[0, 0, -1], 1], [[1, 0, 1], 1.18 + 0.1 * Math.sin(i * 3)], [[-1, 0, 1], 1.22 + 0.1 * Math.sin(i * 5)], [[1, 0, -1], 1.15], [[-1, 0, -1], 1.14], [[1, 0.35, 0.3], 1.05], [[-0.3, -0.5, 1], 1.02]] })
const PROPS: readonly Prop[] = SLABS.map((it, i) => ({
  id: `cairn${i}`, seen: 900,
  draw: (s) => stone(s, slab(it, i), 14, (p, n) => { const k = 0.9 + 0.14 * lumps(p, 2.6, i) + 0.07 * n[1] + 0.12 * (((i * 7) % 5) / 4 - 0.5); return [SKIN[0] * k, SKIN[1] * k, SKIN[2] * k] }, ALP.rock),
  far: (s) => stone(s, slab(it, i), 5, SKIN, ALP.rock),
}))
/** How each has tipped, along and across, and how fast; and on which he is. */
interface Me { tips: [number, number, number, number][]; on: number }
const tipped = ({ f }: Slab, [a, b]: readonly number[]): Frame => {
  const y = add(add(f.y, f.x, a!), f.z, b!), l = Math.hypot(...y), up: V3 = [y[0] / l, y[1] / l, y[2] / l], x = add(f.x, up, -(f.x[0] * up[0] + f.x[1] * up[1] + f.x[2] * up[2])), k = Math.hypot(...x), ax: V3 = [x[0] / k, x[1] / k, x[2] / k]
  return { o: f.o, x: ax, y: up, z: [ax[1] * up[2] - ax[2] * up[1], ax[2] * up[0] - ax[0] * up[2], ax[0] * up[1] - ax[1] * up[0]] }
}
export function cairn(site: Site): void {
  site.actor<Me>({
    id: 'rocks.cairn', at: [CAIRN.x, CAIRN.y + 5, CAIRN.z], wakes: 500, seen: 900,
    begin: () => ({ tips: SLABS.map(() => [0, 0, 0, 0]), on: -1 }),
    step(me, s) {
      const on = under(me, s)
      if (on !== me.on && on >= 0) say(s, 'knock', 1, SLABS[on]!.f.o, 0.35 + 0.05 * on, 'stone')
      me.on = on
      if (on >= 0) leads(s, on)
      me.tips.forEach((t, i) => {
        const { f, half } = SLABS[i]!
        let [a, b] = [0, 0]
        if (i === on) {
          const d: V3 = [s.ride.at[0] - f.o[0], s.ride.at[1] - f.o[1], s.ride.at[2] - f.o[2]]
          // It gives towards where he stands, those higher up more.
          a = (0.02 + 0.003 * i) * clamp((d[0] * f.x[0] + d[1] * f.x[1] + d[2] * f.x[2]) / half[0], -1, 1)
          b = (0.028 + 0.004 * i) * clamp((d[0] * f.z[0] + d[1] * f.z[1] + d[2] * f.z[2]) / half[2], -1, 1)
        }
        t[2] += ((a - t[0]) * 90 - 7 * t[2]) / 60
        t[3] += ((b - t[1]) * 90 - 7 * t[3]) / 60
        t[0] += t[2] / 60
        t[1] += t[3] / 60
      })
    },
    draw() {},
    copies: (me) => me.tips.map((t, i): Many => { const f = tipped(SLABS[i]!, t); return { prop: PROPS[i]!, n: 1, at: Float32Array.from([...f.o, ...f.x, ...f.y, ...f.z]) } as unknown as Many }),
    body: (me): Body[] => me.tips.map((t, i) => ({ shape: 'box', f: tipped(SLABS[i]!, t), half: SLABS[i]!.half, floor: 'stone' })),
  })
  // What does not give lies a hand below what does: for whoever looks for a wall, or for ground to stand on.
  site.draw((s) => { for (const { f, half } of SLABS) box(s, { ...f, o: add(f.o, f.y, -0.12) }, [half[0] * 0.97, half[1], half[2] * 0.97], SKIN, ALP.rock) }, { solid: 'only', floor: 'stone' })
  site.way({ id: 'cairn', points: WAY, pull: 2.2 })
  // The lowest one has sunk in: earth and moss have grown up against its edge, here as far as its upper side and there not quite, and on them lie a few wedges that frost has split off. (It had lain on bare rock with an even rim a hand high all round, like a sheet of plywood: an art director, 2027-01-02.)
  site.draw((s) => {
    const { f, half } = SLABS[0]!, N = 44, ROWS = [-0.5, 0, 0.3, 0.66, 1] as const, many = (i: number): number => ((i % N) + N) % N
    const rim = Array.from({ length: N }, (_, i) => {
      const a = (i / N) * Math.PI * 2, [c, n] = [Math.cos(a), Math.sin(a)], k = (Math.abs(c) ** 4 + Math.abs(n) ** 4) ** (-1 / 4) * 0.97, at = add(add(add(f.o, f.y, half[1]), f.x, c * k * half[0]), f.z, n * k * half[2]), d: V3 = [at[0] - f.o[0], 0, at[2] - f.o[2]], l = Math.hypot(d[0], d[2])
      // Where it stands out of the ground higher than that one sees how thick it is.
      const stands = at[1] - site.land(at[0], at[2]), up = Math.max(-0.1, mix(stands + 0.01 + 0.06 * hills(c * 4, n * 4, 81), 0.2 + 0.08 * hills(c * 2, n * 2, 81), rise(0.4, 0.66, stands)))
      return { at, out: [d[0] / l, 0, d[2] / l] as V3, up, far: 0.75 + Math.max(0, up) * 2.6 + 0.3 * hills(c * 3, n * 3, 82) }
    })
    const point = (i: number, j: number): V3 => {
      const { at, out, up, far } = rim[many(i)]!, k = ROWS[j]!, x = at[0] + out[0] * k * far, z = at[2] + out[2] * k * far, low = site.land(x, z)
      // (Its inner seam goes down into the stone, or it looks out where that falls away behind its edge.)
      return [x, low - 0.06 - (k < 0 ? 0.34 : 0) + (up + 0.06) * (k <= 0 ? 1 : (1 - k) ** 1.5) + (k > 0 && k < 1 ? 0.07 * hills(x * 1.6, z * 1.6, 83) : 0), z]
    }
    skin(s, N, ROWS.length - 1, (u, v) => point(Math.round(u * N), Math.round(v * (ROWS.length - 1))), { stuff: ALP.moss, c: (_u, _v, p) => { const k = 0.86 + 0.3 * hills(p[0] * 0.9, p[2] * 0.9, 84); return [0.34 * k, 0.37 * k, 0.15 * k] } })
    for (let i = 0; i < N; i += 3) if (dice(i * 7 + 1) > 0.42 && Math.hypot(rim[i]!.at[0] - WAY[2]![0], rim[i]!.at[2] - WAY[2]![2]) > 2.6) {
      const size = 0.24 + 0.46 * dice(i * 11) ** 1.8, [x, y, z] = point(i, dice(i) < 0.5 ? 2 : 3)
      rock(s, turned([x, y + 0.08 * size, z], i * 2, 0.5 * (dice(i + 40) - 0.5), 0.5 * (dice(i + 60) - 0.5)), [size * (1 + 0.5 * dice(i + 9)), size * 0.55, size * 0.75], 330 + i, { net: [12, 7], root: 0.6, faces: 6 })
    }
  }, { seen: 90 })
  // Two forked sticks of larch, wedged between the last stones, and in the forks the yoke of the bell.
  // From the north-east, from where one sees it ring (games/alp/views.ts), the bell hangs between them and neither stands before it.
  const last = SLABS[8]!, out: V3 = [Math.cos(last.a), 0, Math.sin(last.a)], side: V3 = [-out[2], 0, out[0]], size = 2.2, o: V3 = [CAIRN.x - out[0] * 0.35, last.high + 5.1, CAIRN.z - out[2] * 0.35], bark: RGB = [0.42, 0.36, 0.3]
  // Each is a thing of its own, or of one that stands before him only the lower half had gone, and the upper one hung in the air (the lead, 2027-01-01).
  for (const k of [-1, 1]) {
    const stick = (s: Sink): void => {
      const head: V3 = [out[0] * k * 0.7 * size, 0.03 * size, out[2] * k * 0.7 * size], foot = add(footOf(add(o, out, k * (k > 0 ? 1.75 : 2)), out), o, -1)
      // (As it grew, in bows: of ten straight pieces it had been a folding rule.)
      const at = (i: number): V3 => { const u = i / 10; return add(add(add(foot, sub(head, foot), u), out, 0.13 * Math.sin(i * 1.3 + k)), side, 0.12 * Math.cos(i * 1.7 + k * 2) * Math.sin(u * 3.1)) }, line = Array.from({ length: 41 }, (_, i) => at(i / 4))
      tube(s, along(line, (u) => 0.27 * (1 - 0.35 * u) * (1 + 0.14 * Math.sin(u * 21 + k))), { c: bark, stuff: ALP.bark, segs: 10, wave: (a, i) => 0.1 * Math.sin(a * 2 + i / 4) + 0.06 * Math.sin(a * 5 - i / 4) })
      for (const q of [-1, 1]) tube(s, along([add(head, [0, 1, 0], -0.35), add(add(head, side, q * 0.3), [0, 1, 0], 0.08), add(add(head, side, q * 0.36), [0, 1, 0], 0.65)], (u) => 0.16 - 0.08 * u), { c: bark, stuff: ALP.bark, segs: 7 })
      for (const i of [3, 6]) tube(s, along([at(i), add(at(i), [Math.sin(i + k), 0.5, Math.cos(i * 2 + k)], 0.5)], (u) => 0.08 - 0.05 * u), { c: bark, stuff: ALP.bark, segs: 6 })
    }
    thing(site, `cairn.stick.${k}`, o, 0, { draw: stick, solid: stick, floor: 'wood', seen: 500 })
  }
  bell(site, { id: 'cairn', at: o, note: 10, yaw: Math.atan2(-out[2], out[0]) })
}
/** Where a stick stands that comes down about there: on whatever stone lies under it, or under the next point farther out, and wedged into that. The uppermost ends before the axis of them all: one of the two had stood on air (2027-01-01). */
function footOf(from: V3, out: V3): V3 {
  for (let d = 0; d < 3; d += 0.2) {
    const [x, , z] = add(from, out, d)
    for (let i = 8; i >= 0; i--) {
      const { f, half } = SLABS[i]!, top = add(f.o, f.y, half[1]), y = top[1] - ((x - top[0]) * f.y[0] + (z - top[2]) * f.y[2]) / f.y[1], off: V3 = [x - f.o[0], y - f.o[1], z - f.o[2]], along_ = (a: V3): number => Math.abs(off[0] * a[0] + off[1] * a[1] + off[2] * a[2])
      if (along_(f.x) < half[0] - 0.45 && along_(f.z) < half[2] - 0.45) return [x, y - 0.4, z]
    }
  }
  return [from[0], SLABS[8]!.high - 0.7, from[2]]
}
/** Up there everybody goes at a walk, and round: hands off he follows the stones, and whoever steers does it himself. */
function leads(s: State, on: number): void {
  const r = s.ride
  if (r.kind !== 'wheel' || r.v < 0.3) return
  const { a, r: far } = SLABS[on]!, b = Math.atan2(r.at[2] - CAIRN.z, r.at[0] - CAIRN.x), d = wrap(b - a), going = Math.cos(r.yaw) * -Math.sin(b) - Math.sin(r.yaw) * Math.cos(b)
  // So slowly nobody could keep a wheel up on a stone that gives, if he were not careful: he is.
  r.help = Math.max(r.help, 6)
  const most = on === 8 && d > 0.1 ? 1.3 : 3.5
  if (r.v > most) r.v += (most - r.v) * 0.09
  // Down again he goes as he likes.
  if (s.input.lean < -0.1 || going < 0.2) return
  const off = Math.hypot(r.at[0] - CAIRN.x, r.at[2] - CAIRN.z) - (far - 0.43 * clamp(d / TURN + 0.0, -0.5, 0.5)), want = wrap(-Math.atan2(Math.cos(b), -Math.sin(b)) - clamp(off * 0.45, -0.7, 0.7) - r.yaw)
  r.yaw += clamp(want * 0.12, -0.034, 0.034) * clamp(r.v)
}
function under(me: Me, s: State): number {
  if (s.fall || s.ride.air) return -1
  const [x, y, z] = s.ride.at
  for (let i = 8; i >= 0; i--) {
    const { f, half } = SLABS[i]!, d: V3 = [x - f.o[0], y - f.o[1], z - f.o[2]], on = (a: V3): number => d[0] * a[0] + d[1] * a[1] + d[2] * a[2]
    if (Math.abs(on(f.x)) < half[0] && Math.abs(on(f.z)) < half[2] && Math.abs(on(f.y) - half[1]) < 0.7) return i
  }
  return -1
}
