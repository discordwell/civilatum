import { kraft, manila, straw } from '../../world/things/packing'
import { add, along, atIn, box, cross, dice, dot, hex, mix3, mul, stamp,
  sub, tube, unit, WORLD, type RGB, type Sink, type V3 }
  from '../../deadwatch/ending/mesh'
import { STUFF } from '../types'
import { at, block, blue, Distant, ink, lathe, metal, partOf, sides, tau, teal, tri, wheat, white }
  from './kit'

// The yellow folder can barely close.
export function folder(s: Sink, f = WORLD) {
  box(s, at(f, [0, 0.82, -0.134]), [1.18, 0.82, 0.047], manila, STUFF.folder)
  block(s, at(f, [-0.659, 1.67, -0.139]), [0.521, 0.184, 0.046], manila, 0.046, STUFF.folder)
  for (const k of sides)
    box(s, at(f, [0, 0.906, 0.03 + k * 0.068], 0, 0.163, k * 0.077), [1.07, 0.771, 0.04], white, STUFF.paper)
  block(s, at(f, [0, 0.738, 0.251], 0, 0.353), [1.18, 0.768, 0.049], straw, 0.08, STUFF.folder)
  box(s, at(f, [0.616, 0.994, 0.406], 0, 0.353), [0.338, 0.132, 0.016], white, STUFF.paper)
}

// A blank stare and a frozen cursor, cast in plastic.
export function screen(s: Sink, f = WORLD) {
  const grey = hex(0xb2a39c)
  box(s, at(f, [0, 0.132, 0]), [0.91, 0.132, 0.621], grey, STUFF.gloss)
  box(s, at(f, [0, 1.11, -0.526]), [0.86, 0.736, 0.721], grey, STUFF.gloss)
  block(s, at(f, [0, 1.23, 0.4]), [1.22, 1.012, 0.53], white, 0.169, STUFF.gloss)
  box(s, at(f, [0, 1.32, 0.933]), [1.052, 0.749, 0.038], ink, STUFF.gloss)
  block(s, at(f, [0, 1.32, 0.964]), [0.974, 0.68, 0.083], hex(0x214174), 0.079, STUFF.glass)
  box(s, at(f, [0.84, 0.435, 0.944]), [0.107, 0.043, 0.024], teal, STUFF.flat)
  box(s, at(f, [-0.597, 1.709, 1.052]), [0.18, 0.046, 0.012], white, 5)
}

// The solid lid and label stay in place even though a corner of the lid has lifted.
export function cartonSolid(s: Sink, f = WORLD) {
  block(s, at(f, [0, 0.91, 0]), [1.21, 0.91, 0.922], wheat, 0.045)
  box(s, at(f, [0, 1.667, 0]), [1.22, 0.163, 0.938], wheat)
  box(s, at(f, [0, 1.58, 0]), [0.211, 0.26, 0.948], white)
  box(s, at(f, [-0.548, 0.811, 0.93], 0, 0, 0.12), [0.396, 0.263, 0.017], white)
  for (const k of sides) {
    const p = (x: number, y: number) => atIn(f, [0.644 + k * 0.173 + x, y, 0.942])
    s.quad(p(-0.054, 0.314), p(0.054, 0.314), p(0.054, 0.7), p(-0.054, 0.7), f.z, ink, 0)
    tri(s, p(-0.142, 0.68), p(0.142, 0.68), p(0, 0.926), f.z, ink)
  }
}

const cartons: Sink[] = []
export function carton(s: Sink, f = WORLD) {
  const far = s instanceof Distant
  const i = +far
  if (!cartons[i]) cartons[i] = partOf(packBox, far)
  stamp(s, cartons[i], f)
}

