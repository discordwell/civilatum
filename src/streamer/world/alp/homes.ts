import { add, ball, cross, dice, smooth, sub, tube, turned, unit, type Frame, type RGB, type Ring, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { FEAST, goalOf, liftsOf, meOf, type LiftActor } from '../isle/lift'
import { heightAt } from '../solid'
import type { Actor, Cone, Site, State, World } from '../types'
import type { GuestActor } from './guest'
import { slice, string, type Want } from './slice'
import { ALP } from './stuff'

// Somebody is home. The sun falls on the two of them, a twig comes up beside his door and bends over it, and on that his slice hangs from now on and turns in the wind; round it daisies open one after the other. All of it stays for good: so one sees from afar who lives where, and nobody has written it anywhere.

const wants = (a: LiftActor): Want | null => (a as Partial<GuestActor>).guest?.wants ?? null
/** Seconds after he is there: the twig comes up, his slice hangs, the first daisy opens, and from one to the next. */
const T = { twig: 0.25, up: 0.9, hangs: 0.95, blooms: 1.2, each: 0.13 } as const
const MANY = 13

/** A daisy: a stalk, thin white petals that open, a yellow heart. As high as he is. */
function daisy(sink: Sink, foot: V3, high: number, open: number, seed: number, t: number): void {
  const lean = 0.18 * Math.sin(seed * 2.1) + 0.03 * Math.sin(t * 1.4 + seed), way = seed * 2.4, top: V3 = [foot[0] + Math.cos(way) * lean * high, foot[1] + high, foot[2] + Math.sin(way) * lean * high], mid: V3 = [foot[0] + Math.cos(way) * lean * high * 0.3, foot[1] + high * 0.55, foot[2] + Math.sin(way) * lean * high * 0.3]
  tube(sink, [foot, mid, top].map((o, i): Ring => ({ o, x: [1, 0, 0], z: [0, 0, 1], rx: 0.045 - i * 0.007, rz: 0.045 - i * 0.007 })), { c: [0.32, 0.48, 0.17], stuff: ALP.stalk, segs: 6, caps: false })
  const y = unit([Math.cos(way) * 0.3, 1, Math.sin(way) * 0.3]), x = unit(cross(y, [0, 0, 1])), z = cross(x, y), n = 15, long = 0.42, up = (1 - open) * 1.35 + 0.1
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + seed, d: V3 = [x[0] * Math.cos(a) + z[0] * Math.sin(a), x[1] * Math.cos(a) + z[1] * Math.sin(a), x[2] * Math.cos(a) + z[2] * Math.sin(a)], side = cross(y, d), e = up + 0.12 * Math.sin(i * 2.7 + seed)
    const p = (u: number, w: number): V3 => add(add(add(top, d, 0.08 + long * u * Math.cos(e) * (0.4 + 0.6 * open)), y, 0.03 + long * u * Math.sin(e) - 0.07 * u * u * open), side, w), nrm = unit(add([y[0] * Math.cos(e), y[1] * Math.cos(e), y[2] * Math.cos(e)], d, -Math.sin(e))), low: V3 = [-nrm[0], -nrm[1], -nrm[2]], c: RGB = [0.78, 0.77, 0.75]
    const [a1, b1, a2, b2, a3, b3] = [p(0, -0.02), p(0, 0.02), p(0.6, -0.062), p(0.6, 0.062), p(1, -0.03), p(1, 0.03)]
    sink.quad(a1, b1, b2, a2, nrm, c, ALP.petal); sink.quad(a2, b2, b3, a3, nrm, c, ALP.petal); sink.quad(a2, b2, b1, a1, low, c, ALP.petal); sink.quad(a3, b3, b2, a2, low, c, ALP.petal)
  }
  ball(sink, { o: add(top, y, 0.035), x, y, z }, [0.13, 0.075, 0.13], [0.8, 0.58, 0.08], ALP.petal, 10)
}

/** The twig: out of the ground beside his door, and over it. Its end, for the string. */
function twig(sink: Sink, foot: V3, over: V3, grown: number): V3 {
  const n = 12, way = sub(over, foot), at = (u: number): V3 => [foot[0] + way[0] * u ** 1.7, foot[1] + way[1] * Math.sin((u * Math.PI) / 2) * (1 + 0.1 * Math.sin(u * Math.PI)), foot[2] + way[2] * u ** 1.7], all = Array.from({ length: n + 1 }, (_, i) => at((i / n) * grown))
  tube(sink, all.map((o, i): Ring => { const t = unit(sub(all[Math.min(n, i + 1)]!, all[Math.max(0, i - 1)]!)), x = unit(cross(t, [0.3, 0.1, 1])); return { o, x, z: cross(x, t), rx: 0.085 - 0.055 * (i / n), rz: 0.085 - 0.055 * (i / n) } }), { c: [0.36, 0.26, 0.17], stuff: ALP.bark, segs: 7 })
  // Leaves in pairs, small towards its end.
  for (let i = 3; i < n; i += 2) for (const k of [-1, 1]) {
    const u = (i / n) * grown, o = at(u), t = unit(sub(at(Math.min(1, u + 0.02)), o)), side = unit(cross(t, [0, 1, 0.2])), d = unit(add(add([0, 0, 0], side, k), t, 0.9)), l = 0.46 * (1 - 0.45 * u) * grown, w = cross(d, unit(cross(side, t))), nrm = unit(cross(d, w)), up: V3 = nrm[1] < 0 ? [-nrm[0], -nrm[1], -nrm[2]] : nrm, low: V3 = [-up[0], -up[1], -up[2]], c: RGB = [0.34, 0.52, 0.16]
    const [a, b, e, f] = [o, add(add(o, d, l * 0.5), w, l * 0.24), add(o, d, l), add(add(o, d, l * 0.5), w, -l * 0.24)]
    sink.quad(a, b, e, f, up, c, ALP.leaf); sink.quad(f, e, b, a, low, c, ALP.leaf)
  }
  return all[n]!
}

