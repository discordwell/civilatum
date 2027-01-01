import { add, atIn, cross, dice, lerp, mix3, mul, sub, turned, unit, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { hills, rise } from '../../../land/noise'
import { say } from '../../../ride/moments'
import { STUFF, type Prop, type Site } from '../../../types'
import { ALP } from '../../stuff'
import { DARK, gneiss, GREY, HONEY, limb, lumps, net, rock, timber } from './forms'
import { on, type Here } from './on'

// What people have made along the way, and what they have left there: a gate that shuts itself, a spring with a basin and a mug for whoever is thirsty, a stile, a horse shoe that nobody has found.

const IRON: RGB = [0.2, 0.17, 0.15], RUST: RGB = [0.4, 0.22, 0.12]
const rusty = (seed: number) => (_u: number, _v: number, p: V3): RGB => mix3(IRON, RUST, Math.min(1, Math.max(0, 0.45 + 0.8 * lumps(p, 0.35, seed))))

// ---- the gate

/** How it hangs: its post, how long and how high it is, where the chain is fast on the other post, and how far it opens. A small gate for people: eleven metres to him. */
const GATE = { long: 10.6, low: 1.5, high: 11.5, half: 0.3, opens: 1.45 }
/** `open`: how far, in radians, to either side; `v`: how fast; `shut`: the tick at which it last fell shut; `shows`: how far one sees it open, for it shivers when it has struck. */
interface GateMe { open: number; v: number; shut: number; shows: number; /** The tick at which he last leant on it. */ leans: number }
/** Its leaf, hinges at the origin. What moves as one stiff piece is a prop: so the grain of its wood goes along with it. */
const LEAF: Prop = { id: 'alp.gate.leaf', draw: leaf, seen: 260 }
const WEIGHT: Prop = { id: 'alp.gate.stone', draw: (s) => rock(s, turned([0, 0, 0], 0.4), [0.95, 1.1, 0.85], 77, { net: [18, 12] }) }
/** One of a prop, where it is now. */
const one = (prop: Prop): { prop: Prop; at: Float32Array; n: number; set(f: Frame): void } => { const at = new Float32Array(12); return { prop, at, n: 1, set: (f) => at.set([...f.o, ...f.x, ...f.y, ...f.z]) } }
function leaf(s: Sink): void {
  const p = (x: number, y: number, z = 0): V3 => [x, y, z], { long: l, low, high } = GATE
  for (const [i, y] of [low, 5.2, 9.2].entries()) timber(s, p(0.2, y), p(l, y + 0.12), [0.5, 0.42], { seed: 31 + i, wedge: 0.8, segs: 8, rings: 7, crooked: 0.15 })
  // Pales, each split and pointed, none as long as the next.
  for (let i = 0; i < 7; i++) { const x = 0.7 + i * 1.52, top = high + 0.9 * dice(i + 3); timber(s, p(x, 0.5 + 0.4 * dice(i), 0.42), p(x + 0.2 * (dice(i + 9) - 0.5), top, 0.42), [0.42, 0.2], { seed: 41 + i, wedge: 0.9, segs: 7, rings: 7, crooked: 0.2 }) }
  timber(s, p(0.6, low + 0.2, -0.36), p(l - 0.6, 9, -0.36), [0.36, 0.34], { seed: 51, wedge: 0.8, segs: 7, rings: 8 })
}
/** The one on the round, `s0` metres along it. */
export function gate(site: Site, s0: number): void {
  const { at } = on(site, s0), out = (right: number, up = 0, along = 0): V3 => { const h = on(site, s0 + along, right); return [h.at[0], h.at[1] + up, h.at[2]] }
  const hinge = out(-5.6)
  swings(site, { id: 'alp.gate', hinge, catches: out(5.6), stay: out(-9.4, 0, 3.4), ground: Math.max(at[1], hinge[1]), posts: true })
}
/** A gate that hangs at `hinge` and strikes against `catches`, `WIDE` metres from there, and the third post with the chain. The leaf itself lives, the posts stand: its own, or whatever stands there already. He pushes it open whichever way he comes, and the stone on its chain pulls it to behind him. */
export const WIDE = 11.2
export function swings(site: Site, { id, hinge, catches, stay, ground, posts }: { id: string; hinge: V3; catches: V3; stay: V3; ground: number; posts: boolean }): void {
  const at = mix3(hinge, catches, 0.5)
  site.draw((s) => {
    if (posts) for (const [o, r, seed] of [[hinge, 1, 61], [catches, 0.92, 62]] as const) timber(s, add(o, [0, -2, 0]), add(o, [0.2, 16, 0.1]), [r, r * 0.86], { seed, wedge: 0.5, segs: 12, rings: 10, crooked: 0.15 })
    // The post for the chain, and stones wedged round their feet.
    timber(s, add(stay, [0, -2, 0]), add(stay, [0.4, 12.5, 0]), [0.8, 0.66], { seed: 63, wedge: 0.6, segs: 10, rings: 8 })
    for (let i = 0; i < 9; i++) { const o = [hinge, catches, stay][i % 3]!, a = i * 2.1, k = 0.45 + 0.4 * dice(i + 70); rock(s, turned([o[0] + Math.cos(a) * 1.5, site.land(o[0] + Math.cos(a) * 1.5, o[2] + Math.sin(a) * 1.5) + 0.12, o[2] + Math.sin(a) * 1.5], a), [k * 1.3, k * 0.8, k], 70 + i, { net: [10, 7] }) }
    // Iron eyes for the hinges.
    for (const y of [2, 9.5]) limb(s, [0, 1, 2, 3, 4].map((i): V3 => [hinge[0] + Math.cos(i * 1.57) * 0.98, hinge[1] + y, hinge[2] + Math.sin(i * 1.57) * 0.98]), () => 0.16, { seed: y, segs: 6, rings: 14, stuff: ALP.iron, lump: 0, colour: rusty(3), flat: 1.8 })
  }, { solid: true, floor: 'wood', seen: 260 })
  /** The frame of the leaf: along it from the hinge to the catch, turned by so much. */
  const across = Math.atan2(hinge[2] - catches[2], catches[0] - hinge[0]), frame = (open: number): Frame => turned([hinge[0], ground, hinge[2]], across + open)
  const RING: V3 = [6.4, 9.4, 0], over = add(stay, [0.4, 12.2, 0]), taut = (open: number): number => Math.hypot(...sub(atIn(frame(open), RING), over)), closed = taut(0), hung = one(LEAF), weight = one(WEIGHT), chain = { prop: LINK, at: new Float32Array(64 * 12), n: 0 }
  /** The stone at its end rises as the gate goes open. */
  const stoneAt = (me: GateMe): V3 => [over[0] + 0.12 * me.v, over[1] - 5.4 + (taut(me.shows) - closed) * 0.8, over[2] + 0.75]
  site.actor<GateMe>({
    id, at, wakes: 70, seen: 260, begin: () => ({ open: 0, v: 0, shut: -999, shows: 0, leans: -999 }),
    copies(me) {
      const stone = stoneAt(me)
      hung.set(frame(me.shows))
      weight.set(turned(stone, 0.12 * me.v))
      // From a ring on the leaf over a fork on the third post, and down to the stone.
      chain.n = links(chain.at, links(chain.at, 0, atIn(frame(me.shows), RING), over, 1.3), add(over, [0, 0, 0.75]), add(stone, [0, 0.9, 0]), 0)
      return [hung, weight, chain]
    },
    step(me, s) {
      const { ride: r } = s, f = frame(me.open), d: V3 = [r.at[0] - f.o[0], 0, r.at[2] - f.o[2]], along = d[0] * f.x[0] + d[2] * f.x[2], side = d[0] * f.z[0] + d[2] * f.z[2], reach = 0.75 + GATE.half
      if (!s.fall && r.at[1] < ground + 9 && along > 0.4 && along < GATE.long + 0.6 && Math.abs(side) < reach) {
        // He leans on it with his wheel: it goes as fast as he does there, and he loses a little by it.
        const push = ((side > 0 ? -1 : 1) * (reach - Math.abs(side))) / Math.max(2.5, along), to = Math.sign(push) || 1
        // It creaks when he comes, and not as long as he stands there.
        if (s.tick - me.leans > 30) say(s, 'alp-gate-opens', 2, add(f.o, f.x, along), Math.min(1, Math.abs(r.v) / 9))
        me.leans = s.tick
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
      const since = s.tick - me.shut
      me.shows = me.open + (since < 26 ? 0.006 * Math.sin(since * 1.4) * (1 - since / 26) : 0)
    },
    draw() {},
  })
}
/** One link of a chain, along x, flat. */
const LINK: Prop = { id: 'alp.link', seen: 90, draw: (s) => limb(s, [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k): V3 => [Math.cos(k * 0.7854) * 0.42, 0, Math.sin(k * 0.7854) * 0.2]), () => 0.075, { seed: 1, segs: 5, rings: 12, stuff: ALP.iron, lump: 0, colour: IRON }) }
/** Lays so many links as fit from a to b, sagging, every other one on its edge, from the `n`th on; and says how many lie there then. */
function links(at: Float32Array, n: number, a: V3, b: V3, sag: number): number {
  const many = Math.min(at.length / 12 - n, Math.max(2, Math.round(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 0.62)))
  const on_ = (v: number): V3 => { const p = mix3(a, b, v); return [p[0], p[1] - sag * 4 * v * (1 - v), p[2]] }
  for (let i = 0; i < many; i++) {
    const p = on_((i + 0.5) / many), x = unit(sub(on_((i + 1) / many), on_(i / many)))
    // Level across it; straight down it has no side of its own.
    const side: V3 = Math.abs(x[1]) > 0.97 ? [0, 0, 1] : unit([-x[2], 0, x[0]]), up = cross(side, x), [y, z] = i % 2 ? [up, side] : [side, mul(up, -1)]
    at.set([...p, ...x, ...y, ...z], (n + i) * 12)
  }
  return n + many
}

// ---- the spring

/** Water that runs: a thread of it from `a` that falls to the height `low`, thrown out so far. */
function thread(s: Sink, a: V3, way: V3, low: number, t: number): void {
  const drop = a[1] - low
  limb(s, [0, 0.2, 0.4, 0.6, 0.8, 1].map((v): V3 => [a[0] + way[0] * v, a[1] - drop * v * v, a[2] + way[2] * v]), (v) => 0.17 - 0.06 * v + 0.026 * Math.sin(v * 21 - t * 17), { seed: 1, segs: 8, rings: 18, stuff: STUFF.water, lump: 0.06, colour: [0.34, 0.45, 0.47] })
}
/** To the left of the path a stone that is wet the whole year; out of it a hollowed branch, under that a basin, and what it does not hold goes over the path in a gutter. On a post hangs a tin mug, for whoever is large enough. */
export function spring(site: Site, s0: number): void {
  const p = (along: number, right: number, up = 0): V3 => on(site, s0 + along, right, up).at, yaw = on(site, s0).yaw
  const pipe = p(-0.9, -14.7, 6.75), mouth = p(0.2, -7.9, 5), basin = p(0.4, -7.7), rim = basin[1] + 2
  /** The foot of the post with the mug, and how far before its middle that hangs: a little more than the post and the mug are thick. */
  const nail = p(6.6, -7.2), side = outward(yaw), HANGS = 1.6, at = (out: number, up: number): V3 => [nail[0] + 0.16 + side[0] * out, nail[1] + 6.4 + up, nail[2] + 0.11 + side[2] * out]
  // Slate, and dark, for it never dries: of the same warm grey as the others it was the colour of the snail, who sits right before it on his helmet when one comes up here (an art director, 2027-01-01).
  const SLATE: RGB = [0.25, 0.285, 0.3]
  site.draw((s) => {
    rock(s, turned(p(-1.6, -14.6, 1.6), yaw + 0.5), [5.2, 5.4, 3.6], 81, { net: [34, 24], faces: 8, base: SLATE })
    rock(s, turned(p(3.8, -13.2, 0.7), yaw + 1.9), [3, 2.6, 2.4], 82, { net: [24, 16], base: SLATE })
    rock(s, turned(p(-6.4, -11.6, 0.3), yaw), [2, 1.5, 1.7], 83, { net: [20, 13], base: SLATE })
    // What the branch lies on, and what holds it down.
    rock(s, turned(p(-0.6, -13.1, 5.25), yaw + 0.3, 0, 0.12), [2.1, 0.72, 1.3], 84, { net: [18, 12] })
    rock(s, turned(p(-1.2, -14.9, 7), yaw + 1.1, 0.1, -0.08), [1.8, 0.62, 1.35], 85, { net: [18, 12] })
    // Half a branch, hollowed out.
    net(s, 10, 7, (u, v) => { const o = mix3(pipe, mouth, v), inner = u > 0.5, r = inner ? 0.34 : 0.5, b = Math.PI + Math.PI * (inner ? 2 - 2 * u : 2 * u); return [o[0] + Math.cos(yaw) * Math.cos(b) * r, o[1] + Math.sin(b) * r, o[2] - Math.sin(yaw) * Math.cos(b) * r] },
      { stuff: ALP.bark, turn: true, colour: (u) => (u > 0.5 ? DARK : [0.44, 0.35, 0.28]) })
  }, { solid: true, floor: 'stone', seen: 260 })
  site.draw((s) => {
    // The basin: a block of gneiss that somebody has hollowed out, its rim worn where they set their buckets down, moss on the side that never dries.
    const f = turned([basin[0], basin[1], basin[2]], yaw + 0.12), rows = [[0.96, -0.8], [1, 0.2], [1.01, 1.1], [0.985, 1.72], [0.93, 1.98], [0.85, 2.02], [0.77, 1.94], [0.71, 1.66], [0.66, 1.2], [0.5, 0.75], [0.26, 0.6], [0.001, 0.56]] as const
    net(s, 44, rows.length - 1, (u, v) => {
      const [k, y] = rows[Math.round(v * (rows.length - 1))]!, a = -u * Math.PI * 2, c = Math.cos(a), n = Math.sin(a), square = 1 / (Math.abs(c) ** 3.4 + Math.abs(n) ** 3.4) ** (1 / 3.4), inner = v > 0.55 ? 1 / square + (1 - 1 / square) * 0.55 : 1
      const p: V3 = [c * square * inner * k * 4.5, y, n * square * inner * k * 2.7], rough = 0.13 * lumps(p, 1.4, 8) + 0.05 * lumps(p, 0.5, 9)
      return atIn(f, [p[0] * (1 + rough * 0.3), p[1] + rough * (y > 1.5 ? 0.5 : 1) - (y > 1.9 && p[0] > 2 ? 0.12 : 0), p[2] * (1 + rough * 0.5)])
    }, { round: true, turn: true, stuff: ALP.rock, colour: (u, v, q) => (v > 0.62 ? [0.3, 0.3, 0.27] : mix3(gneiss(87)(u, v, q), [0.62, 0.59, 0.54], v > 0.3 ? 0.5 : 0)) })
    // The post with the mug.
    const o = nail; timber(s, add(o, [0, -2, 0]), add(o, [0.3, 11.4, 0.2]), [0.82, 0.7], { seed: 97, wedge: 0.6, segs: 11, rings: 9 })
    // A forged nail as long as the mug is wide, its tip bent up: so it hangs beside the post and not in it.
    limb(s, [at(0.3, -0.05), at(HANGS - 0.25, -0.02), at(HANGS + 0.04, 0), at(HANGS + 0.2, 0.24)], () => 0.075, { seed: 1, segs: 6, rings: 9, stuff: ALP.iron, lump: 0, colour: IRON })
  }, { solid: true, floor: 'wood', seen: 260 })
  const hook = at(HANGS, 0.05)
  // Its water, never quite still, for more comes all the time.
  site.draw((s) => net(s, 40, 9, (u, v) => { const a = -u * Math.PI * 2, r = v * 0.79, c = Math.cos(a), n = Math.sin(a), square = 1 / (Math.abs(c) ** 2.6 + Math.abs(n) ** 2.6) ** (1 / 2.6), x = c * square * r * 4.1, z = n * square * r * 2.45, far = Math.hypot(x, z - 0.2); return atIn(turned([basin[0], rim - 0.3, basin[2]], yaw + 0.12), [x, 0.05 * Math.sin(far * 5.5) * Math.exp(-far * 0.5), z]) },
    { round: true, stuff: STUFF.water, colour: [0.2, 0.3, 0.3] }), { seen: 120 })
  const cup = one(MUG)
  site.actor<{ swing: number; v: number; rang: number }>({
    id: 'alp.spring', at: basin, wakes: 90, seen: 120, begin: () => ({ swing: 0, v: 0, rang: -99 }),
    step(me, s) {
      const far = Math.hypot(s.ride.at[0] - hook[0], s.ride.at[1] + 2.6 - (hook[1] - 1), s.ride.at[2] - hook[2])
      if (far < 2.1 && s.tick - me.rang > 40) { me.rang = s.tick; me.v += 4; say(s, 'alp-mug', 2, hook, 0.8) }
      me.v += (-38 * me.swing - 1.1 * me.v + 0.3 * Math.sin(s.tick * 0.031)) / 60
      me.swing += me.v / 60
    },
    copies: (me) => { cup.set(turned(hook, yaw, 0, me.swing)); return [cup] },
    draw(_me, s, st) {
      const way: V3 = [mouth[0] - pipe[0], 0, mouth[2] - pipe[2]], l = Math.hypot(way[0], way[2]) || 1
      // It begins in the hollow of the branch, not at its edge.
      thread(s, [mouth[0] - (way[0] / l) * 0.7, mouth[1] - 0.02, mouth[2] - (way[2] / l) * 0.7], [(way[0] / l) * 2.1, 0, (way[2] / l) * 2.1], rim - 0.34, st.tick / 60)
    },
  })
}
/** Away from the middle of the path's right side, seen from the left. */
const outward = (yaw: number): V3 => [Math.sin(yaw), 0, Math.cos(yaw)]
/** Enamel that was white once, blue at its rim, chipped down to the iron. By its handle it hangs on its side, and its mouth looks along the path. */
const MUG: Prop = { id: 'alp.mug', draw: mug }
function mug(s: Sink): void {
  const lies = turned([0, 0, 0], 0, 0, 1.4), WHITE: RGB = [0.74, 0.74, 0.7], BLUE: RGB = [0.13, 0.2, 0.42], CHIP: RGB = [0.12, 0.1, 0.1]
  /** In the mug's own measure: `up` along it from its foot to its mouth, `to` towards its handle. */
  const p = (to: number, up: number, side: number): V3 => add(add([side * lies.z[0], side * lies.z[1] - 1.06, side * lies.z[2]], lies.x, to), lies.y, up)
  limb(s, [p(0.62, 0.42, 0), p(0.98, 0.46, 0), p(1.1, 0.2, 0), p(1.06, -0.12, 0), p(0.86, -0.34, 0), p(0.6, -0.38, 0)], () => 0.075, { seed: 1, segs: 7, rings: 18, stuff: ALP.tin, lump: 0, colour: BLUE })
  const chipped = (c: RGB, q: V3): RGB => mix3(c, CHIP, rise(0.45, 0.52, lumps(q, 0.34, 6)))
  for (const inner of [false, true]) net(s, 26, 10, (u, v) => { const a = u * Math.PI * 2, r = (inner ? 0.63 : 0.68) + (v > 0.95 ? 0.03 : 0); return p(Math.cos(a) * r, lerp(-0.7, 0.72, v), Math.sin(a) * r) }, { round: true, stuff: ALP.tin, turn: !inner, colour: (_u, v, q) => chipped(v > 0.94 ? BLUE : WHITE, q) })
  net(s, 26, 4, (u, v) => { const a = u * Math.PI * 2; return p(Math.cos(a) * 0.68 * v, -0.7, Math.sin(a) * 0.68 * v) }, { round: true, stuff: ALP.tin, colour: (_u, _v, q) => chipped(WHITE, q) })
}

// ---- small things

/** A horse shoe, two metres long, worn thin at the toe; in its groove the holes for the nails, and in one of them there is still one. Flat it lies in y = 0, its toe towards +x. */
export const SHOE: Prop = {
  id: 'alp.shoe', floor: 'metal',
  draw(s) {
    const at = (v: number): V3 => { const a = (v - 0.5) * 4.25; return [Math.cos(a) * 1.05, 0.14, Math.sin(a) * 0.92 * (1 - 0.1 * Math.cos(a))] }
    net(s, 8, 40, (u, v) => { const o = at(v), a = u * Math.PI * 2, w = 0.3 - 0.05 * Math.sin(v * Math.PI), q: V3 = [o[0] * 0.98, 0, o[2]], l = Math.hypot(q[0], q[2]) || 1, c = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.5 * w, h = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.5 * 0.13, groove = Math.sin(a) > 0.9 && v > 0.1 && v < 0.9 ? -0.06 : 0; return [o[0] + (q[0] / l) * c, o[1] + h + groove, o[2] + (q[2] / l) * c] }, { round: true, stuff: ALP.iron, turn: true, colour: rusty(9) })
// Three holes on one side and four on the other, black, for one sees right through; the nail has a square head.
    const at2 = (v: number, out: number, up: number): V3 => { const o = at(v), l = Math.hypot(o[0], o[2]) || 1; return [o[0] * 0.98 + (o[0] / l) * out, o[1] + up, o[2] + (o[2] / l) * out] }
    for (const v of [0.14, 0.23, 0.32, 0.66, 0.74, 0.82, 0.9]) {
      const nail = v === 0.23, h = nail ? 0.16 : 0.083, [e, w] = nail ? [0.011, 0.06] : [0.009, 0.05]
      s.quad(at2(v - e, -w, h), at2(v + e, -w, h), at2(v + e, w, h), at2(v - e, w, h), [0, 1, 0], nail ? RUST : [0.03, 0.025, 0.02], ALP.iron)
    }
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
      for (const o of [a, b]) for (const k of [-0.8, 0.8]) { const q: V3 = [o[0] * 0.9 + 0.1 * (a[0] + b[0]) / 2 + Math.cos(h.yaw) * k, 0, o[2] * 0.9 + 0.1 * (a[2] + b[2]) / 2 - Math.sin(h.yaw) * k]; timber(s, [q[0], site.land(q[0], q[2]) - 1, q[2]], [q[0], y - 0.6, q[2]], [0.62, 0.6], { seed: 130 + k + up + o[0], wedge: 0.5, segs: 8, rings: 5 }) }
    }
  }, { solid: true, floor: 'wood', seen: 260 })
}
