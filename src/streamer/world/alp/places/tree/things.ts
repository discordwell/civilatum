import { atIn, cross, hex, stamp, turned, Sink, type Frame } from '../../../../deadwatch/ending/mesh'
import { hash, mix, rise } from '../../../land/noise'
import { say } from '../../../ride'
import { poise } from '../../../ride/body'
import { throwHim } from '../../../ride/fling'
import { loosen } from '../../../ride/loose'
import type { Actor, Prop, RGB, Site, State, World } from '../../../types'
import { ALP } from '../../stuff'
import { cord, lathe, lid, skin, timber } from '../yard/form'
import { APPLES } from './apples'
import { ACROSS_, add, along, BASKET, bitAt, clamp, GREAT, LADDER, OTHERS, POLE, sub, unit, type V3 } from './plan'

// What people have left at the tree: the forked pole under the great limb, the ladder, the basket, a nest box; and a branch that a storm has left.

const GREY: RGB = hex(0x8f8778), HONEY: RGB = hex(0xa98a5e), CUT: RGB = hex(0xb99c6c)
const log = { stuff: ALP.beam, cut: ALP.cut, c: GREY, end: CUT, square: 2 } as const

/** A young ash with its fork, stood under the limb when that began to go down, and a wad of sacking in the fork. */
function pole(site: Site): void {
  const [fx, , fz] = POLE.foot, foot: V3 = [fx, site.land(fx, fz) - 0.6, fz], to = POLE.top, bit = along(GREAT).reduce((a, b) => (Math.hypot(a.at[0] - to[0], a.at[2] - to[2]) < Math.hypot(b.at[0] - to[0], b.at[2] - to[2]) ? a : b))
  const under = add(bit.at, [0, 1, 0], -bit.r), way = unit(sub(under, foot)), fork = add(under, way, -2.6), side = unit(cross(bit.go, [0, 1, 0]))
  site.draw((s) => {
    timber(s, foot, fork, { ...log, high: 0.95, wide: 0.92, thin: 0.72, n: 3, bow: 0.7, rough: 0.5, along: 14 })
    for (const k of [-1, 1]) timber(s, add(fork, way, -0.8), add(add(under, side, k * (bit.r + 0.35)), way, 1.5), { ...log, high: 0.5, wide: 0.46, thin: 0.72, n: 5 + k, bow: 0.25, rough: 0.4, along: 5 })
    cord(s, [-1, -0.6, 0, 0.6, 1].map((q) => { const a = Math.PI * (1.5 + q * 0.42), o = bit.r + 0.12; return add(add(bit.at, side, Math.cos(a) * o), [0, 1, 0], Math.sin(a) * o) }), 0.42, hex(0x86795f), ALP.wool, 8)
    // A few flat stones round its foot, so that it does not go in.
    for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.4, x = fx + Math.cos(a) * 1.7, z = fz + Math.sin(a) * 1.7; lathe(s, [x, site.land(x, z) - 0.25, z], [0.05 * Math.cos(a), 1, 0.05], [[0, 0.9], [0.35, 1.02 - 0.2 * hash(i, 1)], [0.55, 0.8], [0.6, 0.01]], hex(0x8d897f), ALP.rock, { segs: 9, dents: 0.5, n: i }) }
  }, { solid: true, floor: 'wood', seen: 500 })
}

