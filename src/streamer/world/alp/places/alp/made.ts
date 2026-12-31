import { add, atIn, dice, lerp, mix3, mul, turned, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { hills, rise } from '../../../land/noise'
import { say } from '../../../ride/moments'
import type { Prop, Site } from '../../../types'
import { ALP } from '../../stuff'
import { DARK, GREY, HONEY, limb, lumps, MOSS, net, rock, timber } from './forms'
import { on, type Here } from './on'

// What people have made along the way, and what they have left there: a gate that shuts itself, a spring with a trough and a mug for whoever is thirsty, a stile, a horse shoe that nobody has found.

const IRON: RGB = [0.2, 0.17, 0.15], RUST: RGB = [0.4, 0.22, 0.12]
const rusty = (seed: number) => (_u: number, _v: number, p: V3): RGB => mix3(IRON, RUST, Math.min(1, Math.max(0, 0.45 + 0.8 * lumps(p, 0.35, seed))))

// ---- the gate

/** How it hangs: its post, how long and how high it is, where the chain is fast on the other post, and how far it opens. A small gate for people: eleven metres to him. */
const GATE = { long: 10.6, low: 1.5, high: 11.5, half: 0.3, opens: 1.45 }
/** `open`: how far, in radians, to either side; `v`: how fast; `shut`: the tick at which it last fell shut. */
interface GateMe { open: number; v: number; shut: number }
function leaf(s: Sink, f: Frame): void {
  const p = (x: number, y: number, z = 0): V3 => atIn(f, [x, y, z]), { long: l, low, high } = GATE
  for (const [i, y] of [low, 5.2, 9.2].entries()) timber(s, p(0.2, y), p(l, y + 0.12), [0.5, 0.42], { seed: 31 + i, wedge: 0.8, segs: 8, rings: 7, crooked: 0.15 })
  // Pales, each split and pointed, none as long as the next.
  for (let i = 0; i < 7; i++) { const x = 0.7 + i * 1.52, top = high + 0.9 * dice(i + 3); timber(s, p(x, 0.5 + 0.4 * dice(i), 0.42), p(x + 0.2 * (dice(i + 9) - 0.5), top, 0.42), [0.42, 0.2], { seed: 41 + i, wedge: 0.9, segs: 7, rings: 7, crooked: 0.2 }) }
  timber(s, p(0.6, low + 0.2, -0.36), p(l - 0.6, 9, -0.36), [0.36, 0.34], { seed: 51, wedge: 0.8, segs: 7, rings: 8 })
}
/** The gate itself lives; its posts and what is left and right of it stand. `at` is the middle of the path; he pushes it open whichever way he comes, and the stone on its chain pulls it to behind him. */
export function gate(site: Site, s0: number): void {
  const { at, yaw } = on(site, s0), out = (right: number, up = 0, along = 0): V3 => { const h = on(site, s0 + along, right); return [h.at[0], h.at[1] + up, h.at[2]] }
  const hinge = out(-5.6), catches = out(5.6), stay = out(-9.4, 0, 3.4), ground = Math.max(at[1], hinge[1])
  site.draw((s) => {
    for (const [o, r, seed] of [[hinge, 1, 61], [catches, 0.92, 62]] as const) timber(s, add(o, [0, -2, 0]), add(o, [0.2, 16, 0.1]), [r, r * 0.86], { seed, wedge: 0.5, segs: 12, rings: 10, damp: 4, crooked: 0.15 })
    // The post for the chain, and stones wedged round their feet.
    timber(s, add(stay, [0, -2, 0]), add(stay, [0.4, 12.5, 0]), [0.8, 0.66], { seed: 63, wedge: 0.6, segs: 10, rings: 8, damp: 4 })
    for (let i = 0; i < 9; i++) { const o = [hinge, catches, stay][i % 3]!, a = i * 2.1, k = 0.45 + 0.4 * dice(i + 70); rock(s, turned([o[0] + Math.cos(a) * 1.5, site.land(o[0] + Math.cos(a) * 1.5, o[2] + Math.sin(a) * 1.5) + 0.12, o[2] + Math.sin(a) * 1.5], a), [k * 1.3, k * 0.8, k], 70 + i, { net: [10, 7] }) }
    // Iron eyes for the hinges.
    for (const y of [2, 9.5]) limb(s, [0, 1, 2, 3, 4].map((i): V3 => [hinge[0] + Math.cos(i * 1.57) * 0.98, hinge[1] + y, hinge[2] + Math.sin(i * 1.57) * 0.98]), () => 0.16, { seed: y, segs: 6, rings: 14, stuff: ALP.iron, lump: 0, colour: rusty(3), flat: 1.8 })
  }, { solid: true, floor: 'wood', seen: 260 })
  /** The frame of the leaf: along it from the hinge to the catch, turned by so much. */
  const across = Math.atan2(hinge[2] - catches[2], catches[0] - hinge[0]), frame = (open: number): Frame => turned([hinge[0], ground, hinge[2]], across + open)
  site.actor<GateMe>({
    id: 'alp.gate', at, wakes: 70, seen: 260, begin: () => ({ open: 0, v: 0, shut: -999 }),
    step(me, s) {
      const { ride: r } = s, f = frame(me.open), d: V3 = [r.at[0] - f.o[0], 0, r.at[2] - f.o[2]], along = d[0] * f.x[0] + d[2] * f.x[2], side = d[0] * f.z[0] + d[2] * f.z[2], reach = 0.75 + GATE.half
      if (!s.fall && r.at[1] < ground + 9 && along > 0.4 && along < GATE.long + 0.6 && Math.abs(side) < reach) {
        // He leans on it with his wheel: it goes as fast as he does there, and he loses a little by it.
        const push = ((side > 0 ? -1 : 1) * (reach - Math.abs(side))) / Math.max(2.5, along), to = Math.sign(push) || 1
        if (Math.abs(me.v) < 0.4) say(s, 'alp-gate-opens', 2, add(f.o, f.x, along), Math.min(1, Math.abs(r.v) / 9))
        me.open -= push
        me.v = -to * Math.max(Math.abs(me.v), (Math.abs(r.v) * 0.9) / Math.max(2.5, along))
        if (Math.abs(r.v) > 4) r.v *= 0.985
      }
      // The stone pulls, the harder the farther it is open; the hinges squeal and hold it back.
      me.v += (-Math.sign(me.open) * (Math.abs(me.open) > 0.004 ? 1.9 + 0.8 * Math.abs(me.open) : 0) - 0.7 * me.v) / 60
      const was = me.open
      me.open = Math.min(GATE.opens, Math.max(-GATE.opens, me.open + me.v / 60))
      if (Math.abs(me.open) === GATE.opens) me.v *= -0.2
      // It falls to, strikes the post, comes back a hand's breadth, and lies still.
      if (was && Math.sign(was) !== Math.sign(me.open || was) || (Math.abs(me.open) < 0.004 && Math.abs(me.v) < 0.12)) {
        const hard = Math.abs(me.v)
        if (hard > 0.25) { say(s, 'alp-gate-shuts', 2, add(catches, [0, 5, 0]), Math.min(1, hard / 1.4)); me.shut = s.tick }
        me.open = hard > 0.25 ? Math.sign(was) * 0.004 : 0
        me.v = hard > 0.25 ? Math.sign(was) * hard * 0.24 : 0
      }
    },
    draw(me, s, st) {
      const f = frame(me.open + (st.tick - me.shut < 26 ? 0.006 * Math.sin((st.tick - me.shut) * 1.4) * (1 - (st.tick - me.shut) / 26) : 0))
      leaf(s, f)
      // The chain: from a ring on the leaf over a fork on the third post, and the stone at its end: it rises as the gate goes open.
      const from = atIn(f, [6.4, 9.4, 0]), over = add(stay, [0.4, 12.2, 0]), slack = Math.hypot(from[0] - over[0], from[1] - over[1], from[2] - over[2]), closed = Math.hypot(...[0, 1, 2].map((k) => atIn(frame(0), [6.4, 9.4, 0])[k]! - over[k]!)), hangs = 5.4 - (slack - closed) * 0.8
      links(s, from, over, 1.3)
      const swing = 0.12 * me.v, stone: V3 = [over[0] + swing, over[1] - hangs, over[2] + 0.75]
      links(s, add(over, [0, 0, 0.75]), add(stone, [0, 0.9, 0]), 0)
      rock(s, turned(stone, 0.4 + swing), [0.95, 1.1, 0.85], 77, { net: [12, 8], mossy: 0.1 })
    },
  })
}
/** A chain of so many links as fit, sagging: each a flat ring, every other one on its edge. */
function links(s: Sink, a: V3, b: V3, sag: number): void {
  const long = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), many = Math.max(2, Math.round(long / 0.62)), at = (v: number): V3 => { const p = mix3(a, b, v); return [p[0], p[1] - sag * 4 * v * (1 - v), p[2]] }
  for (let i = 0; i < many; i++) {
    const p = at((i + 0.5) / many), q = at((i + 1) / many), way = [q[0] - p[0], q[1] - p[1], q[2] - p[2]] as const, flat = i % 2, l = Math.hypot(...way) || 1, x: V3 = [way[0] / l, way[1] / l, way[2] / l], side: V3 = flat ? [-x[2], 0, x[0]] : [-x[0] * x[1], x[0] * x[0] + x[2] * x[2], -x[2] * x[1]], w = Math.hypot(...side)
    // Straight down it has no side of its own.
    const z: V3 = w > 0.05 ? mul(side, 1 / w) : flat ? [1, 0, 0] : [0, 0, 1]
    limb(s, [0, 1, 2, 3, 4, 5, 6].map((k) => add(add(p, x, Math.cos(k * 1.0472) * 0.42), z, Math.sin(k * 1.0472) * 0.2)), () => 0.075, { seed: i, segs: 4, rings: 8, stuff: ALP.iron, lump: 0, colour: IRON })
  }
}

