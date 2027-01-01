import { add, atIn, ball, box, clamp, cross, dice, facing, mix3, mul, sub, turned, unit, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { hills, mix, rise } from '../../../land/noise'
import type { Site } from '../../../types'
import { ALP } from '../../stuff'
import { barked, mossy, ROUND } from './bark'
import { skin, steps } from './net'
import { DOWN } from './land'
import { CLEARING, inLog, LOG, LOGBED } from './plan'

// Where somebody from the hut makes his fire wood: trunks sawn a metre long and stacked, two planks on which he rolls them up, a block with an axe in it, a saw horse, and under it all that has come out of the saw in ten summers. He is not here today.

const Y = CLEARING.y
/** The stack: its middle, how thick a piece is, how long; and where its topmost ones lie. */
const STACK = { x: -224, z: -288, thick: 4.3, long: 16.5 } as const
const ROW = STACK.thick * 0.872
const TOP = Y + STACK.thick + 2 * ROW
/** The planks: where they begin on the ground and end on the stack, how wide the two of them are. */
const RAMP = { from: [-171, Y + 0.1, -288] as V3, to: [-220.6, TOP + 0.12, -288] as V3, wide: 5.2 } as const
const DUSTHILL = { x: -235, to: -228.6, z: -287.7, r: 16.5, high: 10.3 } as const

/** Metres a second down there, at the most. */
const FAST = 18.5

const PALE: RGB = [0.8, 0.62, 0.4], GREY: RGB = [0.55, 0.5, 0.45]
/** The end of a trunk that somebody has sawn off: where on it a corner lies stands in its paint, and how large it is, for the painter draws the rings (draw/alp/grove/stuffs.ts). */
function sawn(s: Sink, o: V3, n: V3, r: number, seed: number, edge: (a: number) => number = () => 1): void {
  const f = facing(o, n), segs = 28
  s.room(segs * 3 * 3)
  const put = (a: number, k: number): void => { const c = Math.cos(a) * k, q = Math.sin(a) * k, e = edge(a); s.corner(...add(add(o, f.x, c * r * e), f.y, q * r * e), ...n, [0.5 + 0.5 * c, 0.5 + 0.5 * q, clamp((r + (seed % 1) * 0.02) / 8)], ALP.sawn) }
  for (let i = 0; i < segs; i++) { const [a, b] = [(i / segs) * 2 * Math.PI, ((i + 1) / segs) * 2 * Math.PI]; put(a, 0); put(a, 1); put(b, 1) }
}
/** A piece of a trunk, from one end to the other, with its bark and its two ends. */
function piece(s: Sink, a: V3, b: V3, r: number, seed: number, moss = 0.35, cols = 26): void {
  const t = unit(sub(b, a)), long = Math.hypot(...sub(b, a)), x = unit(cross(Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], t)), y = cross(t, x), edge = (u: number): number => 1 + 0.04 * Math.sin(u * 2 + seed) + 0.025 * Math.sin(u * 5 + seed * 3)
  skin(s, {
    cols, rows: steps(8), round: true, stuff: ALP.spruce,
    at: (u, v) => { const k = -u * 2 * Math.PI, q = r * edge(k) * (1 + 0.02 * Math.sin(v * 9 + k * 2)); return add(add(add(a, t, v * long), x, Math.cos(k) * q), y, Math.sin(k) * q) },
    paint: (u, v, p, n) => barked(u * Math.min(ROUND, 2 * Math.PI * r), v * long + 3 + (seed % 5), mossy(p, n, 6 + p[1] - Y, moss)),
  })
  for (const [o, n] of [[a, mul(t, -1)], [b, t]] as const) {
    const g = facing(o, n)
    sawn(s, o, n, r, dice(seed), (u) => { const w = add(mul(g.x, Math.cos(u)), g.y, Math.sin(u)); return edge(Math.atan2(w[0] * y[0] + w[1] * y[1] + w[2] * y[2], w[0] * x[0] + w[1] * x[1] + w[2] * x[2])) * 0.985 })
    // Resin has run out of it, and stands there in drops.
    for (let i = 0; i < 7; i++) { const u = dice(seed * 3 + i) * 6.28, k = r * mix(0.66, 0.93, dice(seed + i * 5)), size = mix(0.07, 0.2, dice(seed * 7 + i) ** 2); ball(s, { ...g, o: add(add(add(o, g.x, Math.cos(u) * k), g.y, Math.sin(u) * k), n, size * 0.2) }, [size, size * mix(1.1, 2.1, dice(i + seed)), size * 0.7], [0.95, 0.6, 0.12], ALP.resin, 8) }
  }
}
/** Split wood, a plank, a handle: \`f\` lies along it. */
const plank = (s: Sink, f: Frame, half: V3, c: RGB, stuff: number = ALP.split): void => { const was = s.bevel; s.bevel = 0.08; box(s, f, half, c, stuff); s.bevel = was }
const along3 = (a: V3, b: V3, up: V3 = [0, 1, 0]): Frame => { const x = unit(sub(b, a)), z = unit(cross(x, up)); return { o: mix3(a, b, 0.5), x, y: cross(z, x), z } }