function packBox(s: Sink) {
  const f = WORLD, tape = hex(0x9e6942)
  block(s, at(f, [0, 0.885, 0]), [1.21, 0.885, 0.922], kraft, 0.045, STUFF.card)
  // Two flaps. One has sprung up a little under the tape. They end where the solid one does: one rolls on that, and whoever goes through leaves his shape on it (heap.test.ts).
  for (const k of sides) {
    const left = k < 0
    const lid = at(f, [0.61 * k, left ? 1.789 : 1.8, 0], 0, 0, left ? -0.03 : 0)
    box(s, lid, [0.604, 0.028, 0.931], left ? mul(kraft, 1.06) : kraft, STUFF.card)
    const z = k * 0.931, n = mul(f.z, k)
    s.quad([-0.16, 1.16, z], [0.16, 1.16, z], [0.16, 1.8, z], [-0.16, 1.8, z], n, tape, STUFF.tape)
    const p = (x: number, y: number, lift = 0) => [x * k, y, z + k * lift] as V3
    s.quad(p(-0.98, 0.55), p(-0.19, 0.58), p(-0.19, 1.05), p(-0.98, 1.02), n, white, STUFF.paper)
    for (let j = 0; j < 10; j++) {
      const x = -0.91 + j * 0.047, w = j % 3 === 0 ? 0.031 : 0.016
      s.quad(p(x, 0.66, 0.008), p(x + w, 0.66, 0.008), p(x + w, 0.91, 0.008), p(x, 0.91, 0.008), n, ink, STUFF.paper)
    }
    for (const side of sides) {
      const x = 0.625 + side * 0.17
      s.quad(p(x - 0.05, 0.31), p(x + 0.05, 0.31), p(x + 0.05, 0.7), p(x - 0.05, 0.7), n, ink, STUFF.paper)
      tri(s, p(x - 0.14, 0.68), p(x + 0.14, 0.68), p(x, 0.926), n, ink, STUFF.paper)
    }
  }
  s.quad([-0.16, 1.843, -0.94], [-0.16, 1.843, 0.94], [0.16, 1.841, 0.94], [0.16, 1.841, -0.94], f.y, tape, STUFF.tape)
}

const stocks = [0xd1cfc5, 0xb3cbe0, 0xd0ae89, 0xc7c6c0, 0x55b476].map(hex)
/** `soft`: as it is right before the eye. Each little face is a cushion and no pane, and where two of them meet the paper is worn to a thin bright line. */
export function paperBall(s: Sink, f = WORLD, seed = 0, high = 7, paper = 0, tip = 1, soft = 0) {
  const stock: RGB = stocks[paper]
  const around = Math.round(1.4 * high)
  const point = (i: number, j: number): V3 => {
    if (!j || j === high) return atIn(f, [0, j ? 0.005 : 1.705, 0])
    const a = (i % around + 0.5 * (j % 2)) * tau / around, b = Math.PI * j / high
    const push = dice((i % around) * high + j + seed * 113)
    const r = 0.68 + 0.36 * push
    return atIn(f, [Math.cos(a) * Math.sin(b) * r, Math.max(0, 0.855 + Math.cos(b) * r), Math.sin(a) * Math.sin(b) * r])
  }
  const middle = atIn(f, [0, 0.855, 0])
  const worn = mix3(stock, [1, 0.99, 0.95], 0.72), size = Math.hypot(...f.y) || 1
  const fold = (a: V3, b: V3, c: V3, tint: RGB) => {
    const m = unit(cross(sub(b, a), sub(c, a))), n = dot(m, sub(a, middle)) > 0 ? m : mul(m, -1)
    if (s instanceof Distant) return tri(s, a, b, c, n, tint, STUFF.crumple)
    const mid: V3 = mul(add(add(a, b), c), 1 / 3), out = (p: V3, k: number): V3 => unit(add(mul(n, 1 - k), unit(sub(p, middle)), k))
    if (!soft) {
      s.room(3)
      for (const p of [a, b, c]) s.corner(p[0], p[1], p[2], ...out(p, 0.62), tint, STUFF.crumple)
      return
    }
    // A fold that stands out is worn, the more the sharper it is; one that goes in is dark.
    const far = [a, b, c].map((p) => Math.hypot(...sub(p, middle)) / size), crease = (i: number, j: number): RGB => { const d = (far[i]! + far[j]!) / 2 - far[3 - i - j]!; return d > 0 ? mix3(tint, worn, Math.min(1, d * 5.5)) : mul(tint, 1 + Math.max(-0.3, d * 1.6)) }
    // So far from its edges it is the face itself, a little raised.
    const inner = [a, b, c].map((p): V3 => { const d = sub(mid, p), l = Math.hypot(...d) || 1; return add(add(p, d, Math.min(0.4, ((0.03 + 0.03 * dice(seed + p[0] * 31 + p[2] * 17)) * size) / l)), n, 0.012 * size) })
    s.room(21)
    for (const p of inner) s.corner(p[0], p[1], p[2], ...out(p, 0.42), tint, STUFF.crumple)
    for (const [i, p] of [a, b, c].entries()) {
      const j = (i + 1) % 3, q = [a, b, c][j]!, own = crease(i, j), [u, v] = [inner[i]!, inner[j]!]
      for (const [at_, line] of [[p, true], [q, true], [v, false], [p, true], [v, false], [u, false]] as const) s.corner(at_[0], at_[1], at_[2], ...out(at_, line ? 0.8 : 0.42), line ? own : tint, STUFF.crumple)
    }
  }
  // Join the two closest neighbours on the next ring. The diagonal changes with the stagger.
  const back = mix3(stock, white, paper === 4 ? 0.39 : 0.54)
  for (let j = 0; j < high; j++) for (let i = 0; i < around; i++) {
    // (The back of the sheet is white, and shows in a few faces: from afar.)
    const turn = s instanceof Distant && paper === 4
      ? i % 4 === 1 && j === Math.round(high * (i % 3 === 1 ? 0.31 : 0.43))
      : s instanceof Distant && dice(i * 31 + j + seed) < 0.047
    if (j) fold(point(i, j), point(i + 1, j), point(i + j % 2, j + 1), turn ? back : stock)
    if (j < high - 1) fold(point(i + 1 - j % 2, j), point(i, j + 1), point(i + 1, j + 1), stock)
  }
  if (!tip) return
  // One lined corner didn't get balled up. Leave the margin and a dog-ear on it.
  const flap = at(f, [0.295, 1.45, 0.275], -0.14, 0.28, -0.457)
  const p = (x: number, y: number, z = 0) => atIn(flap, [x, y, z])
  s.quad(p(-0.41, -0.84), p(0.412, -0.84), p(0.412, 0.46), p(-0.41, 0.46), flap.z, stock, STUFF.paper)
  for (const y of [0.092, 0.224, 0.356])
    s.quad(p(-0.33, y, 0.01), p(0.326, y, 0.01), p(0.326, y + 0.024, 0.01),
      p(-0.33, y + 0.024, 0.01), flap.z, hex(0x6888ac), STUFF.paper)
  tri(s, p(0.16, 0.461, 0.012), p(0.415, 0.461, 0.012), p(0.41, 0.26, 0.096), flap.z, wheat, STUFF.paper)
}

