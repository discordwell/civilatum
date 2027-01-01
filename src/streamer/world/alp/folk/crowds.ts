import { add, clamp, dice, Sink, smooth, stamp, turned, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import type { Lump } from '../../cast/craft/clay'
import { figure, type Figure } from '../../cast/craft/figure'
import { at } from '../../cast/paint'
import type { LiftPose } from '../../isle/pose'
import { say } from '../../ride/moments'
import type { Herd, Site, State, World } from '../../types'
import { along, middle } from '../stream'
import { ROADS as PATHS } from '../ways'
import { ANT } from './insects'
import { skinOf } from './kit'
import { marmot } from './marmot'
import { looking, Pen, rolled, sizedBy } from './pen'

// Those who are never alone: the ants, each with something that is too large for him; the trout in the pools; and the marmots among the rocks, of whom one always keeps watch.

// ---- the ants

const one = { bones: { it: [0, 0, 0] as V3 }, folds: 0.4 }
/** A crumb of a cheese that everybody knows; a seed; a petal; a leaf that he holds up like a sail, and the wind likes it; a piece of straw; and one of their own. */
export const LOADS: readonly Figure[] = [
  figure({ ...one, id: 'alp.load.crumb', cell: 0.05, reach: 0.5, paints: { it: 0xf0be4a }, skins: [{ stuff: 'wetskin', paint: 'it', soft: 0.02, lumps: [{ at: [0, 0.24, 0], r: [0.3, 0.24, 0.27], box: 0.07, turn: [0.5, 0.2, 0.15] }, { at: [0.2, 0.42, 0.1], r: 0.15, cut: true, soft: 0.02 }, { at: [-0.24, 0.2, -0.2], r: 0.13, cut: true, soft: 0.02 }, { at: [0.05, 0.12, 0.3], r: 0.1, cut: true, soft: 0.02 }], rough: (p) => 0.012 * Math.sin(p[0] * 31) * Math.sin(p[1] * 27) * Math.sin(p[2] * 29) }] }) as unknown as Figure,
  figure({ ...one, id: 'alp.load.seed', cell: 0.05, reach: 0.7, paints: { dark: 0x2c2622, pale: 0xd8ccb4 }, skins: [{ stuff: 'chitin', paint: ['dark', 'pale'], worn: 0.7, soft: 0.04, patch: (p) => Math.abs(((p[2] * (1.2 + p[0]) * 7 + 9.5) % 1) - 0.5) * 0.12 - 0.012, lumps: [{ at: [0, 0.17, 0], r: [0.5, 0.12, 0.2] }, { at: [-0.2, 0.17, 0], r: [0.32, 0.13, 0.24] }] }] }) as unknown as Figure,
  figure({ ...one, id: 'alp.load.petal', cell: 0.05, reach: 1, paints: { it: 0xc8371f, dark: 0x5a1410 }, skins: [{ stuff: 'wing', paint: ['it', 'dark'], patch: (p) => p[0] + 0.24, warp: (p) => [p[0], 0.16 + 0.5 * Math.max(0, p[0] + 0.35) ** 2 + 0.28 * p[2] * p[2] + 0.02 * Math.sin(p[2] * 22), p[2]], sheet: { at: [0.1, 0.16, 0], out: [0, 1, 0], up: [0, 0, 1], outline: Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * Math.PI * 2, c = Math.cos(a); return [-0.46 * c, 0.42 * Math.sin(a) * (0.7 - 0.38 * c)] as const }), thick: 0.012 } }] }) as unknown as Figure,
  figure({ ...one, id: 'alp.load.leaf', cell: 0.05, reach: 1.4, paints: { it: 0x6f9a38, pale: 0xa9c25c }, skins: [{ stuff: 'wing', paint: ['it', 'pale'], seam: (p) => Math.min(Math.abs(p[2]), Math.abs(((((p[1] - Math.abs(p[2]) * 0.7) * 6) % 1) + 1) % 1 - 0.5) * 0.16) * 0.6, warp: (p) => [0.14 * Math.sin(p[1] * 2.6) + 0.25 * p[2] * p[2], p[1], p[2]], sheet: { at: [0, 0.7, 0], out: [1, 0, 0], up: [0, 1, 0], outline: Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * Math.PI * 2, s = Math.sin(a); return [0.36 * Math.cos(a) * (1 - 0.45 * s) * (1 + 0.05 * Math.cos(a * 9)), 0.6 * s] as const }), thick: 0.012 } }, { stuff: 'wing', paint: 'pale', line: { path: (t) => [0.02, 0.18 * t, 0], r: 0.022, steps: 3, sides: 5 } }] }) as unknown as Figure,
  figure({ ...one, id: 'alp.load.straw', cell: 0.06, reach: 1.9, paints: { it: 0xcdb273, end: 0xeadcae }, skins: [{ stuff: 'beech', worn: -1, paint: ['it', 'end'], up: [1, 0, 0], patch: (p) => 1.66 - p[0], line: { path: (t) => [2.2 * t - 0.5, 0.17 + 0.12 * t + 0.03 * Math.sin(t * 7), 0], r: (t) => 0.04 + 0.008 * Math.exp(-(((t - 0.55) / 0.02) ** 2)), steps: 14, sides: 9 } }] }) as unknown as Figure,
  figure({ ...one, id: 'alp.load.egg', cell: 0.05, reach: 0.4, paints: { it: 0xeee6d2 }, skins: [{ stuff: 'wetskin', paint: 'it', soft: 0.03, lumps: [{ at: [0, 0.14, 0], r: [0.26, 0.15, 0.15] }, { at: [-0.1, 0.14, 0], r: 0.155 }] }] }) as unknown as Figure,
]
/** Their roads: along a path of ours and slowly over it, on bare earth, where one has to see them: which path, from and to so many metres along it, and how far beside its middle at either end. */
const ROADS: readonly (readonly [path: string, from: number, to: number, aside: number])[] = [['to-edge', 32, 66, 1.3], ['round', 846, 880, -2.2], ['round', 88, 124, 2.2]]
/** A point of a path, so many metres along it and beside its middle. */
function onPath(id: string, along_: number, aside: number): V3 {
  const p = PATHS.find((r) => r.id === id)!.points as readonly (readonly [number, number])[]
  let left = along_
  for (let i = 1; i < p.length; i++) {
    const [a, b] = [p[i - 1]!, p[i]!], l = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (left <= l || i === p.length - 1) { const u = left / l; return [a[0] + (b[0] - a[0]) * u - ((b[1] - a[1]) / l) * aside, 0, a[1] + (b[1] - a[1]) * u + ((b[0] - a[0]) / l) * aside] }
    left -= l
  }
  return [0, 0, 0]
}
const ANTS = 26, STRIDE = 1.15
interface AntsMe { tick: number; him: V3 }
function ants(site: Site, n: number): void {
  const [path, first, last, aside] = ROADS[n]!, from = onPath(path, first, -aside), to = onPath(path, last, aside), dx = to[0] - from[0], dz = to[2] - from[2], long = Math.hypot(dx, dz), pen = new Pen(ANT as unknown as Figure), loads = LOADS.map((l) => new Pen(l))
  let world: World | null = null
  const line: { x: number; y: number; z: number }[] = []
  const lay = (w: World): void => { for (let i = 0; i <= 60; i++) { const u = i / 60, k = Math.sin(u * 9 + n) * 0.5 + Math.sin(u * 23) * 0.2, [x, , z] = onPath(path, first + (last - first) * u, aside * (2 * u - 1) + k); line.push({ x, y: w.solid.under(x, 300, z)?.y ?? 0, z }) } }
  const place = (d: number, side: number, him: V3): V3 => {
    const u = clamp(d / long, 0, 0.9999) * 60, i = Math.floor(u), a = line[i]!, b = line[i + 1]!, k = u - i, p: V3 = [a.x + (b.x - a.x) * k - (dz / long) * side, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k + (dx / long) * side]
    // He stands on their road: then it goes round him.
    const ox = p[0] - him[0], oz = p[2] - him[2], far = Math.hypot(ox, oz) || 0.01, push = Math.abs(p[1] - him[1]) < 2.5 ? Math.max(0, 1.5 - far) : 0
    return [p[0] + (ox / far) * push, p[1], p[2] + (oz / far) * push]
  }
  site.actor<AntsMe>({
    id: `ants.${n}`, at: [(from[0] + to[0]) / 2, 0, (from[2] + to[2]) / 2], wakes: 70, seen: 62, roams: true,
    begin: () => ({ tick: 0, him: [0, 0, 0] }),
    step(me, s, w) { if (!world) { world = w; lay(w) } me.tick = s.tick; me.him = s.ride.at },
    draw() {},
    herds: walk,
  })
  function walk(me: AntsMe): Herd[] {
    pen.n = 0
    for (const l of loads) l.n = 0
    if (!line.length) return [pen.done()]
    const now = me.tick / 60
    for (let i = 0; i < ANTS; i++) {
      // Two out of three carry something home; the others are on their way to get some more.
      const goes = i % 3 !== 2, kind = Math.floor(dice(i * 5 + n) * LOADS.length), heavy = goes ? [1, 0.8, 0.95, 1.15, 0.75, 0.9][kind]! : 0, v = STRIDE * (goes ? 1.05 - 0.45 * heavy * dice(i + 3) : 1.4)
      const d = (now * v + dice(i + n * 9) * long) % long, u = goes ? d : long - d, sway = goes ? 0.12 * heavy * Math.sin(now * 3.1 + i) : 0.05 * Math.sin(now * 5 + i), o = place(u, (goes ? 0.32 : -0.32) + sway, me.him), b = place(clamp(u + (goes ? 0.2 : -0.2), 0, long), (goes ? 0.32 : -0.32) + sway, me.him)
      const way: V3 = [b[0] - o[0] + 1e-4, b[1] - o[1], b[2] - o[2]], tip = goes ? 0.16 * heavy * Math.sin(now * 4.3 + i * 2) : 0, f = rolled(looking(o, way), tip), step = now * (goes ? 19 : 27) + i
      const legs = (k: number): Frame => { const g = at(f, [0, 0.2, 0], 0.22 * Math.sin(step + k), 0, 0.06 * Math.cos(step + k)); return g }
      pen.put(f, (name) => (name === 'legsR' ? legs(0) : name === 'legsL' ? legs(Math.PI) : { ...f, o: add(f.o, f.y, 0.2 + 0.012 * Math.sin(step * 2)) }), i)
      if (!goes) continue
      // Over his head, and it wags.
      loads[kind]!.put(sizedBy(at(f, [0.14, 0.3, 0], 0.18 * Math.sin(now * 2.7 + i), 0.12 * Math.sin(now * 3.7 + i), 0.12 + 0.1 * Math.sin(now * 5.1 + i)), 0.9 + 0.35 * dice(i + 20)), () => 0, i)
    }
    return [pen, ...loads].map((p) => p.done())
  }
}