/** Two poles and what is between them, as fruit is picked with here: it leans on the limb, and goes on over that into the leaves. */
function ladder(site: Site): void {
  const bit = bitAt(GREAT, LADDER.on), go = unit([bit.go[0], 0, bit.go[2]]), out: V3 = [-go[2], 0, go[0]], top = add(add(bit.at, out, -bit.r * 0.75), [0, 1, 0], bit.r * 0.75 + 0.4), foot = add(top, out, LADDER.out), ground = (p: V3): V3 => [p[0], site.land(p[0], p[2]) - 0.4, p[2]]
  const [a, b] = [-1, 1].map((k) => ({ low: ground(add(foot, go, k * LADDER.half[1])), high: add(top, go, k * LADDER.half[0]) })) as [{ low: V3; high: V3 }, { low: V3; high: V3 }], long = Math.hypot(...sub(a.high, a.low)), at = (p: { low: V3; high: V3 }, d: number): V3 => add(p.low, unit(sub(p.high, p.low)), d)
  site.draw((s) => {
    for (const [k, p] of [a, b].entries()) timber(s, p.low, at(p, long + LADDER.over - k * 0.8), { ...log, high: 0.44, wide: 0.42, thin: 0.76, n: 21 + k, bow: 0.3, rough: 0.3, along: 16 })
    // One is missing, and one has been put in new.
    for (let i = 0; i < 9; i++) { const d = 3.6 + i * 4.75; if (i !== 2 && d < long + LADDER.over - 1.5) timber(s, at(a, d - 0.05), at(b, d + 0.12 * hash(i, 3)), { ...log, high: 0.24, wide: 0.24, n: 30 + i, rough: 0.2, along: 4, round: 8, c: i === 4 ? HONEY : GREY }) }
  }, { solid: true, floor: 'wood', seen: 420 })
}
/** What a storm has broken off: silver, without bark, its twigs snapped short; it has lain there so long that it has worn itself a bed. */
function broken(site: Site): void {
  const [a, b] = ACROSS_, go = unit(sub(b, a)), r = 0.5, p = (d: number, down = r, side = 0): V3 => add(add(add(a, go, d), [0, 1, 0], -down), unit(cross(go, [0, 1, 0])), side), long = Math.hypot(...sub(b, a))
  site.draw((s) => {
    cord(s, [p(-3.9, r + 0.75, 0.62), p(-3.3, r + 0.5, 0.5), p(-2.7, r + 0.36, 0.34), p(-1.6, r + 0.12, 0.12), p(0), p(long * 0.35, r + 0.03, -0.05), p(long * 0.7, r - 0.01, 0.04), p(long), p(long + 1.6, r - 0.15, 0.1), p(long + 3.4, r - 0.7, 0.5), p(long + 5, r - 1.6, 0.6), p(long + 5.7, r - 2.1, 0.5)], (u) => (0.56 - 0.2 * u) * (u < 0.12 ? 0.12 + 7.3 * u : u > 0.95 ? 0.25 : 1), hex(0xb5a48b), ALP.beam, 11)
    for (const [d, side, up, l, k] of [[-2.4, 1, 0.5, 1.6, 0.2], [1.7, -1, -0.5, 1.1, 0.15], [long + 1.2, 1, 0.9, 2.2, 0.17], [long + 2.8, -1, 0.7, 1.7, 0.13]] as const) { const o = p(d), e = add(add(add(o, unit(cross(go, [0, 1, 0])), side * l * 0.8), [0, 1, 0], up * l), go, 0.5 * l); cord(s, [o, add(add(o, sub(e, o), 0.5), [0, 1, 0], 0.12), e], (u) => k * (1.35 - 1.2 * u), hex(0xab9a80), ALP.beam, 7) }
  }, { solid: true, floor: 'wood', seen: 260 })
}

// ---- the basket