// ---- the spring

/** Water that runs: a thread of it from `a` that falls to the height `low`, thrown out so far. */
function thread(s: Sink, a: V3, way: V3, low: number, t: number): void {
  const drop = a[1] - low
  limb(s, [0, 0.2, 0.4, 0.6, 0.8, 1].map((v): V3 => [a[0] + way[0] * v, a[1] - drop * v * v, a[2] + way[2] * v]), (v) => 0.2 - 0.07 * v + 0.028 * Math.sin(v * 21 - t * 17), { seed: 1, segs: 8, rings: 18, stuff: ALP.dew, lump: 0.06, colour: [0.62, 0.72, 0.76] })
}
/** To the left of the path a stone that is wet the whole year; out of it a hollowed branch, under that a trough, and what it does not hold goes over the path in a gutter. On a post hangs a tin mug, for whoever is large enough. */
export function spring(site: Site, s0: number): void {
  const p = (along: number, right: number, up = 0): V3 => on(site, s0 + along, right, up).at, yaw = on(site, s0).yaw
  const pipe = p(0, -11.4, 5.6), mouth = p(0, -8.7, 4.7), trough = p(0.4, -7.7), rim = trough[1] + 2.05
  site.draw((s) => {
    rock(s, turned(p(-1.6, -14.6, 1.6), yaw + 0.5), [5.2, 5.4, 3.6], 81, { net: [34, 24], mossy: 0.85, faces: 8 })
    rock(s, turned(p(3.8, -13.2, 0.7), yaw + 1.9), [3, 2.6, 2.4], 82, { net: [24, 16], mossy: 0.7 })
    rock(s, turned(p(-6.4, -11.6, 0.3), yaw), [2, 1.5, 1.7], 83, { net: [20, 13], mossy: 0.55 })
    // Half a branch, hollowed out.
    net(s, 10, 7, (u, v) => { const o = mix3(pipe, mouth, v), inner = u > 0.5, r = inner ? 0.3 : 0.44, b = Math.PI + Math.PI * (inner ? 2 - 2 * u : 2 * u); return [o[0] + Math.cos(yaw) * Math.cos(b) * r, o[1] + Math.sin(b) * r, o[2] - Math.sin(yaw) * Math.cos(b) * r] },
      { stuff: ALP.bark, colour: (u, _v, q) => mix3(u > 0.5 ? [0.2, 0.2, 0.14] : [0.36, 0.3, 0.24], MOSS, Math.max(0, 0.4 + 0.5 * lumps(q, 0.6, 5))) })
  }, { solid: true, floor: 'stone', seen: 260 })
  site.draw((s) => {
    // The trough: a trunk with its heart taken out, nine metres long, moss on the side that never dries.
    const half = 4.9, f = turned([trough[0], trough[1] + 1, trough[2]], yaw)
    net(s, 26, 18, (u, v) => {
      const q = u * 2 - 1, e = Math.abs(q), x = (v * 2 - 1) * half, end = rise(0.8, 0.9, Math.abs(v * 2 - 1)), deep = e < 0.36 ? lerp(-0.75, 1.05, Math.max(end, rise(0.2, 0.36, e))) : 1.05 - (e > 0.52 ? (1 - Math.cos(((e - 0.52) / 0.48) * Math.PI * 0.62)) * 1.15 : 0), z = Math.sign(q) * (e < 0.52 ? e * 2.5 : 1.3 + Math.sin(((e - 0.52) / 0.48) * Math.PI * 0.62) * 0.24 - Math.max(0, e - 0.85))
      return atIn(f, [x * (1 + 0.01 * hills(q * 5, 1, 91)), deep + 0.04 * hills(x * 0.9, q * 6, 92), z + 0.05 * hills(x * 0.5, q * 2, 93)])
    }, { stuff: ALP.beam, turn: true, colour: (u, _v, q, n) => { const e = Math.abs(u * 2 - 1), c = mix3(HONEY, GREY, 0.75 + 0.2 * n[1]); return mix3(e < 0.34 ? mul(DARK, 0.7) as RGB : c, MOSS, Math.min(1, Math.max(0, (u < 0.5 ? 0.45 : 0.1) + 0.7 * lumps(q, 1, 7) + (rim - q[1]) * 0.2 - 0.2))) } })
    for (const k of [-1, 1]) net(s, 8, 5, (u, v) => { const a = u * Math.PI * 2, r = 1.25 * v; return atIn(f, [half * k, Math.cos(a) * r * 0.86 - 0.02, Math.sin(a) * r]) }, { round: true, stuff: ALP.cut, turn: k > 0, colour: (_u, v) => mul(mix3(GREY, HONEY, 0.4), 0.8 + 0.2 * Math.sin(v * 30)) as RGB })
    for (const k of [-3.2, 3.4]) { const o = p(k + 0.4, -7.7, 0.1); rock(s, turned(o, yaw + k), [1.1, 0.8, 1.5], 95 + k, { net: [14, 9], mossy: 0.6 }) }
    // The post with the mug.
    const o = p(6.6, -7.2); timber(s, add(o, [0, -2, 0]), add(o, [0.3, 11.4, 0.2]), [0.82, 0.7], { seed: 97, wedge: 0.6, segs: 11, rings: 9, damp: 4 })
    limb(s, [add(o, [0.1, 6.35, 0]), add(o, mul(outward(yaw), 1.15), 1).map((v, i) => (i === 1 ? o[1] + 6.5 : v)) as unknown as V3], () => 0.07, { seed: 1, segs: 6, rings: 3, stuff: ALP.iron, lump: 0, colour: IRON })
  }, { solid: true, floor: 'wood', seen: 260 })
  const nail = p(6.6, -7.2), side = outward(yaw), hook: V3 = [nail[0] + side[0] * 1.05, nail[1] + 6.45, nail[2] + side[2] * 1.05]
  site.water({ id: 'trough', y: rim - 0.32, inside: (x, z) => { const [dx, dz] = [x - trough[0], z - trough[2]], a = dx * Math.cos(yaw) - dz * Math.sin(yaw), b = dx * Math.sin(yaw) + dz * Math.cos(yaw); return Math.abs(a) < 4.4 && Math.abs(b) < 0.8 }, box: [trough[0] - 7, trough[2] - 7, trough[0] + 7, trough[2] + 7] })
  site.actor<{ swing: number; v: number; rang: number }>({
    id: 'alp.spring', at: trough, wakes: 90, seen: 120, begin: () => ({ swing: 0, v: 0, rang: -99 }),
    step(me, s) {
      const far = Math.hypot(s.ride.at[0] - hook[0], s.ride.at[1] + 2.6 - (hook[1] - 1), s.ride.at[2] - hook[2])
      if (far < 2.1 && s.tick - me.rang > 40) { me.rang = s.tick; me.v += 4; say(s, 'alp-mug', 2, hook, 0.8) }
      me.v += (-38 * me.swing - 1.1 * me.v + 0.3 * Math.sin(s.tick * 0.031)) / 60
      me.swing += me.v / 60
    },
    draw(me, s, st) {
      const way: V3 = [mouth[0] - pipe[0], 0, mouth[2] - pipe[2]], l = Math.hypot(way[0], way[2]) || 1
      thread(s, add(mouth, [0, -0.1, 0]), [(way[0] / l) * 1.3, 0, (way[2] / l) * 1.3], rim - 0.34, st.tick / 60)
      mug(s, hook, yaw, me.swing)
    },
  })
}
/** Away from the middle of the path's right side, seen from the left. */
const outward = (yaw: number): V3 => [Math.sin(yaw), 0, Math.cos(yaw)]
/** Enamel that was white once, blue at its rim, chipped down to the iron. By its handle it hangs on its side, and its mouth looks along the path. */
function mug(s: Sink, hook: V3, yaw: number, swing: number): void {
  const f = turned(hook, yaw, 0, swing), lies = turned([0, 0, 0], 0, 0, 1.4), WHITE: RGB = [0.74, 0.74, 0.7], BLUE: RGB = [0.13, 0.2, 0.42], CHIP: RGB = [0.12, 0.1, 0.1]
  /** In the mug's own measure: `up` along it from its foot to its mouth, `to` towards its handle. */
  const p = (to: number, up: number, side: number): V3 => atIn(f, add(add([side * lies.z[0], side * lies.z[1] - 1.06, side * lies.z[2]], lies.x, to), lies.y, up))
  limb(s, [p(0.62, 0.42, 0), p(0.98, 0.46, 0), p(1.1, 0.2, 0), p(1.06, -0.12, 0), p(0.86, -0.34, 0), p(0.6, -0.38, 0)], () => 0.075, { seed: 1, segs: 7, rings: 18, stuff: ALP.tin, lump: 0, colour: BLUE })
  const chipped = (c: RGB, q: V3): RGB => mix3(c, CHIP, rise(0.45, 0.52, lumps([q[0] - hook[0], q[1] - hook[1], q[2] - hook[2]], 0.34, 6)))
  for (const inner of [false, true]) net(s, 26, 10, (u, v) => { const a = u * Math.PI * 2, r = (inner ? 0.63 : 0.68) + (v > 0.95 ? 0.03 : 0); return p(Math.cos(a) * r, lerp(-0.7, 0.72, v), Math.sin(a) * r) }, { round: true, stuff: ALP.tin, turn: !inner, colour: (_u, v, q) => chipped(v > 0.94 ? BLUE : WHITE, q) })
  net(s, 26, 4, (u, v) => { const a = u * Math.PI * 2; return p(Math.cos(a) * 0.68 * v, -0.7, Math.sin(a) * 0.68 * v) }, { round: true, stuff: ALP.tin, colour: (_u, _v, q) => chipped(WHITE, q) })
}