// ---- the trout

const BACK: readonly Lump<'body' | 'rear' | 'head'>[] = [
  { at: [1.5, 0, 0], to: [0.4, 0.04, 0], r: 0.42, thin: 0.56, bone: 'head', soft: 0.3 }, { at: [0.4, 0.04, 0], to: [-0.8, 0.02, 0], r: 0.56, thin: 0.42, bone: 'body', soft: 0.3 }, { at: [-0.8, 0.02, 0], to: [-2.05, 0, 0], r: 0.42, thin: 0.15, bone: 'rear', soft: 0.3 }, { at: [1.86, -0.03, 0], r: [0.42, 0.27, 0.27], bone: 'head', soft: 0.2 },
]
const DOTS = Array.from({ length: 34 }, (_, i) => [1.2 - 3 * dice(i + 1), 0.62 * (dice(i + 40) - 0.25), 0.045 + 0.035 * dice(i + 80), i % 3] as const)
const flank = skinOf(BACK, 0.3)
/** A point of his side, as thin as he is made afterwards. */
const side = (x: number, y: number, k: number): V3 => { const p = flank([x, y * 0.8, 2 * k], [0, 0, -k]); return [p[0], p[1] * 1.12, p[2] * 0.66 - 0.004 * k] }
const fin = (at_: V3, out: V3, up: V3, wide: number, high: number, n = 14) => ({ at: at_, out, up, thick: 0.03, outline: Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [Math.cos(a) * wide * (1 + 0.3 * Math.sin(a)), Math.sin(a) * high] as const }) })
export const TROUT = figure({
  id: 'alp.trout', cell: 0.12, reach: 2.9,
  bones: { body: [0, 0, 0], head: [0.4, 0, 0], rear: [-0.8, 0, 0], tail: [-2.0, 0, 0], finR: [1.05, -0.3, 0.3], finL: [1.05, -0.3, -0.3] },
  paints: { back: 0x5a5a34, belly: 0xe3d3a0, dark: 0x1f1d18, red: 0xb5402a, amber: 0xb08a4a, iris: 0xc9a13a, black: 0x0c0a08 },
  skins: [
    { stuff: 'wetskin', paint: ['back', 'amber', 'dark'], bone: 'body', soft: 0.3, warp: (p) => [p[0], p[1] * 1.12, p[2] * 0.66], lumps: BACK, patch: (p) => p[1] - 0.02 - 0.06 * Math.sin(p[0] * 3), band: (p) => Math.min(...DOTS.filter((d) => d[3] < 2).map(([x, y, r]) => Math.hypot(p[0] - x, p[1] - y - 0.1, (Math.abs(p[2]) - 0.38) * 0.3) - r)) },
    { stuff: 'wetskin', paint: 'belly', bone: 'body', soft: 0.3, cell: 1.1, warp: (p) => [p[0], p[1] * 1.12 - 0.012, p[2] * 0.664], lumps: BACK, carve: (p) => p[1] + 0.2 - 0.05 * p[0] },
    // The red ones have a pale ring, and are few.
    ...DOTS.filter((d) => d[3] === 2).flatMap(([x, y, r]) => [1, -1].map((k) => ({ stuff: 'wetskin', paint: 'red', bone: x > 0.4 ? 'head' : x < -0.8 ? 'rear' : 'body', near: 1, bead: { at: side(x, y, k), r: [r, r, 0.012] as V3, out: [0, 0.35 * y, k] as V3 } } as const))),
    { stuff: 'pearl', paint: ['back', 'iris'], bone: 'head', pair: true, table: 'eye', bead: { at: [1.82, 0.09, 0.165], r: [0.1, 0.1, 0.05], out: [0.25, 0.1, 1] } },
    { stuff: 'dark', paint: 'black', bone: 'head', pair: true, near: 1, line: { path: (t) => [2.24 - 0.55 * t, -0.08 - 0.05 * t, 0.03 + 0.155 * Math.sqrt(t)], r: 0.012, steps: 8, sides: 5 } },
    { stuff: 'wing', paint: 'amber', bone: 'tail', sheet: { ...fin([-2.35, 0, 0], [0, 0, 1], [0, 1, 0], 0.36, 0.62), outline: [[0.42, 0.1], [0.05, 0.36], [-0.42, 0.64], [-0.3, 0.3], [-0.26, 0], [-0.3, -0.3], [-0.42, -0.64], [0.05, -0.36], [0.42, -0.1]] as const } },
    { stuff: 'wing', paint: 'back', bone: 'body', sheet: fin([-0.05, 0.72, 0], [0, 0, 1], [-0.5, 1, 0], 0.34, 0.24) },
    { stuff: 'wing', paint: 'amber', bone: 'rear', sheet: fin([-1.25, -0.42, 0], [0, 0, 1], [0.4, 1, 0], 0.2, 0.26) },
    { stuff: 'wing', paint: 'amber', bone: 'finR', pair: true, sheet: fin([0.88, -0.36, 0.42], [0.1, 0.8, 0.5], [0.7, 0.3, -1], 0.13, 0.32) },
  ],
})
/** Which pools have some: a point in each, so far up and down from there they go, and how many. The deep ones: he is five metres long. */
const POOLS: readonly (readonly [x: number, z: number, long: number, many: number])[] = [[182.5, -238, 9, 4], [181.5, -166, 7, 3], [209, -70, 8, 4], [271, 68, 7, 3]]
const LEAP = 1.15
function trout(site: Site): void {
  const pen = new Pen(TROUT as unknown as Figure), all = POOLS.flatMap(([x, z, long, many], n) => { const i = along(1, x, z).i; return Array.from({ length: many }, (_, k) => ({ k: n * 7 + k, i, long, y: middle(1, i).y })) })
  /** One of them jumps, now and then: seconds since he left the water. */
  const jump = (k: number, now: number): number => { const every = 13 + 9 * dice(k + 3), t = now + 31 * dice(k), slot = Math.floor(t / every); return dice(slot * 3 + k) < 0.6 ? t - slot * every : 99 }
  site.actor<{ tick: number; him: V3 }>({
    id: 'trout', at: [205, 60, -120], wakes: 260, seen: 260, roams: true,
    begin: () => ({ tick: 0, him: [0, 0, 0] }),
    step(me, s) {
      me.tick = s.tick
      me.him = s.ride.at
      for (const f of all) { const t = jump(f.k, s.tick / 60), was = jump(f.k, (s.tick - 1) / 60); if (t < 0.02 && was > t) say(s, 'trout', 1, where(f, s.tick / 60).o, 0.6, 'trout'); if (t >= LEAP && was < LEAP) say(s, 'splash', 1, where(f, s.tick / 60).o, 0.4) }
    },
    draw() {},
    herds(me) {
      pen.n = 0
      const now = me.tick / 60
      for (const f of all) {
        const { o, yaw } = where(f, now), t = jump(f.k, now), u = t / LEAP, air = u < 1, far = Math.hypot(o[0] - me.him[0], o[2] - me.him[2])
        // Against the water, always, just fast enough to stay. Somebody comes: gone, a length farther.
        const wag = Math.sin(now * (air ? 21 : 5 + 5 * clamp(1 - far / 9)) + f.k) * (air ? 0.5 : 0.24), p: V3 = air ? [o[0] + Math.cos(yaw) * 3.6 * u, f.y - 0.6 + 14 * u * (1 - u), o[2] - Math.sin(yaw) * 3.6 * u] : o, g = rolled(looking(p, [Math.cos(yaw), air ? 1.4 - 2.8 * u : 0.02, -Math.sin(yaw)]), air ? 0.7 * Math.sin(u * 5) : 0.06 * Math.sin(now + f.k))
        const rear = at(g, [-0.8, 0, 0], -wag), tail = at(rear, [-1.2, 0, 0], -wag * 1.3)
        pen.put(g, (n) => (n === 'head' ? at(g, [0.4, 0, 0], wag * 0.45) : n === 'rear' ? rear : n === 'tail' ? tail : n === 'finR' ? 0.3 + 0.3 * Math.sin(now * 3 + f.k) : n === 'finL' ? -0.3 - 0.3 * Math.sin(now * 3 + f.k) : 0), f.k)
      }
      return [pen.done()]
    },
  })
  function where({ k, y, i, long }: (typeof all)[number], now: number): { o: V3; yaw: number } {
    const t = now * 0.13 + dice(k + 9) * 20, m = middle(1, i + long * Math.sin(t)), side = ((dice(k + 5) - 0.5) * 0.9 + 0.12 * Math.sin(t * 2.3)) * m.wide
    // His head upstream.
    return { o: [m.x - m.way[1] * side, Math.min(y, m.y) - 0.95 + 0.12 * Math.sin(t * 5), m.z + m.way[0] * side], yaw: Math.atan2(m.way[1], -m.way[0]) + 0.35 * Math.sin(t * 1.7) }
  }
}