function stack(site: Site): void {
  const { x, z, thick, long } = STACK, rows = [4, 3, 2]
  for (const [j, n] of rows.entries()) for (let i = 0; i < n; i++) {
    const seed = 3 + j * 17 + i * 5, a = dice(seed), r = (thick / 2) * mix(0.93, 1.03, dice(seed + 1)), px = x + (i - (n - 1) / 2) * thick * 1.012, y = Y + thick / 2 + j * ROW, off = (a - 0.5) * 1.6
    site.draw((s) => piece(s, [px + 0.12 * (a - 0.5), y, z - long / 2 + off], [px - 0.12 * (a - 0.5), y, z + long / 2 + off], r, seed, j ? 0.25 : 0.55), { solid: true, floor: 'wood', seen: 420 })
  }
  // Two that have rolled away; and stakes that hold the lowest row.
  site.draw((s) => {
    piece(s, [-208, Y + 1.7, -271], [-196.6, Y + 1.7, -266], 1.75, 91, 0.9)
    piece(s, [-203, Y + 1.5, -304], [-188, Y + 1.5, -309], 1.6, 97, 0.9)
  }, { solid: true, floor: 'wood', seen: 260 })
  site.draw((s) => { for (const k of [-1, 1]) for (const q of [-1, 1]) { const o: V3 = [x + k * thick * 2.13, Y - 1, z + q * 5]; plank(s, along3(o, add(o, [k * 0.7, 7.5, 0]), [0, 0, 1]), [4.2, 0.42, 0.42], GREY, ALP.beam) } }, { solid: true, floor: 'wood', seen: 260 })
}
function ramp(site: Site): void {
  const { from, to, wide } = RAMP, f = along3(from, to), half = Math.hypot(...sub(to, from)) / 2
  site.draw((s) => {
    for (const k of [-1, 1]) {
      // Each bends a little under what has been rolled up on it.
      const n = 8, w = wide / 4 - 0.07, on = (u: number): V3 => atIn(f, [(u - 0.5) * 2 * half, -0.28 - 0.5 * Math.sin(Math.PI * u) * (0.8 + 0.2 * k), k * (wide / 4 + 0.02)])
      for (let i = 0; i < n; i++) plank(s, along3(on(i / n), on((i + 1) / n)), [half / n + 0.02, 0.26, w * (1 - 0.03 * dice(i + k * 9))], mix3(PALE, GREY, 0.45 + 0.35 * dice(i * 3 + k)), ALP.board)
    }
    // What holds them in the middle.
    piece(s, [-196, Y + 2.35, -293], [-196, Y + 2.35, -283], 2.35, 63, 0.7)
  }, { solid: true, floor: 'wood', seen: 420 })
  // Between the two is a crack: he sees it, and nothing falls into it.
  site.draw((s) => box(s, { ...f, o: atIn(f, [0, -0.36, 0]) }, [half * 0.98, 0.3, wide / 2 - 0.1], GREY, ALP.board), { solid: 'only', floor: 'wood' })
  site.way({ id: 'wood.ramp', pull: wide, points: [[-164, Y, -288], from, mix3(from, to, 0.5), to, [-228, TOP + 0.05, -288]] })
}
/** All that has come out of the saw: it lies as steep as sawdust lies, against the stack, and round on top. */
const heap = (x: number, z: number): number => {
  const cone = (d: number, r: number, high: number): number => { const y = high * (1 - d / r); return y <= 0 ? 0 : y > high * 0.86 ? high * (0.86 + 0.07 * Math.sin(((y / high - 0.86) / 0.14) * (Math.PI / 2))) : y }
  const d = Math.hypot(Math.max(0, DUSTHILL.x - x, x - DUSTHILL.to), z - DUSTHILL.z), y = cone(d, DUSTHILL.r, DUSTHILL.high)
  return y + (hills(x / 2.3, z / 2.3, 84) * 0.2 + hills(x / 0.8, z / 0.8, 85) * 0.06) * rise(0, 1.2, y)
}
function dusthill(site: Site): void {
  const net = (s: Sink, n: number, deep: number): void => skin(s, {
    cols: n, rows: steps(n), stuff: ALP.dust, paint: (_u, _v, p) => { const k = 0.9 + 0.2 * dice(Math.round(p[0] * 5) + Math.round(p[2] * 5) * 131); return [0.86 * k, 0.65 * k, 0.37 * k] }, flip: true,
    at: (u, v) => { const x = DUSTHILL.x + 3 + (v - 0.5) * 42, z = DUSTHILL.z + (u - 0.5) * 36; return [x, site.land(x, z) - 0.14 + heap(x, z) - deep * Math.min(1, heap(x, z)), z] },
  })
  site.draw((s) => net(s, 56, 0), { floor: 'sand', seen: 420 })
  // It gives: what carries him lies half a metre lower.
  site.draw((s) => net(s, 24, 0.55), { solid: 'only', floor: 'sand' })
}
/** An axe in its block, and what it has made so far. */
function block(site: Site): void {
  const o: V3 = [-206, site.land(-206, -274) - 0.4, -274], high = 7.4, top: V3 = [o[0], o[1] + high, o[2]]
  site.draw((s) => {
    piece(s, o, top, 3.9, 41, 0.6, 34)
    // Its head is sunk into the wood by a hand; the handle rises towards the sun.
    const h = turned([top[0] - 0.4, top[1] + 0.95, top[2] + 0.2], 0.7, 0, 0.62), steel: RGB = [0.5, 0.52, 0.55]
    for (const [a, b, wa, wb, ta, tb] of [[-1.55, -0.35, 1.55, 1.05, 0.035, 0.24], [-0.35, 0.75, 1.05, 0.92, 0.24, 0.34], [0.75, 1.35, 0.92, 0.85, 0.34, 0.33]] as const) for (const k of [-1, 1]) {
      const p = (u: number, w: number, t: number): V3 => atIn(h, [w, u, t * k])
      s.quad(p(a, -wa, ta), p(a, wa, ta), p(b, wb, tb), p(b, -wb, tb), unit(add(mul(h.z, k), h.y, (ta - tb) * 0.8)), steel, ALP.iron)
      for (const e of [-1, 1]) s.quad(p(a, e * wa, ta * 0), p(a, e * wa, ta), p(b, e * wb, tb), p(b, e * wb, 0), mul(h.x, e), steel, ALP.iron)
    }
    s.quad(atIn(h, [-0.85, 1.35, -0.33]), atIn(h, [0.85, 1.35, -0.33]), atIn(h, [0.85, 1.35, 0.33]), atIn(h, [-0.85, 1.35, 0.33]), h.y, steel, ALP.iron)
    const eye = (d: number): V3 => atIn(h, [d, 0.62 + 0.0035 * d * d * Math.sign(d), 0])
    for (let i = 0; i < 9; i++) plank(s, along3(eye(-1.3 + i * 1.35), eye(0.1 + i * 1.35), h.z), [0.71, 0.36 + 0.06 * Math.cos(i * 0.8), 0.22], mix3(PALE, GREY, 0.3))
  }, { solid: true, floor: 'wood', seen: 420 })
  // Split pieces, thrown on a heap.
  site.draw((s) => {
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4 + dice(i), r = mix(5.4, 10.5, dice(i + 3)), x = o[0] + Math.cos(a) * r, z = o[2] - 1.5 + Math.sin(a) * r * 0.62, f = turned([x, site.land(x, z) + 0.75 + (i > 9 ? 0.9 : 0), z], dice(i + 7) * 6.28, 0.14 * (dice(i) - 0.5), dice(i + 5) * 0.3), l = mix(2.2, 3.1, dice(i + 1)), w = mix(0.75, 1.15, dice(i + 2))
      wedge(s, f, l, w, i)
    }
  }, { solid: true, floor: 'wood', seen: 260 })
}
/** A quarter of a trunk: two sides that are split, one that is bark, and ends with a part of the rings. */
function wedge(s: Sink, f: Frame, l: number, w: number, seed: number): void {
  const p = (x: number, y: number, z: number): V3 => atIn(f, [x * l, y * w, z * w]), tone = mix3(PALE, [0.72, 0.5, 0.3], dice(seed) * 0.6)
  const A = [-0.95, -0.62], B = [0.95, -0.62], C = [0, 1]
  s.quad(p(-1, A[1]!, A[0]!), p(1, A[1]!, A[0]!), p(1, C[1]!, C[0]!), p(-1, C[1]!, C[0]!), unit(add(mul(f.y, 0.5), f.z, -0.86)), tone, ALP.split)
  s.quad(p(-1, B[1]!, B[0]!), p(1, B[1]!, B[0]!), p(1, C[1]!, C[0]!), p(-1, C[1]!, C[0]!), unit(add(mul(f.y, 0.5), f.z, 0.86)), mix3(tone, PALE, 0.4), ALP.split)
  const n = 5
  s.room(n * 6 + 18)
  for (let i = 0; i < n; i++) {
    const g = (u: number): readonly [number, number] => [mix(A[0]!, B[0]!, u), -0.62 - 0.36 * Math.sin(Math.PI * u)], [a, b] = [g(i / n), g((i + 1) / n)], put = (x: number, [z, y]: readonly [number, number], u: number): void => s.corner(...p(x, y, z), ...unit(add(mul(f.y, -1), f.z, (u - 0.5) * 1.4)), barked(u * 3 + seed, (x + 1) * l + 3, 0.2), ALP.spruce)
    for (const [x, q, u] of [[-1, a, i / n], [1, a, i / n], [1, b, (i + 1) / n], [-1, a, i / n], [1, b, (i + 1) / n], [-1, b, (i + 1) / n]] as const) put(x, q, u)
    for (const e of [-1, 1]) for (const [z, y] of [C, a, b] as readonly (readonly number[])[]) s.corner(...p(e, y!, z!), ...mul(f.x, e), [0.5 + 0.4 * z!, 0.5 + 0.25 * (y! - 1), w * 0.3], ALP.sawn)
  }
}
function horse(site: Site): void {
  const o: V3 = [-238, Y - 0.5, -300.5]
  site.draw((s) => {
    for (const k of [-1, 1]) {
      const x = o[0] + k * 4.6
      for (const e of [-1, 1]) plank(s, along3([x + 0.45 * e, o[1], o[2] - e * 5], [x + 0.45 * e, o[1] + 11.4, o[2] + e * 3.4], [1, 0, 0]), [6.05, 0.5, 0.55], mix3(GREY, PALE, 0.2), ALP.beam)
      plank(s, along3([x, o[1] + 3.2, o[2] - 3.3], [x, o[1] + 3.2, o[2] + 3.3]), [3.6, 0.3, 0.4], GREY, ALP.beam)
    }
    plank(s, along3([o[0] - 6, o[1] + 6.6, o[2] + 0.2], [o[0] + 6, o[1] + 6.6, o[2] + 0.2]), [6, 0.36, 0.36], GREY, ALP.beam)
    piece(s, [o[0] - 9.5, o[1] + 9.6, o[2] - 0.2], [o[0] + 8, o[1] + 9.8, o[2] + 0.1], 1.75, 71, 0.3)
  }, { solid: true, floor: 'wood', seen: 420 })
}
export function* cutter(site: Site): Generator<void> {
  stack(site)
  yield
  ramp(site)
  dusthill(site)
  yield
  block(site)
  horse(site)
  // Over the top and down: through the sawdust, over the edge of the bank, between the roots, silent, into the log.
  const on = (x: number, z: number): number => { const y = site.land(x, z), h = heap(x, z); return Math.max(y, y - 0.14 + h - 0.55 * Math.min(1, h)) }
  site.rail({ id: 'wood.slide', kind: 'slide', reach: 3.2, speed: 1, wide: 1.7, floor: 'dirt', points: DOWN.map(([x, z]) => { const [ahead] = inLog(x, z); return [x, ahead > -4 ? LOGBED[0] + LOG.up - LOG.in + 0.04 - 0.09 * ahead : on(x, z) + 0.03, z] }) })
  // Needles hold him back a little: as fast as one can bear.
  site.actor({ id: 'wood.needles', at: [-242, Y, -262], wakes: 90, seen: 1, begin: () => ({}), step(_me, s) {
    if (s.rail?.id !== 'wood.slide') return
    if (s.rail.v > FAST) s.rail.v += (FAST - s.rail.v) * 0.06
    // As far as the sawdust goes it sprays as sand does, and sticks to him (draw/alp/stuck.ts).
    if (s.rail.along < 27 && s.ride.kind === 'wheel') s.ride.floor = 'sand'
  }, draw() { /* Nobody. */ } })
  site.way({ id: 'wood.over', pull: 5.4, points: [[-226, TOP + 0.05, -288], [-230.4, TOP - 0.9, -288], [-233.5, on(-233.5, -287.9), -287.9]] })
  yield
}