// One foundation, not a repeating piece of the flank. Rim at y = 6.4, outside diameter 45.
// The wires cross with an open diamond between them, including on the far side.
export function wastebasket(s: Sink, f = WORLD) {
  const steel = hex(0x536380)
  lathe(s, f, [[0, 19.52], [0.36, 19.79, metal], [0.694, 19.79, steel]], blue, 48, STUFF.metal)
  lathe(s, f, [[5.52, 21.8], [5.93, 22.5, metal], [6.4, 22.5], [6.4, 21.53], [5.52, 21.53]],
    steel, 48, STUFF.metal, 'loop')
  for (let j = 0; j < 40; j++) for (const side of sides) {
    const points = [0, 0.5, 1].map(u => {
      const a = tau * (j + u * side * 1.7) / 40, r = 19.471 + u * 2.31
      return atIn(f, [r * Math.cos(a), 0.57 + 5.17 * u, r * Math.sin(a)])
    })
    tube(s, along(points, () => 0.137, f.y), { c: side > 0 ? metal : steel, segs: 6, caps: false, stuff: STUFF.metal })
    if (side < 0) continue
    // Three crossings per strand. Follow the two straight spans of the wire, not the circle outside them.
    for (let i = 1; i <= 3; i++) {
      const u = i / 3.4, h = +(u >= 0.5), a = tau * (j + 0.5 * i) / 40
      const o = mix3(points[h], points[h + 1], 2 * u - h)
      const normal: V3 = add(mul(f.x, Math.cos(a)), f.z, Math.sin(a))
      const across: V3 = add(mul(f.x, -Math.sin(a)), f.z, Math.cos(a))
      const p = (x: number, y: number, z: number) => add(add(add(o, across, x), f.y, y), normal, z + 0.44 * y)
      const rust = (j + 3 * i) % 5 === 1
      const rim = (t: number) => p(0.237 * Math.cos(t * tau / 8), 0.182 * Math.sin(t * tau / 8), 0.126)
      for (let t = 0; t < 8; t++) tri(s, rim(t), rim(t + 1), p(0, 0, 0.168),
        unit(add(add(normal, f.y, -0.43 + 0.21 * Math.sin(t * tau / 8)), across, 0.18 * Math.cos(t * tau / 8))),
        t === (i + j) % 8 ? metal : rust ? hex(0x905542) : hex(0x67768a), STUFF.metal)
      if (rust) tri(s, p(-0.136, -0.074, 0.154), p(-0.04, -0.13, 0.16), p(-0.636, -0.61, 0.136),
        normal, hex(0xa5512e), STUFF.metal)
    }
  }
}