// ---- the marmots

/** Their burrows, round where the young one wants to be: beside it, how large he is. */
const BURROWS: readonly (readonly [x: number, z: number, size: number])[] = [[6, -3, 1.18], [-5, -5, 1.05], [9, 5, 1.12], [-8, 3, 0.92], [1, 8, 1.22]]
interface ColonyMe { tick: number; at: V3[]; /** How far each of them is out, 0 to 1, and how straight he stands. */ out: number[]; up: number[]; seen: number; alarm: number; calls: number; quiet: number; him: V3 }
/** When the young one has whistled there, all of them stand. */
export function colony(site: Site, whistled: (s: State) => number, home: (w: World) => V3): void {
  const part = new Sink()
  site.actor<ColonyMe>({
    id: 'marmots', at: [122, 0, -296], wakes: 150, seen: 170,
    begin: () => ({ tick: 0, at: [], out: BURROWS.map(() => 1), up: BURROWS.map(() => 0), seen: 0, alarm: -1e6, calls: -1e6, quiet: 0, him: [0, 0, 0] }),
    step(me, s, w) {
      if (!me.at.length) { const h = home(w); me.at = BURROWS.map(([x, z]) => { const p: V3 = [h[0] + x, 0, h[2] + z]; return [p[0], w.solid.under(p[0], h[1] + 9, p[2])?.y ?? h[1], p[2]] }) }
      me.tick = s.tick
      me.him = s.ride.at
      const near = Math.min(...me.at.map((p) => Math.hypot(p[0] - me.him[0], p[2] - me.him[2]))), watch = Math.floor(s.tick / 1500) % BURROWS.length
      me.calls = Math.max(me.calls, whistled(s))
      const all = s.tick - me.calls < 400
      me.quiet = Math.abs(s.ride.v) < 1 ? me.quiet + 1 : 0
      // The one who keeps watch sees him first, and whistles; then they go, one after the other.
      if (near < 24 && s.tick - me.alarm > 1100 && !all) { me.alarm = s.tick; say(s, 'marmot-whistles', 3, me.at[watch]!, 0.9, 'marmots') }
      const since = s.tick - me.alarm
      me.at.forEach((p, i) => {
        const far = Math.hypot(p[0] - me.him[0], p[2] - me.him[2]), goes = !all && far < 30 && since > 34 + ((i * 3 + 5 - watch) % 5) * 11 && since < 1000
        // Whoever waits has one behind him again after a while.
        const back = me.quiet > 200 && i === (watch + 2) % 5, was = me.out[i]!
        me.out[i] = clamp(was + (goes && !back ? -0.075 : 0.022))
        if (was > 0.5 && me.out[i]! <= 0.5) say(s, 'plop', 1, p, 0.7, 'marmots')
        const up = all || i === watch || since < 60 || (back && me.quiet > 230) ? 1 : 0.12
        me.up[i]! += (up - me.up[i]!) * (up > me.up[i]! ? 0.16 : 0.05)
      })
    },
    draw(me, sink, _s, shot) {
      const now = me.tick / 60
      me.at.forEach((p, i) => {
        const out = me.out[i]!
        if (out < 0.02) return
        const size = BURROWS[i]![2], d = [me.him[0] - p[0], me.him[2] - p[2]] as const, far = Math.hypot(d[0], d[1]), yaw = far < 34 ? Math.atan2(-d[1], d[0]) : i * 2.1 + 0.6 * Math.sin(now * 0.05 + i), down = 1 - smooth(out)
        const pose: LiftPose & { up: number } = { does: 'there', t: 9, now: now + i * 7.7, wave: 0, point: null, wrong: 0, danger: 0, v: 0, lean: 0, high: 0, squash: 0, nth: 0, falls: 0, him: null, me: me.at[i]!, far: Math.hypot(p[0] - shot.at[0], p[2] - shot.at[2]), up: me.up[i]!, own: i === Math.floor(me.tick / 1500) % BURROWS.length ? { at: me.alarm } : undefined }
        part.clear()
        marmot(part, pose)
        stamp(sink, part, turned([p[0], p[1] - 3.1 * size * down, p[2]], yaw), size)
      })
    },
  })
}
export function crowds(site: Site): void {
  ROADS.forEach((_, n) => ants(site, n))
  trout(site)
}
