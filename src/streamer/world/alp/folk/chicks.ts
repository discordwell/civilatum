import { add, clamp, dice, turned, type V3 } from '../../../deadwatch/ending/mesh'
import { rise } from '../../land/noise'
import { say } from '../../ride/moments'
import { wrap } from '../../ride/tuning'
import type { Actor, State, World } from '../../types'
import { besideHens } from './hens'
import { drawChick } from './shapes/chick'

// Five chicks without a plan: they come after whoever moves, in a row, fall over straw, get up and have to run. At night they are under the hen: five heads, and then none. What one looks like is in shapes/chick.ts.
//
//   site.actor(chicks({ at, home }))      `home`: the ground under her who sits there at night

interface One { at: [number, number, number]; yaw: number; v: number; step: number; /** The tick at which it last fell over, and which way. */ fell: number; side: number; next: number; peeps: number }
interface Me { all: One[]; t: number }
const COUNT = 5, DT = 1 / 60, DOWN = 74, ROW = 2.5
const night = (s: State): boolean => (s.night ?? 0) > 0.6
const under = (w: World, x: number, y: number, z: number): number => w.solid.under(x, y + 1.6, z)?.y ?? y

/** `among`: who stands in their way, where a place has hens with a mind of their own. */
export function chicks({ at, home = at, range = 60, among }: { at: V3; home?: V3; range?: number; among?(s: State): readonly { x: number; z: number }[] }): Actor<Me> {
  /** Each has its place round her, a head between her feathers. */
  const nest = (i: number): V3 => { const a = 0.5 + i * 1.18; return [home[0] + Math.cos(a) * 1.75, home[1], home[2] + Math.sin(a) * 1.75] }
  return {
    id: 'chicks', at, wakes: 130, seen: 260,
    begin: (roll) => ({ t: 0, all: Array.from({ length: COUNT }, (_, i) => ({ at: [at[0] + Math.cos(i * 1.3) * 3, at[1], at[2] + Math.sin(i * 1.3) * 3], yaw: roll() * 6, v: 0, step: roll(), fell: -999, side: 1, next: 200 + roll() * 500, peeps: roll() * 200 })) }),
    step(me, s, w) {
      me.t = s.tick
      const him = s.ride.at, first = me.all[0]!, from = Math.hypot(him[0] - at[0], him[2] - at[2]), moves = Math.abs(s.ride.v) > 1.2 && !s.fall && from < range && Math.hypot(him[0] - first.at[0], him[2] - first.at[2]) < 34, sleeps = night(s)
      me.all.forEach((c, i) => {
        const before = me.all[i - 1], down = s.tick - c.fell < DOWN
        // Whom it is after: he who moves, or who runs before it; and if nobody does, a blade of grass, a stone, nothing.
        const a = dice(Math.floor(s.tick / 170 + i * 0.31) * 7 + i) * 6.283, aim = sleeps ? nest(i) : before && (moves || Math.hypot(before.at[0] - c.at[0], before.at[2] - c.at[2]) > 7) ? before.at : moves ? him : ([at[0] + Math.cos(a) * 7 + Math.cos(i) * 2, 0, at[2] + Math.sin(a) * 7] as const)
        const dx = aim[0] - c.at[0], dz = aim[2]! - c.at[2], far = Math.hypot(dx, dz), stops = sleeps ? 0.2 : before && moves ? ROW : moves ? 4.4 : 1.2
        const v = down || far < stops ? 0 : clamp((far - stops) * 2.2, 0, moves || sleeps ? 8.6 : 2.4)
        const off = wrap(Math.atan2(-dz, dx) - c.yaw)
        c.v += clamp(v - c.v, -20 * DT, 14 * DT)
        if (!down) c.yaw = wrap(c.yaw + clamp(off * 7, -6, 6) * DT * (far > 0.4 ? 1 : 0))
        // They do not stand in one another.
        let px = 0, pz = 0
        for (const o of me.all) if (o !== c) { const ox = c.at[0] - o.at[0], oz = c.at[2] - o.at[2], d = Math.hypot(ox, oz); if (d < 1.5 && d > 1e-3) { px += (ox / d) * (1.5 - d) * 0.12; pz += (oz / d) * (1.5 - d) * 0.12 } }
        if (!sleeps) { const [hx, hz] = besideHens(s, c.at[0], c.at[2], 2.5, '', among?.(s)); px += hx * 0.2; pz += hz * 0.2 }
        const x = c.at[0] + Math.cos(c.yaw) * c.v * DT + px, z = c.at[2] - Math.sin(c.yaw) * c.v * DT + pz, y = under(w, x, c.at[1], z)
        if (Math.abs(y - c.at[1]) < 0.9) c.at = [x, c.at[1] + clamp(y - c.at[1], -0.2, 0.12), z]
        else c.yaw += 0.1
        c.step = (c.step + (c.v * DT) / 0.95) % 1
        if (c.v > 3 && !down && s.tick > c.next) {
          Object.assign(c, { fell: s.tick, side: dice(s.tick) < 0.5 ? -1 : 1, next: s.tick + 260 + dice(s.tick + i) * 640 })
          say(s, 'chick-falls', 1, c.at, 0.7, `${i}`)
        }
        if (s.tick > c.peeps && !sleeps) { c.peeps = s.tick + (moves ? 40 : 130) + dice(s.tick * 3 + i) * 160; say(s, 'chick-peeps', 1, c.at, 0.5, `${i}`) }
      })
    },
    heard(me, s) { me.all.forEach((c, i) => { c.peeps = s.tick + 8 + i * 7 }) }, hears: 30,
    draw(me, sink, s) {
      const him = s.ride.at
      me.all.forEach((c, i) => {
        const t = s.tick - c.fell, falls = t < DOWN ? rise(0, 11, t) * (1 - rise(DOWN - 14, DOWN, t)) : 0, run = clamp(c.v / 5), bears = wrap(Math.atan2(-(him[2] - c.at[2]), him[0] - c.at[0]) - c.yaw), near = Math.hypot(him[0] - c.at[0], him[2] - c.at[2]) < 26
        const [nx, , nz] = nest(i), home_ = night(s) && Math.hypot(c.at[0] - nx, c.at[2] - nz) < 0.7
        // One after the other draws its head in.
        const gone = home_ ? rise(0, 60, ((s.tick + 4000) % 100000) - i * 150 - Math.floor(((s.tick + 4000) % 100000) / 2400) * 2400 - 700) : 0
        if (gone >= 1) return
        const look = home_ ? Math.atan2(-(home[2] - c.at[2]), home[0] - c.at[0]) + Math.PI : c.yaw, o: V3 = [c.at[0] + (home[0] - c.at[0]) * gone * 0.8, c.at[1] - 0.2 * gone, c.at[2] + (home[2] - c.at[2]) * gone * 0.8]
        drawChick(sink, turned(o, look), {
          now: s.tick / 60, seed: i * 7 + 1, step: c.step, run: run * (1 - falls), sits: home_ ? 1 : 0, fell: -1.45 * falls, side: c.side * 0.35 * falls, flaps: run > 0.8 || falls > 0.2 ? 0.8 : 0,
          turn: run < 0.3 && near ? clamp(bears, -1.1, 1.1) : 0, nod: run < 0.3 && near ? 0.25 : 0.06 * Math.sin(s.tick * 0.05 + i), tilt: run < 0.3 && near ? 0.3 * Math.sin(Math.floor(s.tick / 70 + i) * 2.1) : 0,
          gape: clamp(1 - Math.abs(c.peeps - s.tick - 6) / 7), shut: home_ ? 0.7 : 0, squash: clamp(1 - Math.abs(t - 10) / 8) * 0.22,
        })
      })
    },
    body: (me) => me.all.map((c) => ({ shape: 'ball', f: turned(add(c.at, [0, 0.85, 0]), c.yaw), half: [0.6, 0.6, 0.6], floor: 'cloth', v: [Math.cos(c.yaw) * c.v, 0, -Math.sin(c.yaw) * c.v] })),
    hit(me, i, hard, s) { const c = me.all[i]; if (c && s.tick - c.fell > DOWN) { Object.assign(c, { fell: s.tick, side: i % 2 ? 1 : -1 }); say(s, 'chick-falls', 2, c.at, clamp(hard / 6), `${i}`) } },
    where: (me) => me.all[0]!.at,
  }
}