const homes = new WeakMap<World, Map<string, { foot: V3; over: V3; at: V3 }>>()
/** Where it comes up: beside his door, on the side on which there is ground. */
function doorOf(w: World, s: State, a: LiftActor): { foot: V3; over: V3; at: V3 } | null {
  let all = homes.get(w)
  if (!all) homes.set(w, (all = new Map()))
  const had = all.get(a.id), to = goalOf(w, a.lift, s)
  if (had || !to) return had ?? null
  const turn = dice(a.id.length * 7 + a.id.charCodeAt(0)) * Math.PI * 2, wide = Math.max(1.9, a.lift.reach ?? 0) + 0.5, high = Math.max(a.lift.room ?? 0, a.lift.tall) + 2.6
  let best: V3 | null = null
  for (let k = 0; k < 8 && !best; k++) { const b = turn + (k * Math.PI) / 4, x = to[0] + Math.cos(b) * wide, z = to[2] + Math.sin(b) * wide, y = w.solid.under(x, to[1] + 1.5, z)?.y; if (y !== undefined && Math.abs(y - to[1]) < 1.2) best = [x, y - 0.1, z] }
  const foot = best ?? [to[0] + Math.cos(turn) * wide, to[1] - 0.1, to[2] + Math.sin(turn) * wide], one = { foot, over: [to[0] + (foot[0] - to[0]) * 0.3, to[1] + high, to[2] + (foot[2] - to[2]) * 0.3] as V3, at: to }
  all.set(a.id, one)
  return one
}

export function welcomes(site: Site): void {
  const those = (w: World, s: State): { a: LiftActor; t: number }[] => liftsOf(w).flatMap((a) => { const me = meOf(s, a.id); return me?.does === 'there' ? [{ a, t: me.got === undefined ? 1e3 : (s.tick - me.since) / 60 }] : [] })
  let world: World | null = null
  const actor: Actor<{ n: number }> = {
    id: 'alp.homes', at: [0, 0, 0], wakes: 1e4, seen: 1e4, roams: true,
    begin: () => ({ n: 0 }),
    step(_me, _s, w) { world = w },
    // The sun is on the two of them.
    lights: (_me, s): Cone[] => (world ? those(world, s) : []).flatMap(({ a, t }) => {
      const k = Math.min(1, t * 1.6, (FEAST + 0.6 - t) * 1.1), door = k > 0 && doorOf(world!, s, a)
      return door ? [{ at: door.at, r: 3.4 + (a.lift.reach ?? 1) * 0.5, high: 15, hue: [2 * k, 1.56 * k, 0.94 * k], air: 0.3 * k }] : []
    }),
    draw(_me, sink, s, shot, w) {
      for (const { a, t } of those(w, s)) {
        const door = doorOf(w, s, a), want = wants(a)
        if (!door || Math.hypot(door.at[0] - shot.at[0], door.at[2] - shot.at[2]) > 130) continue
        const u = (t - T.twig) / T.up, grown = u >= 1 ? 1 + 0.05 * Math.exp(-(u - 1) * 5) * Math.sin((u - 1) * 14) : smooth(u), end = grown > 0.03 ? twig(sink, door.foot, door.over, Math.min(1, grown)) : null
        if (end && want && t > T.hangs) {
          const r = 0.52, fell = 1 - Math.exp(-(t - T.hangs) * 6), now = s.tick / 60, seed = a.id.length, spin = 0.5 * Math.sin(now * 0.7 + seed) + 0.25 * Math.sin(now * 1.3 + seed * 2) + 5 * Math.exp(-(t - T.hangs) * 1.6), f: Frame = turned([end[0], end[1] - 0.25 - (r + 0.5) * fell, end[2]], spin + seed, 0, 0.06 * Math.sin(now * 1.9 + seed))
          slice(sink, f, want, r)
          string(sink, end, end, f, r)
        }
        for (let i = 0; i < MANY; i++) {
          const q = (n: number): number => dice(a.id.charCodeAt(1) * 31 + i * 5 + n), b = (i / MANY) * Math.PI * 2 + q(1) * 0.4, far = (a.lift.reach ?? 1) + 1.4 + q(2) * 1.6, x = door.at[0] + Math.cos(b) * far, z = door.at[2] + Math.sin(b) * far, open = smooth((t - T.blooms - i * T.each) / 0.55)
          if (open > 0.02) daisy(sink, [x, heightAt(w.land, x, z) - 0.05, z], (0.75 + q(3) * 0.7) * (0.5 + 0.5 * open), open, i + a.id.length, s.tick / 60)
        }
      }
    },
  }
  site.actor(actor)
}
