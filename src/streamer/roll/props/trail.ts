import { add, along, atIn, box, cross, hex, mul, sub, tube, unit, WORLD, type Sink, type V3,
  type Frame } from '../../deadwatch/ending/mesh'
import { STUFF } from '../types'
import { at, block, Distant, gold, honey, ink, lathe, line, oak, pink, puff, red, sides, tau, teal, tri,
  wheat, white } from './kit'

export function plank(s: Sink, f = WORLD) {
  block(s, at(f, [0, 0.12, 0]), [1.5, 0.12, 0.45], honey, 0.04, STUFF.wood)
  for (const sign of sides) {
    lathe(s, at(f, [1.24 * sign, 0.24, 0]), [[0, 0.074], [0.03, 0.074]], ink, 6, STUFF.metal, 'top')
    for (const i of [0, 1]) {
      const p = (x: number, z: number) => atIn(f, [sign * x, 0.242, sign * (0.22 + z - i * 0.32)])
      tri(s, p(-0.56 + i * 0.72, 0.09), p(1.46, -0.04), p(1.46, 0.035), f.y, i ? oak : wheat, STUFF.wood)
    }
  }
}

const stave = hex(0x9e9677), walnut = hex(0x645341), ash = hex(0xb9b18e)

export function barrel(s: Sink, f = WORLD) {
  const far = s instanceof Distant
  lathe(s, f, [[0, 0.71], [0.17, 0.78, ink, STUFF.metal], [0.36, 0.85], [0.96, 0.93],
    [1.56, 0.85, ink, STUFF.metal], [1.75, 0.78], [1.92, 0.71, walnut]], stave, far ? 10 : 28, STUFF.wood)
  if (!far) {
    // Parallel chords on the same circle as the rim. Leave the dark recessed wood in each joint.
    const chord = (j: number, side: number, gap: number) => {
      const a = j * tau / 28
      return atIn(f, [side * 0.705 * Math.sin(a), 1.93, 0.705 * Math.cos(a) + gap])
    }
    for (let j = 0; j < 14; j++) {
      const gap = (k: number) => k > 1 && k < 13 && !(k % 2) ? 0.007 : 0
      const a = chord(j, -1, -gap(j)), b = chord(j, 1, -gap(j))
      const c = chord(j + 1, 1, gap(j + 1)), d = chord(j + 1, -1, gap(j + 1))
      const tint = mul(stave, 1.06 + 0.07 * Math.sin((j >> 1) * 4))
      // Keep the grain in the plane of the lid even at the short ends of a board.
      if (j) tri(s, a, b, c, f.y, tint, STUFF.wood)
      if (j < 13) tri(s, c, d, a, f.y, tint, STUFF.wood)
    }
  }
  lathe(s, at(f, [0.33, 1.92, 0]), [[0, 0.125], [0.08, 0.13]], ash, far ? 5 : 28, STUFF.wood, 'top')
}

export function wagonWheel(s: Sink, f = WORLD) {
  const hub = at(f, [0, 1.2, 0])
  const ax = at(hub, [0, 0, 0], 0, tau / 4)
  lathe(s, ax, [[-0.12, 1.2], [0.12, 1.2, stave], [0.12, 0.98], [-0.12, 0.98, stave]], walnut,
    s instanceof Distant ? 12 : 28, STUFF.wood, 'loop')
  for (let i = 0; i < 3; i++)
    box(s, at(hub, [0, 0, 0], 0, 0, Math.PI * i / 3), [1.05, 0.075, 0.07], ash, STUFF.wood)
  lathe(s, ax, [[-0.18, 0.26], [0.18, 0.26, ash]], walnut, s instanceof Distant ? 5 : 28, STUFF.metal)
}