const HIGH = 4.7, WIDE = [2.5, 3.15] as const
const wicker = ((): ((s: Sink) => void) => {
  const at = (h: number): number => mix(WIDE[0], WIDE[1], rise(-0.3, 1, h / HIGH)), stakes = 15, rows = 13
  return (s) => {
    // Withies that go in and out between the stakes, each row the other way round.
    const wall = (nu: number, inside: boolean): void => skin(s, nu, rows * 2, (u, v) => {
      const a = (u === 1 ? 0 : u) * Math.PI * 2, row = v * rows, k = Math.floor(Math.min(row, rows - 0.01)), over = Math.sin(a * stakes + k * Math.PI), round = Math.sin((row - k) * Math.PI), r = at(v * HIGH) + (inside ? -0.26 : 0) + (inside ? -1 : 1) * (0.05 * round + 0.07 * over * (0.35 + 0.65 * round))
      return [Math.cos(a) * r, v * HIGH, Math.sin(a) * r]
    }, { c: (u, v) => { const k = Math.floor(Math.min(v * rows, rows - 0.01)), over = Math.sin(u * 2 * Math.PI * stakes + k * Math.PI), tone = (0.72 + 0.2 * over + 0.25 * (hash(k, 4) - 0.5) + 0.16 * Math.sin((v * rows - k) * Math.PI)) * (inside ? 0.35 + 0.5 * v : 1); return [0.78 * tone, 0.6 * tone, 0.36 * tone] }, stuff: ALP.straw, flip: !inside })
    wall(stakes * 6, false)
    wall(stakes * 2, true)
    // Its rim is a plait, its handle two withies wound round one another.
    const rim = (r: number, y: number, w: number): V3[] => Array.from({ length: 41 }, (_, i) => { const a = (i / 40) * Math.PI * 2; return [Math.cos(a) * r, y + w * Math.sin(a * 20), Math.sin(a) * r] })
    for (const k of [0, Math.PI]) cord(s, rim(at(HIGH) - 0.1, HIGH + 0.05, 0.1).map((p, i) => add(p, [0, 1, 0], 0.09 * Math.cos(i * 1.6 + k))), 0.17, hex(0x8a6a40), ALP.straw, 6)
    for (const k of [0, Math.PI]) cord(s, Array.from({ length: 22 }, (_, i) => { const a = (i / 21) * Math.PI, q = i * 0.9 + k; return [Math.cos(a) * (at(HIGH) - 0.12) + 0.12 * Math.cos(q) * Math.cos(a), HIGH - 0.4 + Math.sin(a) * 4.9 + 0.12 * Math.cos(q), 0.13 * Math.sin(q)] as V3 }), 0.15, hex(0x97764a), ALP.straw, 6)
    lid(s, Array.from({ length: 18 }, (_, i): V3 => { const a = -(i / 18) * Math.PI * 2; return [Math.cos(a) * 2.6, 0.4, Math.sin(a) * 2.6] }), [0, 1, 0], [0.2, 0.15, 0.09], ALP.straw)
  }
})()
/** What lies in it: where, and which of them. */
const INSIDE: readonly (readonly [x: number, y: number, z: number, kind: number])[] = Array.from({ length: 17 }, (_, i) => { const row = i < 9 ? 0 : 1, a = i * 2.4, r = Math.sqrt(((row ? i - 9 : i) + 0.4) / (row ? 8 : 9)) * (row ? 1.75 : 2); return [Math.cos(a) * r, 1.1 + row * 1.05 + 0.12 * hash(i, 2), Math.sin(a) * r, i % 3] as const })

