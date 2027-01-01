import { add, dice, mul, tube, turned, unit, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { hash, mix } from '../../../land/noise'
import { say } from '../../../ride/moments'
import { DT, G } from '../../../ride/tuning'
import type { LooseKind, Site, State } from '../../../types'
import { ALP } from '../../stuff'
import { flat, ROOFS, TRUNKS } from './plan'

// Spruce cones, as large as he is. Some lie about, and he can push them; and now and then one comes down: one hears it long before, from branch to branch.

/** A cone lies along x, its tip ahead: so long is half of it, and so thick. */
const HALF = 1.25, THICK = 0.47
const SCALE: readonly RGB[] = [[0.5, 0.32, 0.18], [0.42, 0.26, 0.15], [0.57, 0.38, 0.22]]
export function cone(s: Sink, f: Frame, rows = 13, each = 9): void {
  const at = (x: number, r: number, a: number): V3 => add(add(add(f.o, f.x, x), f.y, Math.cos(a) * r), f.z, Math.sin(a) * r)
  // What the scales stand on, and its tip.
  tube(s, [[-HALF, 0.12], [-HALF * 0.7, THICK * 0.72], [HALF * 0.2, THICK * 0.7], [HALF * 0.8, THICK * 0.42], [HALF * 1.02, 0.05]].map(([x, r]) => ({ o: at(x!, 0, 0), x: f.y, z: f.z, rx: r!, rz: r! })), { c: [0.24, 0.15, 0.09], stuff: ALP.split, segs: 8 })
  s.room(rows * each * 9)
  for (let j = 0; j < rows; j++) for (let i = 0; i < each; i++) {
    const u = (j + 0.5) / rows, x = mix(-HALF * 0.94, HALF * 0.82, u), r = THICK * Math.sin(Math.PI * Math.min(1, 0.14 + 0.82 * u)) ** 0.62, a = ((i + 0.5 * (j % 2) + 0.1 * dice(i * 7 + j)) / each) * 2 * Math.PI, w = (2.5 / each) * 1.25, long = (HALF * 3.5) / rows, open = 1.12 + 0.14 * dice(i + j * 13), c = SCALE[(i * 5 + j * 3) % 3]!
    // Each scale lies over the next, and its edge stands off a little.
    const root0 = at(x - long * 0.4, r * 0.8, a - w), root1 = at(x - long * 0.4, r * 0.8, a + w), side0 = at(x + long * 0.3, r * open, a - w * 0.9), side1 = at(x + long * 0.3, r * open, a + w * 0.9), tip = at(x + long * 0.72, r * open * 0.98, a), n = unit(add(add(mul(f.y, Math.cos(a)), f.z, Math.sin(a)), f.x, 0.25)), dark = mul(c, 0.42), pale = mul(c, 1.25)
    for (const [p, k] of [[root0, dark], [root1, dark], [side1, c], [root0, dark], [side1, c], [side0, c], [side0, c], [side1, c], [tip, pale]] as const) s.corner(...p, ...n, k, ALP.split)
  }
}
export const CONE: LooseKind = {
  id: 'wood.cone', shape: 'post', half: [THICK, HALF, THICK], mass: 0.16, bounce: 0.3, noise: 'cone', back: 90, seen: 110, plain: 34,
  draw: (s) => cone(s, { o: [0, 0, 0], x: [0, 1, 0], y: [1, 0, 0], z: [0, 0, 1] }), far: (s) => cone(s, { o: [0, 0, 0], x: [0, 1, 0], y: [1, 0, 0], z: [0, 0, 1] }, 6, 5),
}

export const FALLS = 'wood.falls'
interface Me { /** The next time by itself; the tick it began to fall; where to, and from how high; how it lies. */ next: number; from: number; to: V3; yaw: number; on: boolean }
/** Metres it falls; and at which of them it hits a branch. */
const HIGH = 74, KNOCKS = [70, 55, 47, 31] as const, DRAG = 0.16
/** How far down it is after so many seconds, slowed by the air; and after how many it is there. */
const down = (t: number): number => (G / DRAG) * t + (G / DRAG ** 2) * (Math.exp(-DRAG * t) - 1)
const LANDS = (() => { let t = 0; while (down(t) < HIGH) t += DT; return t })()
export const drops = (s: State): void => {
  const me = s.cast[FALLS] as Me | undefined
  if (me && (!me.on || s.tick - me.from > 700)) me.next = Math.min(me.next, -1)
}
export function cones(site: Site): void {
  for (const [i, [x, z]] of ([[-191, -178], [-203, -166.5], [-214, -174], [-229, -200], [-244, -205], [-194, -205], [-181, -209], [-238, -231], [-219, -238], [-257, -190], [-190, -232], [-166, -188]] as const).entries()) site.loose(CONE, x, z, { y: THICK * 0.9, yaw: i * 2.3, tilt: [Math.PI / 2, 0], size: 1 })
  site.actor<Me>({
    id: FALLS, at: [-212, 74, -200], wakes: 130, seen: 130,
    begin: (roll) => ({ next: 500 + Math.floor(roll() * 500), from: 0, to: [0, 0, 0], yaw: 0, on: false }),
    step(me, s, w) {
      const { ride } = s, t = (s.tick - me.from) * DT
      if (me.on) {
        for (const k of KNOCKS) if (HIGH - down(t) < k && HIGH - down(t - DT) >= k) say(s, 'knock', 1, [me.to[0], me.to[1] + k, me.to[2]], 0.4 + 0.6 * (1 - k / HIGH))
        if (t >= LANDS && t - DT < LANDS) say(s, 'cone', 3, me.to, 0.9)
        if (t > 34 && flat([me.to[0], me.to[2]], [ride.at[0], ride.at[2]]) > 30) me.on = false
      }
      if (s.tick < me.next || (me.on && t < LANDS + 1.5)) return
      const now = me.next < 0
      me.next = s.tick + 900 + Math.floor(hash(s.tick, 7) * 900)
      if (s.fall || s.held || s.rail) return
      // A good way before him, and never on him: but whoever has teased the squirrel gets it close.
      const go = ride.v * (now ? 1.4 : LANDS) + (now ? 3.4 : 7), a = ride.yaw + (hash(s.tick, 3) - 0.5) * 0.7, x = ride.at[0] + Math.cos(a) * go, z = ride.at[2] - Math.sin(a) * go
      if (!ROOFS.some(([p, q, r]) => flat([x, z], [p, q]) < r - 8) || TRUNKS.some((o) => flat([x, z], [o.x, o.z]) < o.r * 2.2)) return
      const ground = w.solid.under(x, ride.at[1] + 6, z)
      if (!ground) return
      Object.assign(me, { on: true, from: now ? s.tick - Math.round((LANDS - 1.4) / DT) : s.tick, to: [x, ground.y, z], yaw: hash(s.tick, 5) * 6.28 })
    },
    draw(me, sink, s) {
      if (!me.on) return
      const t = (s.tick - me.from) * DT, left = HIGH - down(Math.min(t, LANDS)), [x, y, z] = me.to
      if (t < LANDS) return cone(sink, turned([x, y + left + THICK, z], me.yaw + t * 1.3, t * 5.1, t * 3.7))
      // It jumps twice, lower each time, and rolls on to its side.
      const u = t - LANDS, v1 = 5.2, h1 = (2 * v1) / G, v2 = 2.4, h2 = (2 * v2) / G, high = u < h1 ? v1 * u - (G * u * u) / 2 : u < h1 + h2 ? v2 * (u - h1) - (G * (u - h1) ** 2) / 2 : 0, on = Math.min(u, h1 + h2), side = on * 1.7
      cone(sink, turned([x + Math.cos(me.yaw) * side, y + THICK * 0.86 + high, z - Math.sin(me.yaw) * side], me.yaw + 0.7, Math.max(0, 1 - u / (h1 + h2)) * 9, 0.12 + Math.max(0, 1 - u / (h1 + h2)) * 5))
    },
  })
}