// Four stretched bays, with the target painted on the fabric. Apex 5.05 - 1.35 * sag.
// `hitched`: 1 without its wheels, the canvas shorter, with room for a driver ahead of it; -1 only without its wheels.
export function coveredWagon(s: Sink, f = WORLD, sag = 0, rolling = 0, hitched = 0) {
  block(s, at(f, [0, 1.9, 0]), [4.27, 0.76, 1.83], oak, 0.13, STUFF.wood)
  for (const x of [-2.88, 2.88]) line(s, f, [x, 1.2, -2.1], [x, 1.2, 2.1], 0.19, oak, 6, STUFF.metal)
  for (const side of sides) {
    if (!hitched) for (const x of [-2.88, 2.88]) wagonWheel(s, at(f, [x, 0, side * 2.12]))
    for (const i of [0, 1, 2])
      box(s, at(f, [0, 1.62 + i * 0.46, side * 1.84]), [4.35, 0.208, 0.061], i === 1 ? honey : wheat, STUFF.wood)
    for (const x of [-4.14, -2.05, 0, 2.05, 4.14]) {
      box(s, at(f, [x, 2.05, side * 1.91]), [0.126, 0.824, 0.115], oak, STUFF.wood)
      for (const y of [1.58, 2.58]) box(s, at(f, [x, y, side * 2.03]), [0.063, 0.064, 0.02], gold, STUFF.metal)
    }
  }
  if (hitched > 0) f = { ...at(f, [-1.21, 0, 0]), x: mul(f.x, 0.71) }
  // The covered ends have a dark opening with the blind rolled up.
  const cloth = hex(0xe4d9b7)
  const point = (u: number, a: number) => {
    const dip = Math.exp(-u * u * 6) * sag
    const hoop = 1 - 0.05 * Math.abs(Math.sin(u * tau))
    if (rolling) {
      // A flat canvas stretched over broad hoops, round only at the shoulders.
      const arc = Math.abs(a) * 14 / Math.PI
      const y = arc <= 5.01 ? 5.05 - 0.5 * (1 - hoop) : arc < 6.5 ? 4.58 : 2.66
      const z = Math.sign(a) * (arc <= 5.01 ? arc * 0.382 : arc < 6.5 ? 2.097 : 2.04)
      return atIn(f, [4.39 * u, y - dip * 1.18, z])
    }
    const y = Math.cos(a)
    return atIn(f, [4.39 * u, 2.66 + 2.39 * y * hoop - 1.35 * dip * y * y,
      Math.sin(a) * (2.01 + 0.18 * dip) * hoop])
  }
  for (const sign of sides) {
    const center = atIn(f, [4.39 * sign, 2.66, 0])
    const edge = (j: number, r: number) => {
      const a = (j / 14 - 0.5) * Math.PI
      if (rolling) {
        const k = Math.abs(j - 7)
        return atIn(f, [4.39 * sign, 2.66 + r * (k <= 5 ? 2.39 : k === 6 ? 1.92 : 0),
          Math.sign(a) * r * (k <= 5 ? k * 0.382 : k === 6 ? 2.097 : 2.04)])
      }
      return atIn(f, [4.4 * sign, 2.66 + 2.38 * r * Math.cos(a), 2.01 * r * Math.sin(a)])
    }
    for (let j = 0; j < 14; j++) {
      s.quad(edge(j, 1), edge(j + 1, 1), edge(j + 1, 0.66), edge(j, 0.66), mul(f.x, sign), cloth, STUFF.cloth)
      tri(s, edge(j, 0.66), edge(j + 1, 0.66), center, mul(f.x, sign), ink, STUFF.cloth)
    }
    line(s, f, [4.4 * sign, 4, -1.12], [4.4 * sign, 4, 1.12], 0.17, wheat, 9, STUFF.cloth)
  }
  const xs = [-1, -0.96, -0.75, -0.54, -0.5, -0.25, -0.1, 0, 0.1, 0.25, 0.5, 0.54, 0.75, 0.96, 1]
  for (let i = 1; i < xs.length; i++) for (let j = 0; j < 14; j++) {
    const u = xs[i - 1], v = xs[i]
    const a = (j / 14 - 0.5) * Math.PI, b = a + Math.PI / 14
    const p = point(u, a), q = point(v, a), r = point(v, b), h = point(u, b)
    const n = unit(cross(sub(h, p), sub(q, p)))
    const hem = j === 0 || j === 13
    const c = v - u < 0.05 ? stave : hem ? rolling ? hex(0xffdb97) : teal : mul(cloth, 0.96 + 0.038 * (i % 3))
    s.quad(p, q, r, h, n, c, STUFF.cloth)
    if (!rolling && hem && !(s instanceof Distant)) {
      // Work on this panel's chords so that the seam stays sewn down when someone lands on the roof.
      const stitch = (x: number, y: number) => {
        const l = j ? 1 - y : y
        const left = add(p, mul(sub(h, p), l)), right = add(q, mul(sub(r, q), l))
        return add(add(left, mul(sub(right, left), x)), mul(n, 0.009))
      }
      const count = Math.ceil((v - u) * 18)
      for (let k = 0; k < count; k++) {
        const a = (k + 0.08) / count, b = (k + 0.71) / count
        s.quad(stitch(a, 0.73), stitch(b, 0.73), stitch(b, 0.78), stitch(a, 0.78), n, cloth, STUFF.cloth)
      }
    }
  }
  const target = (i: number, r: number): V3 => {
    if (rolling) {
      const u = Math.cos(i * tau / 24) * r / 4.39
      return atIn(f, [u * 4.39, 5.07 - 1.18 * Math.exp(-u * u * 6) * sag, Math.sin(i * tau / 24) * r])
    }
    const p = point(Math.cos(i * tau / 24) * r / 4.39, Math.sin(i * tau / 24) * r / 2.1)
    return [p[0] + f.y[0] * 0.055, p[1] + f.y[1] * 0.055, p[2] + f.y[2] * 0.055]
  }
  for (let i = 0; i < 24; i++) {
    tri(s, target(i, 0.4), target(i + 1, 0.4), target(0, 0), f.y, red, STUFF.cloth)
    s.quad(target(i, 0.73), target(i, 1.04), target(i + 1, 1.04), target(i + 1, 0.73), f.y, red, STUFF.cloth)
  }
}