interface BasketMe { /** The tick at which somebody fell into it or ran against it, 0 for not; and at which it stands up again. */ since: number; /** It goes over without him. */ alone: boolean; upright: number; tilt: number; poured: number }
const stands = (m: BasketMe | undefined): boolean => !m || (!m.since && !m.upright)
const drawn = (f: (s: Sink) => void): Sink => { const s = new Sink(); f(s); return s }
const TIPS = 74, OVER = 98 * (Math.PI / 180)
/** As it goes over it is a thing that moves, and looks no different for that. */
const MOVES: readonly Prop[] = [{ id: 'basket', solid: true, seen: 260, draw: wicker }, ...APPLES.map((k): Prop => ({ id: `in ${k.id}`, seen: 200, draw: k.draw, far: k.far }))]
/** The way it falls: down the slope. */
const DOWN = -1.45
function basketAt(site: { y: number }, tilt: number): Frame {
  // It turns about the edge of its foot.
  const edge: V3 = [BASKET[0] + Math.cos(DOWN) * WIDE[0], site.y, BASKET[2] - Math.sin(DOWN) * WIDE[0]], f = turned([0, 0, 0], DOWN, 0, -tilt)
  return { ...f, o: add(edge, f.x, -WIDE[0]) }
}
function basket(site: Site): void {
  const ground = { y: site.land(BASKET[0], BASKET[2]) - 0.25 }, mid = basketAt(ground, 0.07)
  const me: Actor<BasketMe> = {
    id: 'tree.basket', at: [BASKET[0], ground.y, BASKET[2]], wakes: 120, seen: 260,
    begin: () => ({ since: 0, alone: false, upright: 0, tilt: 0.07, poured: 0 }),
    step(m, s, w) {
      const r = s.ride, d = sub(s.fall ? s.fall.him.at : r.at, [BASKET[0], ground.y, BASKET[2]]), flat = Math.hypot(d[0], d[2])
      if (!m.since) {
        // It stands up again when nobody looks.
        if (m.upright && s.tick > m.upright && flat > 40) { m.upright = 0; m.tilt = 0.07; m.poured = 0; for (const { i } of mineIn(w)) s.loose = s.loose.filter((l) => l.i !== i) }
        if (m.upright || s.held || s.rail || r.kind !== 'wheel') return
        // Whoever comes down near it comes down in it.
        if (r.air > 6 && r.vy < 0 && d[1] > HIGH && d[1] < 20 && flat < 5.5 && !s.fall) { r.at = add(r.at, [-d[0] / flat, 0, -d[2] / flat], Math.min(flat, 0.055)); r.v *= 0.975 }
        if (s.fall || !(flat < WIDE[1] - 0.2 && d[1] < HIGH && d[1] > 0.5 && r.vy < -2)) return
        m.since = s.tick
        m.alone = false
        s.held = me.id
        say(s, 'basket', 4, r.at, 1, me.id)
        return
      }
      if (!m.alone && (s.held !== me.id || r.kind !== 'wheel')) { m.since = 0; m.upright = s.tick + 600; return }
      const wait = m.alone ? 2 : 18, last = m.alone ? 46 : TIPS, t = s.tick - m.since, u = clamp((t - wait) / (last - wait))
      // It takes him, thinks it over, and goes over.
      m.tilt = 0.07 + (OVER - 0.07) * u * u * u + 0.09 * Math.sin(t * 0.55) * Math.exp(-t / 14)
      const f = basketAt(ground, m.tilt)
      if (m.alone || r.kind !== 'wheel') { if (t >= last) pours(m, s, w, f); return }
      const p = poise(r), deep = 2.3 + 1.1 * Math.exp(-t / 7)
      r.at = atIn(f, [0, deep, 0])
      r.up = unit(add([0, 1, 0], f.y, 0.8))
      Object.assign(r, { v: 0, side: 0, vy: 0, air: 0, lean: 0.12 * Math.sin(t * 0.4), leanV: 0, crouch: 0, wait: null, danger: 0 })
      r.yaw += Math.atan2(Math.sin(DOWN - r.yaw), Math.cos(DOWN - r.yaw)) * 0.07
      p.squash = 0.9 * Math.exp(-t / 9)
      if (t < last) return
      s.held = null
      throwHim(s, [Math.cos(DOWN) * 7, 2, -Math.sin(DOWN) * 7], true)
      r.yaw = DOWN
      r.up = [0, 1, 0]
      pours(m, s, w, f)
    },
    // Whoever runs against it has it over.
    hit(m, _i, hard, s) {
      if (m.since || m.upright || hard < 2) return
      Object.assign(m, { since: s.tick, alone: true })
      say(s, 'basket', 3, s.ride.at, 0.6, me.id)
    },
    body: (m) => (m.since || m.upright ? [] : [{ shape: 'post', f: { ...mid, o: atIn(mid, [0, HIGH / 2 - 0.4, 0]) }, half: [WIDE[1] - 0.3, HIGH / 2 - 0.5, WIDE[1] - 0.3], floor: 'cloth', gives: true }]),
    // As long as it stands it is one of the things that stand (`there`).
    copies(m) {
      if (stands(m)) return []
      const f = basketAt(ground, m.tilt), lie = INSIDE.flatMap(([x, y, z, k], i) => (!m.poured || i > 8 ? [{ k, f: { ...turned([0, 0, 0], i, i * 0.7), o: atIn(f, [x, m.poured ? 0.75 + 0.3 * (i % 2) : y, z]) } }] : []))
      return MOVES.map((prop, n) => { const all = n ? lie.filter((l) => l.k === n - 1).map((l) => l.f) : [f]; return { prop, at: Float32Array.from(all.flatMap((q) => [...q.o, ...q.x, ...q.y, ...q.z])), n: all.length } })
    },
    draw() {},
  }
  site.actor(me)
  site.draw(function* (s) {
    stamp(s, drawn(wicker), mid)
    yield
    for (const [i, [x, y, z, k]] of INSIDE.entries()) {
      stamp(s, drawn(APPLES[k]!.draw), { ...turned([0, 0, 0], i, i * 0.7), o: atIn(mid, [x, y, z]) })
      yield
    }
  }, { seen: 260, there: (s) => stands(s.cast[me.id] as BasketMe | undefined) })
  // From the side to which it goes over, and from above: over the rim one sees him sit in it, and then he comes out.
  site.lens({ id: me.id, at: [BASKET[0], ground.y + 6, BASKET[2]], half: [12, 14, 12], blend: 0.6, eye: (s, shape) => {
    if (s.held !== me.id) return null
    const k = shape < 1 ? 1.25 : 1
    return { at: [BASKET[0] + 5.5 * k, ground.y + 9.8 * k, BASKET[2] + 9.5 * k], aim: [BASKET[0], ground.y + 4.3, BASKET[2] + 0.6], up: [0, 1, 0], wide: 0.88, on: add(s.ride.at, [0, 2, 0]) }
  } })
  for (let i = 0; i < 9; i++) site.loose(APPLES[INSIDE[i]![3]]!, BASKET[0], BASKET[2], { y: -40 - i * 2 })
}
/** All of it rolls down the slope. */
function pours(m: BasketMe, s: State, w: World, f: Frame): void {
  m.since = 0
  m.upright = s.tick + 600
  m.poured = s.tick
  mineIn(w).forEach(({ i }, k) => loosen(w, s, i, { at: atIn(f, [INSIDE[k]![0] * 0.7, 3 + INSIDE[k]![1] * 0.5, INSIDE[k]![2] * 0.7]), v: [Math.cos(DOWN) * (4 + 3 * hash(k, 1)), 1 + 2 * hash(k, 2), -Math.sin(DOWN) * (4 + 3 * hash(k, 3))], w: [2, 1, -3] }))
  say(s, 'pours', 3, f.o, 1, 'tree.basket')
}
/** Those that wait under the ground until it goes over. */
const mine = new WeakMap<World, readonly { i: number }[]>()
function mineIn(w: World): readonly { i: number }[] {
  let all = mine.get(w)
  if (!all) mine.set(w, (all = w.loose.flatMap(({ kind, at }, i) => (kind.id.startsWith('apple.') && at[1] < 10 && Math.hypot(at[0] - BASKET[0], at[2] - BASKET[2]) < 1 ? [{ i }] : []))))
  return all
}