// ---- small things

/** A horse shoe, two metres long, thin at the toe, two nails still in it. */
export const SHOE: Prop = {
  id: 'alp.shoe', floor: 'metal',
  draw(s) {
    const at = (v: number): V3 => { const a = (v - 0.5) * 4.6; return [Math.cos(a) * 1.05, 0.14, Math.sin(a) * 0.92 * (1 - 0.1 * Math.cos(a))] }
    net(s, 8, 40, (u, v) => { const o = at(v), a = u * Math.PI * 2, w = 0.3 - 0.05 * Math.sin(v * Math.PI), q: V3 = [o[0] * 0.98, 0, o[2]], l = Math.hypot(q[0], q[2]) || 1, c = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.5 * w, h = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.5 * 0.13, groove = Math.sin(a) > 0.9 && v > 0.1 && v < 0.9 ? -0.06 : 0; return [o[0] + (q[0] / l) * c, o[1] + h + groove, o[2] + (q[2] / l) * c] }, { round: true, stuff: ALP.iron, turn: true, colour: rusty(9) })
    for (const v of [0.2, 0.34, 0.68]) { const o = at(v); limb(s, [add(o, [0, 0.05, 0]), add(o, [0.05, 0.42, 0.06])], (t) => 0.07 * (1 - 0.6 * t), { seed: 3, segs: 5, rings: 2, stuff: ALP.iron, lump: 0, colour: RUST }) }
  },
}
/** A stile: two steps of plank through a fence, on stakes, so that people come over and cows do not. */
export function stile(site: Site, h: Here, right: number): void {
  const p = (along: number, side: number, up: number): V3 => on(site, h.s + along, right + side, up).at
  site.draw((s) => {
    for (const [along, up, long] of [[-0.6, 4.6, 7.5], [1.3, 8.4, 6]] as const) {
      const a = p(along, -long, 0), b = p(along, long, 0), y = Math.max(a[1], b[1]) + up
      // Two boards side by side, hollowed by boots.
      for (const k of [-1, 1]) timber(s, [a[0] + Math.cos(h.yaw) * k * 1.05, y, a[2] - Math.sin(h.yaw) * k * 1.05], [b[0] + Math.cos(h.yaw) * k * 1.05, y + 0.1, b[2] - Math.sin(h.yaw) * k * 1.05], [1.02, 0.98], { seed: 120 + k + up, wedge: 0.95, segs: 10, rings: 9, crooked: 0.04 })
      for (const o of [a, b]) for (const k of [-0.8, 0.8]) { const q: V3 = [o[0] * 0.9 + 0.1 * (a[0] + b[0]) / 2 + Math.cos(h.yaw) * k, 0, o[2] * 0.9 + 0.1 * (a[2] + b[2]) / 2 - Math.sin(h.yaw) * k]; timber(s, [q[0], site.land(q[0], q[2]) - 1, q[2]], [q[0], y - 0.6, q[2]], [0.62, 0.6], { seed: 130 + k + up + o[0], wedge: 0.5, segs: 8, rings: 5, damp: 3 }) }
    }
  }, { solid: true, floor: 'wood', seen: 260 })
}
