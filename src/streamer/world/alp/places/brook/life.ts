import { add, cross, dice, mix3, mul, sub, tube, turned, unit, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { bearing, blink } from '../../../cast/craft/alive'
import { through } from '../../../cast/craft/clay'
import { figure, show } from '../../../cast/craft/figure'
import { crownOf } from '../../../isle/tower'
import { clamp, mix, rise } from '../../../land/noise'
import { say } from '../../../ride/moments'
import { wrap } from '../../../ride/tuning'
import type { Many, Prop, Site } from '../../../types'
import { metreAt, middle, POND } from '../../stream'
import { ALP } from '../../stuff'
import { sheet } from './plants'
import { STONES, type Stone } from './stones'

// Who lives at the brook: trout that stand in the current and are gone when he comes, dragonflies over whatever is still, and a grey wagtail that has a stone, and then another one.

const up: V3 = [0, 1, 0]

// ---- trout

/** Where each has its place: near which point of the brook, so far to its left; and whether it is one of those that leap. */
const PLACES: readonly (readonly [x: number, z: number, side: number, leaps: boolean])[] = [[209, -70, -4, true], [211, -66, 3.4, false], [215, -58, 0.5, true], [246, 15, -2, false], [271, 67, 2.4, true], [272, 70, -2.8, false], [183, -236, 6, false], [183, -230, -5, true]]
interface Fish { x: number; z: number; yaw: number; v: number; /** Until this tick it is afraid, and where to. */ shy: number; to: readonly [number, number]; /** Since when it is in the air, and when it goes again. */ leap: number; next: number }
const homes = PLACES.map(([x, z, side]) => { const m = middle(1, metreAt(x, z)), [a, b] = m.way; return { x: m.x + b * side, z: m.z - a * side, y: m.y, deep: m.deep, yaw: Math.atan2(b, -a) } })
const LEAP = { long: 82, far: 5.5, high: 3.6 }

/** A brown trout, as long as a hand and a half: gold below, dark above, and spots, of which some are red. */
function trout(s: Sink, f: Frame, beats: number, much: number, seed: number): void {
  const rows = [[2.12, 0.05, 0.05], [1.98, 0.2, 0.17], [1.65, 0.36, 0.27], [1.1, 0.5, 0.36], [0.3, 0.56, 0.4], [-0.5, 0.47, 0.33], [-1.2, 0.31, 0.2], [-1.65, 0.22, 0.11], [-1.9, 0.23, 0.06]] as const, segs = 12
  const sway = (x: number): number => much * Math.sin(beats + x * 1.5) * (0.06 + 0.34 * clamp((1.6 - x) / 3.6) ** 2), at = (x: number, y: number, z: number): V3 => add(add(add(f.o, f.x, x), f.y, y), f.z, z + sway(x))
  const skin = (a: number): RGB => { const h = Math.sin(a); return h > 0.1 ? mix3([0.46, 0.38, 0.16], [0.2, 0.19, 0.1], clamp(h * 1.3)) : mix3([0.5, 0.41, 0.17], [0.78, 0.68, 0.42], clamp(-h * 1.5)) }
  s.room(rows.length * segs * 6)
  for (let j = 1; j < rows.length; j++) for (let i = 0; i < segs; i++) for (const [r, k] of [[j - 1, i], [j, i], [j, i + 1], [j - 1, i], [j, i + 1], [j - 1, i + 1]] as const) {
    const [x, h, w] = rows[r]!, a = (k / segs) * 6.2832, p = at(x, Math.sin(a) * h, Math.cos(a) * w), n = unit(add(mul(f.y, Math.sin(a) / h), f.z, Math.cos(a) / w))
    s.corner(...p, ...n, skin(a), ALP.skin)
  }
  // Spots, dark on the back and red along the middle, each with a pale ring round it.
  for (const k of [1, -1]) for (let i = 0; i < 13; i++) {
    const x = 1.2 - i * 0.2 - 0.1 * dice(seed + i), a = (i % 3 === 0 ? 0.02 : 0.25 + 0.75 * dice(seed + i * 3)) * 1.1, row = rows.findIndex(([q]) => q < x), [x0, h0, w0] = rows[row - 1]!, [x1, h1, w1] = rows[row]!, u = (x - x0) / (x1 - x0), [h, w] = [mix(h0, h1, u) + 0.012, mix(w0, w1, u) + 0.012]
    const o = at(x, Math.sin(a) * h, k * Math.cos(a) * w), n = unit(add(mul(f.y, Math.sin(a) / h), f.z, (k * Math.cos(a)) / w)), t = unit(cross(n, f.x)), r = 0.05 + 0.025 * dice(seed + i * 7), c: RGB = i % 3 === 0 ? [0.6, 0.12, 0.06] : [0.1, 0.085, 0.05]
    s.quad(add(add(o, f.x, r), t, r * 0.4), add(add(o, f.x, -r * 0.4), t, r), add(add(o, f.x, -r), t, -r * 0.4), add(add(o, f.x, r * 0.4), t, -r), n, c, ALP.skin)
  }
  const fin = (p: V3, q: V3, r: V3, c: RGB): void => { const n = unit(cross(sub(q, p), sub(r, p))); s.room(6); for (const v of [p, q, r]) s.corner(...v, ...n, c, ALP.petal); for (const v of [p, r, q]) s.corner(...v, ...(mul(n, -1) as V3), c, ALP.petal) }
  const amber: RGB = [0.6, 0.42, 0.16], brown: RGB = [0.36, 0.3, 0.14], tip = sway(-2.5) * 1.3
  for (const k of [1, -1]) { fin(at(-1.85, 0.12 * k, 0), add(at(-2.45, 0.5 * k, 0), f.z, tip * 0.3), add(at(-2.2, 0.02 * k, 0), f.z, tip * 0.2), brown); fin(at(1.05, -0.22, 0.3 * k), at(0.4, -0.4, 0.78 * k), at(0.62, -0.32, 0.3 * k), amber); fin(at(-0.35, -0.38, 0.16 * k), at(-0.85, -0.62, 0.34 * k), at(-0.75, -0.36, 0.12 * k), amber) }
  fin(at(0.45, 0.52, 0), at(-0.05, 0.92, 0), at(-0.45, 0.44, 0), brown)
  fin(at(-0.95, -0.34, 0), at(-1.35, -0.62, 0), at(-1.4, -0.24, 0), amber)
  for (const k of [1, -1]) { const o = at(1.72, 0.1, 0.235 * k); tube(s, [0, 0.03].map((d) => ({ o: add(o, f.z, d * k), x: f.x, z: f.y, rx: 0.075 - d, rz: 0.075 - d })), { c: [0.75, 0.55, 0.15], stuff: ALP.eye, segs: 8 }); tube(s, [0.03, 0.045].map((d) => ({ o: add(o, f.z, d * k), x: f.x, z: f.y, rx: 0.036, rz: 0.036 })), { c: [0.02, 0.02, 0.02], stuff: ALP.eye, segs: 6 }) }
}
const HERE: Frame = { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, POSES = 8
/** One beat of its tail in eight pictures, at rest and in a hurry: the painter sets them down as copies, and none of them costs our own time. */
const swims = [0.8, 1.7].map((much, k) => Array.from({ length: POSES }, (_, i): Prop => ({ id: `trout.${k}.${i}`, seen: 90, draw: (s) => trout(s, HERE, (i / POSES) * Math.PI * 2, much, 3) })))
/** So many of one kind, each at its own frame. */
const numbers = (f: Frame): number[] => [...f.o, ...f.x, ...f.y, ...f.z]
function sorted(all: readonly (readonly [Prop, Frame])[]): Many[] {
  const by = new Map<Prop, number[]>()
  for (const [prop, f] of all) by.set(prop, [...(by.get(prop) ?? []), ...numbers(f)])
  return [...by].map(([prop, at]) => ({ prop, at: Float32Array.from(at), n: at.length / 12 }))
}
const pose = (list: readonly Prop[], beat: number): Prop => list[((Math.floor((beat / (Math.PI * 2)) * POSES) % POSES) + POSES) % POSES]!
function fishes(site: Site): void {
  site.actor<{ all: Fish[]; tick: number }>({
    id: 'brook.trout', at: [225, 50, -80], wakes: 300, seen: 300,
    begin: (d) => ({ tick: 0, all: homes.map(({ x, z, yaw }) => ({ x, z, yaw, v: 0, shy: 0, to: [x, z] as const, leap: 0, next: Math.floor(d() * 500) + 60 })) }),
    step(me, s) {
      const { all } = me
      me.tick = s.tick
      const [hx, hy, hz] = s.fall?.him.at ?? s.ride.at
      for (const [i, f] of all.entries()) {
        const home = homes[i]!, far = Math.hypot(hx - f.x, hz - f.z)
        if (far > 90) continue
        if (f.leap) { if (s.tick - f.leap >= LEAP.long) { const p = air(f, home, s.tick - 1); f.leap = 0; f.next = s.tick + 520 + Math.floor(700 * dice(s.tick + i)); [f.x, f.z] = [p.o[0], p.o[2]]; say(s, 'splash', 0, [f.x, home.y, f.z], 0.42) } continue }
        // Whoever comes near the water, or into it, is a heron until one knows better.
        if (far < 7.5 && Math.abs(hy - home.y) < 6 && s.tick > f.shy) { const a = Math.atan2(f.z - hz, f.x - hx) + (dice(s.tick + i) - 0.5) * 1.4; f.shy = s.tick + 130; f.to = [home.x + Math.cos(a) * 4.6, home.z + Math.sin(a) * 4.6] }
        const shy = s.tick < f.shy, [tx, tz] = shy ? f.to : [home.x + 0.5 * Math.sin(s.tick / 90 + i), home.z + 0.4 * Math.sin(s.tick / 71 + i * 2)], dx = tx - f.x, dz = tz - f.z, off = Math.hypot(dx, dz)
        f.v += (Math.min(shy ? 13 : 1.3, off * (shy ? 7 : 0.9)) - f.v) * (shy ? 0.35 : 0.06)
        const aim = off > 0.9 ? Math.atan2(-dz, dx) : home.yaw
        f.yaw = wrap(f.yaw + wrap(aim - f.yaw) * (shy ? 0.3 : 0.05))
        if (off > 0.02) { f.x += (dx / off) * f.v / 60; f.z += (dz / off) * f.v / 60 }
        if (PLACES[i]![3] && s.tick > f.next && !shy && Math.abs(wrap(home.yaw - f.yaw)) < 0.2) { f.leap = s.tick; say(s, 'splash', 0, [f.x, home.y, f.z], 0.3) }
      }
    },
    copies: ({ all, tick }) => sorted(all.map((f, i): [Prop, Frame] => {
      const home = homes[i]!
      if (f.leap) return [pose(swims[1]!, tick * 0.55), air(f, home, tick)]
      return [pose(swims[f.v > 2 ? 1 : 0]!, tick * (0.13 + Math.min(4, f.v) * 0.1) + i * 1.3), turned([f.x, home.y - Math.min(1.25, home.deep * 0.5) + 0.08 * Math.sin(tick / 50 + i), f.z], f.yaw)]
    })),
    draw() {},
  })
}
/** Where it is in its leap: up the brook, over, and in again with its nose first. */
function air(f: Fish, home: (typeof homes)[number], tick: number): Frame {
  const u = clamp((tick - f.leap) / LEAP.long), [c, n] = [Math.cos(f.yaw), -Math.sin(f.yaw)], d = (u - 0.08) * LEAP.far, h = LEAP.high * 4 * u * (1 - u) - 0.5, nose = Math.atan2(LEAP.high * 4 * (1 - 2 * u), LEAP.far) * 0.9
  return turned([f.x + c * d, home.y + h, f.z + n * d], f.yaw, 0.5 * Math.sin(u * 7), nose)
}

// ---- dragonflies

const BLUE: RGB = [0.08, 0.33, 0.62], BLACK: RGB = [0.05, 0.05, 0.06]
/** Over the pond and over the quiet corners of two pools: what they fly round, and how far. */
const OVER: readonly (readonly [x: number, y: number, z: number, r: number])[] = [[POND.x, POND.y, POND.z, 6], [POND.x + 1, POND.y, POND.z + 1, 6.5], [POND.x - 2, POND.y, POND.z, 7], [204, 49.5, -58, 6], [264, 22.7, 70, 6]]
function dragonfly(s: Sink, f: Frame, t: number, still: number, seed: number): void {
  tube(s, [[0.34, 0.03], [0.3, 0.1], [0.1, 0.105], [0, 0.05], [-0.4, 0.045], [-0.8, 0.045], [-0.86, 0.06], [-0.94, 0.02]].map(([x, r]) => ({ o: add(add(f.o, f.x, x!), f.y, -0.1 * Math.max(0, -x!) ** 2), x: f.y, z: f.z, rx: r!, rz: r! })), { c: seed % 2 ? [0.22, 0.5, 0.16] : BLUE, stuff: ALP.skin, segs: 6 })
  for (let i = 0; i < 4; i++) { const x = -0.18 - i * 0.17; tube(s, [0, 0.05].map((d) => ({ o: add(add(f.o, f.x, x - d), f.y, -0.1 * x * x), x: f.y, z: f.z, rx: 0.052, rz: 0.052 })), { c: BLACK, stuff: ALP.skin, segs: 6, caps: false }) }
  for (const k of [1, -1]) tube(s, [0, 0.07].map((d) => ({ o: add(add(add(f.o, f.x, 0.34), f.z, k * (0.05 + d)), f.y, 0.03), x: f.x, z: f.y, rx: 0.075 - d * 0.4, rz: 0.085 - d * 0.4 })), { c: [0.2, 0.42, 0.3], stuff: ALP.eye, segs: 7 })
  for (const k of [1, -1]) for (const [j, x] of [0.13, -0.02].entries()) {
    const beat = still > 0.5 ? 0.14 - (j ? 0.1 : 0) : 0.55 * Math.sin(t + j * 2.2), back = j ? -0.22 : 0.1 - still * 0.3, out = unit(add(add(mul(f.z, k * Math.cos(beat)), f.y, Math.sin(beat)), f.x, back))
    sheet(s, (u, v) => add(add(add(f.o, f.x, x), add(mul(out, 0.05 + 0.84 * v), f.y, 0.07)), f.x, u * 0.115 * Math.sin(Math.PI * Math.min(0.62, 0.12 + v * 0.55)) - 0.02), 1, 3, (_, v) => (v > 0.8 ? [0.3, 0.3, 0.32] : [0.66, 0.74, 0.76]), ALP.petal)
  }
}
/** Where one of them is at a second: it stands in the air, and then it stands somewhere else. */
function darts(i: number, t: number): { at: V3; yaw: number } {
  const [x, y, z, r] = OVER[i]!, turn = t / 1.7 + i * 0.37, k = Math.floor(turn), u = rise(0.72, 0.9, turn - k), at = (n: number): V3 => { const a = dice(n * 3.1 + i * 17) * 6.283, d = r * Math.sqrt(dice(n * 5.3 + i)); return [x + Math.cos(a) * d, y + 1.1 + 2.2 * dice(n * 7.7 + i), z + Math.sin(a) * d] }
  const [a, b] = [at(k), at(k + 1)]
  return { at: add(mix3(a, b, u), [0.06 * Math.sin(t * 5 + i), 0.09 * Math.sin(t * 7.3 + i), 0.05 * Math.cos(t * 6)]), yaw: Math.atan2(a[2] - b[2], b[0] - a[0]) + (u < 0.05 ? 0.5 * Math.sin(t * 1.3 + i) : 0) }
}
const flits = [0, 1].map((k) => Array.from({ length: POSES }, (_, i): Prop => ({ id: `dragonfly.${k}.${i}`, seen: 70, draw: (s) => dragonfly(s, HERE, (i / POSES) * Math.PI * 2, 0, k) }))), rests: Prop = { id: 'dragonfly.rests', seen: 70, draw: (s) => dragonfly(s, HERE, 0, 1, 0) }
function dragonflies(site: Site): void {
  // Whoever stands still by the pond for a while has one on his helmet.
  site.actor<{ still: number; sits: number; tick: number; /** The crown of his helmet, while one comes down on it. */ on: number[] | null }>({
    id: 'brook.dragonfly', at: [POND.x - 14, POND.y, POND.z], wakes: 130, seen: 130,
    begin: () => ({ still: 0, sits: 0, tick: 0, on: null }),
    step(me, s) {
      const r = s.ride, near = r.kind === 'wheel' && !s.fall && !s.held && Math.abs(r.v) < 0.35 && !r.air && Math.hypot(r.at[0] - POND.x, r.at[2] - POND.z) < 19
      me.still = near ? me.still + 1 : 0
      const was = me.sits
      me.sits = clamp(me.sits + (me.still > 150 ? 1 / 55 : -1 / 22))
      if (me.sits === 1 && was < 1 && !s.act) s.act = { kind: 'up', tick: s.tick }
      me.tick = s.tick
      me.on = me.sits ? numbers(crownOf(s)) : null
    },
    copies: ({ tick, sits, on }) => sorted(OVER.map((_, i): [Prop, Frame] => {
      const { at, yaw } = darts(i, tick / 60), flies = pose(flits[i % 2]!, tick * 0.78 + i * 2)
      if (i || !on) return [flies, turned(at, yaw, 0, 0.1)]
      const v = (k: number): V3 => [on[k]!, on[k + 1]!, on[k + 2]!], top: Frame = { o: v(0), x: v(3), y: v(6), z: v(9) }, u = rise(0, 1, sits), o = add(top.o, top.y, 0.16)
      return u > 0.98 ? [rests, { ...top, o }] : [flies, turned(add(mix3(at, o, u), up, 1.2 * Math.sin(u * Math.PI)), yaw)]
    })),
    draw() {},
  })
}

// ---- the wagtail

const HEAD: V3 = [0.5, 1.5, 0], TAIL: V3 = [-0.55, 1.08, 0], WING: V3 = [0.22, 1.24, 0.27]
const h = (x: number, y: number, z = 0): V3 => [HEAD[0] + x, HEAD[1] + y, z]
/** A grey wagtail: slate above, yellow as a lemon below, a black bib with a white line over it, and a tail longer than the rest of it. It looks along +x and stands in the origin. */
const WAGTAIL = figure({
  id: 'wagtail', cell: 0.07, reach: 2.4,
  bones: { body: [0, 1.05, 0], head: HEAD, tail: TAIL, wingR: WING, wingL: [WING[0], WING[1], -WING[2]], legR: [0.02, 0.75, 0.13], legL: [0.02, 0.75, -0.13] },
  paints: { slate: 0x7d8792, lemon: 0xe6cf3c, bib: 0x17171a, white: 0xeeece4, dark: 0x26272b, leg: 0xb08a72, bill: 0x2a2a2c },
  skins: [
    { stuff: 'plush', paint: ['slate', 'lemon', 'bib'], bone: 'body', soft: 0.13,
      patch: (p) => p[1] - 1.09 - 0.42 * p[0], band: (p) => Math.max(Math.hypot((p[0] - 0.66) * 0.9, p[1] - 1.3, p[2] * 0.75) - 0.2, p[1] - 1.44),
      lumps: [{ at: [-0.08, 1.06, 0], r: [0.62, 0.36, 0.35], turn: [0, 0, 0.12] }, { at: [0.26, 1.14, 0], r: [0.36, 0.35, 0.33] }, { at: [0.34, 1.25, 0], to: [0.47, 1.44, 0], r: 0.25, thin: 0.21, soft: 0.1 }, { at: HEAD, r: [0.255, 0.235, 0.225], bone: 'head', soft: 0.08 }] },
    { stuff: 'felt', paint: 'white', bone: 'head', pair: true, near: 1, line: { path: through([h(0.17, 0.05, 0.12), h(0.06, 0.1, 0.185), h(-0.12, 0.07, 0.185)]), r: (t) => 0.026 * Math.sin((0.15 + 0.75 * t) * Math.PI), steps: 6, sides: 6 } },
    { stuff: 'felt', paint: 'white', bone: 'head', pair: true, near: 1, line: { path: through([h(0.15, -0.09, 0.12), h(0.02, -0.12, 0.175), h(-0.1, -0.16, 0.17)]), r: (t) => 0.03 * Math.sin((0.15 + 0.75 * t) * Math.PI), steps: 6, sides: 6 } },
    { stuff: 'eye', paint: ['slate', 'bib'], bone: 'head', pair: true, bead: { at: h(0.1, 0.015, 0.172), r: [0.05, 0.054, 0.05], out: [0.5, 0.05, 0.86] } },
    { stuff: 'hard', paint: 'bill', bone: 'head', line: { path: through([h(0.2, -0.02), h(0.34, -0.035), h(0.46, -0.06)]), r: (t) => 0.045 - 0.038 * t, steps: 6, sides: 8 } },
    ...[-1, 0, 1].map((k) => ({ stuff: 'felt', paint: k ? 'white' : 'dark', bone: 'tail', sheet: { at: [-1.35, 1.05 - 0.02 * Math.abs(k), 0.06 * k] as const, out: [0, 1, 0.1 * k] as const, up: [-1, 0, 0.045 * k] as const, thick: 0.035, bulge: 0.008, outline: [[-0.07, -0.85], [0.07, -0.85], [0.1, 0.4], [0.075, 0.82], [0, 0.88], [-0.075, 0.82], [-0.1, 0.4]] } } as const)),
    { stuff: 'felt', paint: ['slate', 'dark'], bone: 'wingR', pair: true, patch: (p) => p[0] + 0.12, sheet: { at: [-0.22, 1.14, 0.35], out: [0.05, 0.28, 0.95], up: [-0.98, -0.12, 0.03], thick: 0.05, bulge: 0.05, outline: [[-0.17, -0.42], [0.1, -0.44], [0.19, -0.1], [0.12, 0.4], [0, 0.72], [-0.1, 0.4], [-0.2, 0]] } },
    { stuff: 'yarn', paint: 'leg', bone: 'legR', pair: true, line: { path: through([[0.02, 0.8, 0.13], [-0.09, 0.42, 0.14], [0.03, 0.03, 0.14]]), r: 0.032, steps: 6, sides: 6 } },
    ...[-0.5, 0, 0.5, Math.PI].map((a) => ({ stuff: 'yarn', paint: 'leg', bone: 'legR', pair: true, near: 1, line: { path: (t: number): V3 => [0.03 + Math.cos(a) * t * 0.2, 0.03, 0.14 + Math.sin(a) * t * 0.2], r: 0.022, steps: 3, sides: 5 } } as const)),
  ],
})
/** `bob`: how far its tail is up; `flies` 0 to 1, `beat` where its wings are; `look` to its left. */
function wagtail(s: Sink, f: Frame, p: { bob: number; flies: number; beat: number; look: number; nod: number; seed: number; now: number }): void {
  const at = (g: Frame, o: V3, yaw = 0, roll = 0, nose = 0): Frame => { const [cy, sy, cn, sn, cr, sr] = [Math.cos(yaw), Math.sin(yaw), Math.cos(nose), Math.sin(nose), Math.cos(roll), Math.sin(roll)], x: V3 = [cy * cn, sn, -sy * cn], z0: V3 = [sy, 0, cy], y0 = cross(z0, x), y = add(mul(y0, cr), z0, sr), z = add(mul(z0, cr), y0, -sr), to = (v: V3): V3 => add(add(mul(g.x, v[0]), g.y, v[1]), g.z, v[2]); return { o: add(g.o, to(o)), x: to(x), y: to(y), z: to(z) } }
  const body = at(f, [0, 1.05, 0], 0, 0, 0.1 - 0.2 * p.flies), own = (o: V3): V3 => [o[0], o[1] - 1.05, o[2]], wing = (k: 1 | -1): Frame => { const u = p.flies, lift = (0.15 + 0.85 * Math.sin(p.beat)) * u; return at(body, own([WING[0], WING[1], WING[2] * k]), -k * 1.35 * u, k * -lift, 0) }
  show(s, WAGTAIL, { body, head: at(body, own(HEAD), p.look, 0, p.nod), tail: at(body, own(TAIL), 0, 0, -p.bob), wingR: wing(1), wingL: wing(-1), legR: at(body, own([0.02, 0.75, 0.13]), 0, 0, -0.1 - 1.2 * p.flies), legL: at(body, own([0.02, 0.75, -0.13]), 0, 0, -0.1 - 1.2 * p.flies) }, { shut: blink(p.now, p.seed) })
}
/** Its stones: one every fifteen metres or so, out in the water. */
const SEATS: readonly Stone[] = STONES.filter((o) => o.r > 1.15 && o.top < 75).sort((a, b) => a.z - b.z).reduce<Stone[]>((all, o) => (all.length && Math.hypot(o.x - all.at(-1)!.x, o.z - all.at(-1)!.z) < 15 ? all : [...all, o]), [])
interface Bird { on: number; from: number; since: number; yaw: number; turns: number; way: 1 | -1; look: number }
const FLIES = 88
function bird(site: Site): void {
  site.actor<Bird>({
    id: 'brook.wagtail', at: [215, 50, -70], wakes: 300, seen: 300,
    begin: () => ({ on: Math.min(3, SEATS.length - 1), from: 0, since: 0, yaw: -1.2, turns: 0, way: 1, look: 0 }),
    step(me, s) {
      const seat = SEATS[me.on]!, r = s.ride, [dx, dz] = [r.at[0] - seat.x, r.at[2] - seat.z], far = Math.hypot(dx, dz)
      if (me.since) {
        const a = SEATS[me.from]!, b = SEATS[me.on]!
        me.yaw = wrap(me.yaw + wrap(Math.atan2(a.z - b.z, b.x - a.x) - me.yaw) * 0.2)
        if (s.tick - me.since > FLIES) { me.since = 0; me.turns = s.tick + 50 }
        return
      }
      me.look += (clamp(wrap(Math.atan2(-dz, dx) - me.yaw), -1.5, 1.5) * (far < 26 ? 1 : 0) - me.look) * 0.12
      // It turns to where something might be crawling, and does not stand long the same way.
      if (s.tick > me.turns) { me.yaw = wrap(me.yaw + (dice(s.tick) - 0.5) * 2.6); me.turns = s.tick + 90 + Math.floor(160 * dice(s.tick + 1)) }
      if (far > 7.5 || Math.abs(r.at[1] - seat.top) > 7) return
      // Always the next one ahead of him, as they do for a mile, and at the end back over his head.
      const next = me.on + me.way
      if (!SEATS[next]) me.way = me.way > 0 ? -1 : 1
      me.from = me.on
      me.on = Math.max(0, Math.min(SEATS.length - 1, me.on + me.way))
      me.since = s.tick
      say(s, 'peep', 1, [seat.x, seat.top + 1, seat.z], 0.7)
    },
    draw(me, sink, s, shot) {
      const b = SEATS[me.on]!, t = s.tick / 60, seed = 5
      if (Math.hypot(b.x - shot.at[0], b.z - shot.at[2]) > 110) return
      if (me.since) {
        // In waves: a few beats, and shut, and a few beats.
        const a = SEATS[me.from]!, u = clamp((s.tick - me.since) / FLIES), wave = Math.sin(u * Math.PI * 5), o: V3 = [mix(a.x, b.x, u), mix(a.top, b.top, u) + 3.6 * Math.sin(u * Math.PI) + 0.5 * wave * Math.sin(u * Math.PI), mix(a.z, b.z, u)], out = Math.min(1, u * 9, (1 - u) * 9)
        return wagtail(sink, turned(o, me.yaw, 0, Math.cos(u * Math.PI) * 0.45), { bob: 0.1, flies: out * (Math.cos(u * Math.PI * 5) > -0.25 ? 1 : 0.25), beat: s.tick * 0.95, look: 0, nod: 0, seed, now: t })
      }
      const burst = Math.sin(t * 0.9) + Math.sin(t * 1.7) > 0.15 ? 1 : 0.25, head: Frame = turned([b.x, b.top + 1.5, b.z], me.yaw), [, high] = bearing(head, [s.ride.at[0], s.ride.at[1] + 2.6, s.ride.at[2]])
      wagtail(sink, turned([b.x, b.top - 0.02, b.z], me.yaw), { bob: 0.1 + 0.34 * burst * Math.max(0, Math.sin(t * 15)), flies: 0, beat: 0, look: me.look, nod: clamp(high, -0.4, 0.5) * 0.7 + 0.08 * Math.sin(t * 15), seed, now: t })
    },
  })
}

export function life(site: Site): void {
  fishes(site)
  dragonflies(site)
  bird(site)
}