const hide = hex(0xa64827), cream = hex(0xffda99), nose = hex(0xff9982), coffee = hex(0x552035)

export function oxHead(s: Sink, head: Frame, chew: number) {
  puff(s, head, [0.85, 0.92, 0.94], hide, 14)
  puff(s, at(head, [0.64, 0.28, 0]), [0.24, 0.56, 0.29], cream)
  for (const side of sides) {
    const ear = at(head, [-0.13, 0.24, side * 0.98], side * 0.23, side * 0.36)
    puff(s, ear, [0.23, 0.235, 0.52], coffee)
    puff(s, at(ear, [0.125, 0, 0]), [0.124, 0.136, 0.38], pink, 6)
    const horn = [[0, 0.52, 0.48], [0, 0.59, 1.03], [0.17, 0.72, 1.44], [0.43, 1.01, 1.66],
      [0.62, 1.48, 1.75]].map(([x, y, z]) => atIn(head, [x, y, z * side]))
    tube(s, along(horn, u => 0.28 - u ** 1.6 * 0.266, head.x), { c: white, segs: 9 })
    const eye = at(head, [0.64, 0.16, side * 0.52], -0.73 * side)
    puff(s, eye, [0.135, 0.236, 0.19], white, 8)
    puff(s, at(eye, [0.109, -0.016, side * 0.024]), [0.069, 0.132, 0.101], ink, 8)
    puff(s, at(eye, [0.159, 0.04, 0.046]), [0.024, 0.04, 0.03], white, 5, 3)
    puff(s, at(eye, [0.013, 0.205, 0], 0, -side * 0.22), [0.153, 0.068, 0.24], coffee, 6)
  }
  const jaw = at(head, [0.85, -0.68 - chew * 0.13, chew * 0.14])
  puff(s, jaw, [0.5, 0.235, 0.67], cream, 10)
  puff(s, at(jaw, [0.024, 0.103, 0]), [0.51, 0.146, 0.66], coffee)
  puff(s, at(head, [0.91, -0.32, 0]), [0.57, 0.44, 0.84], nose, 14)
  for (const side of sides)
    puff(s, at(head, [1.416, -0.27, side * 0.32], -side * 0.32, side * 0.32), [0.048, 0.142, 0.089], coffee)
  lathe(s, at(head, [1.464, -0.558, 0], 0, 0, -Math.PI / 2),
    [[-0.045, 0.224], [0.045, 0.224], [0.045, 0.139], [-0.045, 0.139]], gold, 12, 1, 'loop')
  // He never drops his daisy.
  const stem = at(jaw, [0.24, 0.14, 0.4], -0.72, 0, 0.26 - 0.49 * chew)
  line(s, stem, [0, 0, 0], [0.94, 0, 0], 0.033, teal)
  const flower = at(stem, [0.94, 0, 0], 1.22)
  for (let i = 0; i < 3; i++)
    puff(s, at(flower, [0, 0, 0], 0, 0, i * tau / 6), [0.26, 0.09, 0.042], white, 6)
  puff(s, at(flower, [0, 0, 0.05]), [0.092, 0.092, 0.071], gold, 6)
}

export function ox(s: Sink, f = WORLD, chew = 0, toss = 0) {
  puff(s, at(f, [-0.39, 1.51, 0]), [1.81, 1.18, 1.08], hide, 14)
  puff(s, at(f, [-0.58, 1.06, 0]), [1.38, 0.83, 0.97], cream, 10)
  for (const side of sides) for (const x of [-1.51, 0.68]) {
    const leg = at(f, [x, 0, side * 0.6])
    lathe(s, leg, [[0, 0.295, coffee], [0.29, 0.25, cream], [0.49, 0.24], [1.36, 0.38]], hide, 8)
  }
  tube(s, along([[-1.96, 1.85, 0], [-2.35, 1.54, 0.13], [-2.4, 0.86, 0.18],
    [-2.65, 0.74, 0.27]].map(([x, y, z]) => atIn(f, [x, y, z])), () => 0.072, f.z), { c: hide, segs: 6 })
  puff(s, at(f, [-2.68, 0.69, 0.27], 0, 0, -0.7), [0.13, 0.23, 0.13], coffee)
  const neck = at(f, [0.78, 1.89, 0], -0.44, 0, -0.27 + 0.97 * toss)
  lathe(s, at(neck, [0, 0, 0], 0, 0, -Math.PI / 2), [[-0.14, 0.98], [0.22, 0.96]], teal, 14)
  lathe(s, at(neck, [0.08, -1.36, 0.4]), [[0, 0.28], [0.085, 0.28], [0.38, 0.16]], gold, 8, 1)
  puff(s, at(neck, [0.08, -1.37, 0.4]), [0.092, 0.12, 0.092], coffee, 6)
  oxHead(s, at(neck, [0.86, 0.23, 0], -0.34), chew)
}