/** For titmice, on the limb that goes up, its hole away from the weather. */
function nestBox(site: Site): void {
  const b = bitAt(OTHERS[1]!, 12.5), out = unit([-0.8, 0, 0.6]), at = add(b.at, out, b.r + 0.95), f = turned(at, Math.atan2(-out[2], out[0]) + 0.05, 0, 0.03)
  site.draw((s) => {
    const p = (x: number, y: number, z: number): V3 => atIn(f, [x, y, z]), board = { stuff: ALP.board, cut: ALP.cut, c: hex(0x8d8272), end: CUT, rough: 0.15, along: 3 } as const
    timber(s, p(-0.95, -2.6, 0), p(-0.95, 2.7, 0), { ...board, high: 0.1, wide: 0.75, n: 1, up: out })
    timber(s, p(0.8, -1.7, 0), p(0.8, 1.45, 0), { ...board, high: 0.13, wide: 1.02, n: 2, up: out })
    for (const k of [-1, 1]) timber(s, p(-0.05, -1.7, 0.95 * k), p(-0.05, 1.6, 0.95 * k), { ...board, high: 0.12, wide: 0.9, n: 3 + k, up: f.z })
    timber(s, p(-0.05, -1.75, -1.05), p(-0.05, -1.75, 1.05), { ...board, high: 0.12, wide: 0.95, n: 6 })
    timber(s, p(-1.15, 2.05, 0), p(1.45, 1.5, 0), { ...board, high: 0.12, wide: 1.4, n: 7, c: hex(0x7c776c) })
    // The hole, and under it the peg somebody thought they needed.
    lathe(s, p(0.94, 0.55, 0), f.x, [[0, 0.44], [0.012, 0.4], [0.012, 0.01]], [0.02, 0.016, 0.012], ALP.board, { segs: 14 })
    timber(s, p(0.8, -0.25, 0), p(1.5, -0.2, 0), { ...board, square: 2, high: 0.08, wide: 0.08, n: 9, round: 6 })
  }, { solid: true, floor: 'wood', seen: 260 })
}

export function* things(site: Site): Generator<void, void, void> {
  pole(site)
  yield
  ladder(site)
  broken(site)
  yield
  basket(site)
  nestBox(site)
  yield
}
