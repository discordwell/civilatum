// What the wheel rolls on, made to look like what it was: baseplates with studs, a trail, a road, boards, ramps, and
// the river. It follows the course's strips exactly: what looks solid is solid, and nothing else is.
import { Sink, add, atIn, cross, dice, hex, lerp, mix3, mul, rod, shade, sub, turned,
  unit } from '../deadwatch/ending/mesh'
import type { RGB, V3 } from '../deadwatch/ending/mesh'
import { STRIPS } from './course'
import { CUT, GOAL, RIVER, STUNT, onWay } from './way'
import type { Strip } from './course'
import { heapAt } from './heap'
import { boxCar, chunk, crate, lathe, stud } from './shapes'
import { MADE } from './stage'

/** A place on a strip: `u` points along it, `d` across, `h` above. */
function on(st: Strip, u: number, d: number, h = 0): V3 {
  const f = Math.max(0, Math.min(st.n - 1.0001, u))
  const i = Math.floor(f)
  const k = f - i
  const m = (a: number[]): number => lerp(a[i]!, a[i + 1]!, k)
  return [m(st.x) - m(st.tz) * d, m(st.y) + h, m(st.z) + m(st.tx) * d]
}
const wide = (st: Strip, u: number): number => {
  const i = Math.min(st.n - 2, Math.floor(u))
  return lerp(st.w[i]!, st.w[i + 1]!, u - i)
}
const flatN = (a: V3, b: V3, c: V3): V3 => {
  const n = unit(cross(sub(b, a), sub(c, a)))
  return n[1] < 0 ? [-n[0], -n[1], -n[2]] : n
}

/**
 * One piece across a strip from `u0` to `u1`, `d0` to `d1` (parts of its half width, or lengths when `exact`), as a
 * slab.
 */
function slab(s: Sink, st: Strip, u0: number, u1: number, d0: number, d1: number, thick: number, c: RGB, made: number,
  up = 0): void {
  const P = (u: number, d: number, h: number): V3 => on(st, u, d, up + h)
  const [a, b, e, g] = [P(u0, d0, 0), P(u0, d1, 0), P(u1, d1, 0), P(u1, d0, 0)]
  const n = flatN(a, b, g)
  s.quad(a, b, e, g, n, c, made)
  const [a2, b2, e2, g2] = [P(u0, d0, -thick), P(u0, d1, -thick), P(u1, d1, -thick), P(u1, d0, -thick)]
  const side = shade(c, 0.86)
  const mid = P((u0 + u1) / 2, (d0 + d1) / 2, 0)
  for (const [p, q, q2, p2] of [[a, b, b2, a2], [b, e, e2, b2], [e, g, g2, e2], [g, a, a2, g2]] as const) {
    let m = unit(cross(sub(q, p), [0, 1, 0]))
    const out = sub(p, mid)
    if (m[0] * out[0] + m[2] * out[2] < 0) m = [-m[0], 0, -m[2]]
    s.quad(p, q, q2, p2, m, side, made)
  }
}

function plates(s: Sink, st: Strip): void {
  const greys = [0xc3c9d0, 0xaeb6c0, 0xd2d6da, 0xb8c0ca].map(hex)
  const pops = [0x57b96a, 0xe45b4c, 0x4aa3e0, 0xf3c23a].map(hex)
  let k = 0
  for (let u = 0; u < st.n - 1; u += 6) {
    const u1 = Math.min(st.n - 1, u + 6)
    for (const [d0, d1] of [[-0.5, 0], [0, 0.5]] as const) {
      k++
      const c = k === 3 || k === 10 ? pops[k % 4]! : greys[k % 4]!
      const w = wide(st, u)
      slab(s, st, u + 0.06, u1 - 0.02, d0 * w + 0.03, d1 * w - 0.03, 0.4, c, MADE.gloss)
      for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) {
        const p = on(st, u + ((i + 0.5) / 4) * (u1 - u), lerp(d0 * w, d1 * w, (j + 0.5) / 5))
        stud(s, turned(p, 0), c, 0.2, 0.05)
      }
    }
    slab(s, st, u, u1, -wide(st, u) / 2 - 0.1, wide(st, u) / 2 + 0.1, 0.5, hex(0x7e8794), MADE.matte, -0.35)
  }
  edgeBricks(s, st, -1, (i) => st.left[i]!, pops)
  edgeBricks(s, st, 1, (i) => st.right[i]!, pops)
}

/** A low wall of bricks where a strip has one. */
function edgeBricks(s: Sink, st: Strip, side: number, there: (i: number) => boolean, tints: readonly RGB[]): void {
  for (let i = 1; i < st.n - 1; i += 3) {
    if (!there(i)) continue
    const w = st.w[i]! / 2 + 0.2
    const p = on(st, i, side * w)
    const c = tints[Math.floor(dice(i * 1.3 + side + st.id) * tints.length)]!
    const f = turned([p[0], p[1] + 0.22, p[2]], Math.atan2(-st.tz[i]!, st.tx[i]!))
    const h = 0.28
    chunk(s, f, [0.73, h, 0.2], c, MADE.gloss, [], 0.05)
    for (const x of [-0.5, -0.17, 0.17, 0.5]) stud(s, { ...f, o: atIn(f, [x, h, 0]) }, c, 0.1, 0.06)
  }
}

/** A surface all of a piece, across in a few rows, so that paint can follow its edges. */
function carpet(s: Sink, st: Strip, thick: number, tint: (across: number, u: number) => RGB, made: number,
  ragged = 0): void {
  const rows = [-0.5, -0.42, -0.2, 0, 0.2, 0.42, 0.5]
  for (let u = 0; u < st.n - 1; u++)
    for (let j = 0; j < rows.length - 1; j++) {
      const edge = (q: number, k: number): number => rows[k]! * (wide(st, q) + 0.14) +
        (k === 0 || k === rows.length - 1 ? (dice(q * 3 + k + st.id * 90) - 0.5) * ragged : 0)
      const [a, b, e, g] = [on(st, u, edge(u, j)), on(st, u, edge(u, j + 1)), on(st, u + 1, edge(u + 1, j + 1)),
        on(st, u + 1, edge(u + 1, j))]
      s.quad(a, b, e, g, flatN(a, b, g), tint((rows[j]! + rows[j + 1]!) / 2, u), made)
      for (const [k, sign] of [[0, -1], [rows.length - 1, 1]] as const) {
        if (j !== 0) break
        const [p, q] = [on(st, u, edge(u, k)), on(st, u + 1, edge(u + 1, k))]
        const n = unit([-st.tz[u]! * sign, 0, st.tx[u]! * sign])
        s.quad(p, q, add(q, [0, -thick, 0]), add(p, [0, -thick, 0]), n, shade(tint(0, u), 0.72), MADE.dirt)
      }
    }
  for (const u of [0, st.n - 1]) {
    const w = wide(st, Math.min(u, st.n - 1.01)) / 2 + 0.07
    const [p, q] = [on(st, u, -w), on(st, u, w)]
    const k = u ? 1 : -1
    s.quad(p, q, add(q, [0, -thick, 0]), add(p, [0, -thick, 0]), [st.tx[u]! * k, 0, st.tz[u]! * k],
      shade(tint(0, u), 0.72), MADE.dirt)
  }
}

function boards(s: Sink, st: Strip, tints: readonly RGB[], over = 0.12): void {
  for (let u = 0; u < st.n - 1.01; u += 0.92) {
    const n = Math.round(u * 13 + st.id * 100)
    const c = shade(tints[Math.floor(dice(n) * tints.length)]!, 0.9 + 0.18 * dice(n + 1))
    const w = wide(st, u) / 2
    slab(s, st, u, Math.min(st.n - 1.001, u + 0.87), -w - over * dice(n + 2), w + over * dice(n + 3), 0.13, c,
      MADE.wood)
  }
  for (const d of [-0.36, 0.36]) for (let u = 0; u < st.n - 2; u += 6) slab(s, st, u, Math.min(st.n - 1.001, u + 6),
    d * wide(st, u) - 0.12, d * wide(st, u) + 0.12, 0.3, hex(0x8a5b34), MADE.wood, -0.13)
}

/** Red and white, with arrows: this one you jump off. */
function ramp(s: Sink, st: Strip): void {
  const [red, white] = [hex(0xe23b34), hex(0xfff4e2)]
  const w = wide(st, 0) / 2
  for (let u = 0; u < st.n - 1; u += 0.5) {
    const band = Math.floor(u / 1)
    const lip = u > st.n - 2.2
    slab(s, st, u, Math.min(st.n - 1.001, u + 0.5), -w, w, 0.1, lip ? red : hex(0xdcae74), MADE.wood)
    for (const side of [-1, 1]) slab(s, st, u, Math.min(st.n - 1.001, u + 0.5), side > 0 ? w - 0.18 : -w,
      side > 0 ? w : -w + 0.18, 0.05, band % 2 ? red : white, MADE.gloss, 0.012)
  }
  for (let u = 1.6; u < st.n - 3; u += 2.2)
    for (const side of [-1, 1]) {
      const [a, b, c, d] = [on(st, u, side * w * 0.55, 0.014), on(st, u + 0.6, side * w * 0.55, 0.014),
        on(st, u + 1.5, 0, 0.014), on(st, u + 0.9, 0, 0.014)]
      s.quad(a, b, c, d, flatN(a, b, d), red, MADE.gloss)
    }
  // Legs, down to what it stands on.
  for (let u = st.n - 1.4; u > 2; u -= 3)
    for (const side of [-1, 1]) {
      const p = on(st, u, side * (w - 0.1), -0.05)
      const base = Math.min(p[1] - 0.05, onWay(st.s[Math.round(u)]!).y)
      rod(s, p, [p[0], base, p[2]], 0.07, hex(0x8a5b34), MADE.wood, 6)
    }
}

function river(s: Sink): void {
  const mid = (RIVER.from + RIVER.to) / 2
  const blue = hex(0x35b5e6)
  const p = onWay(mid)
  const out = unit([p.x, 0, p.z])
  const along: V3 = [-out[2], 0, out[0]]
  const y = p.y - 1.05
  const bed = (r: number): number => {
    const x = out[0] * r
    const z = out[2] * r
    const at = Math.hypot(p.x, p.z)
    if (r < at - 4.4) return y + 0.25 + (at - 4.4 - r) * 2.1
    if (r < at + 5) return y
    return Math.max(0.03, Math.min(y, heapAt(x, z) + 0.55))
  }
  const at = Math.hypot(p.x, p.z)
  const rows: number[] = []
  for (let r = at - 8; r < at + 26; r += 0.7) rows.push(r)
  for (let i = 0; i < rows.length - 1; i++) {
    const [r0, r1] = [rows[i]!, rows[i + 1]!]
    const w = (r: number): number => (r < at - 4 ? 1.7 : r < at + 6 ? 2.75 : 2.6 + Math.max(0, r - at - 12) * 0.55)
    const P = (r: number, k: number): V3 => {
      const c = add([out[0] * r, bed(r), out[2] * r], along, k * w(r))
      return c
    }
    const steep = Math.abs(bed(r0) - bed(r1)) > 0.5
    for (let k = -3; k < 3; k++) {
      const [a, b, c, d] = [P(r0, k / 3), P(r0, (k + 1) / 3), P(r1, (k + 1) / 3), P(r1, k / 3)]
      const foam = steep && dice(i * 7 + k) > 0.45
      for (const [side, p0, p1] of [[-3, a, d], [2, b, c]] as const)
        if (side === k) s.quad(p0, p1, add(p1, [0, -1.6, 0]), add(p0, [0, -1.6, 0]), mul(along, Math.sign(side)),
          hex(0x9aa4b2), MADE.dirt)
      s.quad(a, b, c, d, steep ? unit(add(out, [0, 0.5, 0])) : [0, 1, 0], foam ? hex(0xd9f4ff) : blue,
        steep ? MADE.gloss : MADE.water)
    }
  }
}

/** The flag's ledge: a line of squares, and the green pad the car was always sent to. */
function finish(s: Sink, st: Strip): void {
  const i = Math.round((GOAL - st.s[0]!) / 0.5)
  const w = st.w[i]! / 2
  const n = 12
  for (let j = 0; j < n; j++) for (let k = 0; k < 2; k++) {
    const d0 = lerp(-w, w, j / n)
    slab(s, st, i - 1.4 + k, i - 0.4 + k, d0, lerp(-w, w, (j + 1) / n), 0.03,
      (j + k) % 2 ? hex(0x20242c) : hex(0xffffff), MADE.gloss, 0.02)
  }
  const p = onWay(GOAL + 2.8, -1.2)
  lathe(s, turned([p.x, p.y - 0.05, p.z], 0), [[0, 1.75], [0.08, 1.75], [0.1, 1.68]], hex(0x2fcf57), MADE.gloss, 40)
}

export function makeGround(): Sink {
  const s = new Sink()
  const wood = [0xe8bd80, 0xdca86a, 0xf0ca92, 0xd49a5c].map(hex)
  const track = (a: number, u: number): RGB => {
    const rut = Math.abs(Math.abs(a) - 0.31) < 0.12
    return Math.abs(a) > 0.43 ? mix3(hex(0x8fb04a), hex(0xc9a262), dice(u +
      a * 9) * 0.5) : rut ? hex(0xb98a50) : hex(0xd9b277)
  }
  for (const st of STRIPS) {
    if (st.kind === 'plate') plates(s, st)
    else if (st.kind === 'bar') {
      const c = hex(0xe8483f)
      const [a, b] = [on(st, 0, -st.w[0]! / 2), on(st, 0, st.w[0]! / 2)]
      const parts = 4
      for (let i = 0; i < parts; i++) {
        const m = mix3(a, b, (i + 0.5) / parts)
        const f = turned([m[0] + st.tx[0]! * 0.3, m[1] - 0.2, m[2] + st.tz[0]! * 0.3],
          Math.atan2(-st.tx[0]!, -st.tz[0]!))
        const long = st.w[0]! / parts / 2
        chunk(s, f, [long - 0.02, 0.2, 0.3], i % 2 ? c : hex(0xffd23c), MADE.gloss, [], 0.05)
        for (const x of [-0.6, -0.2, 0.2, 0.6]) stud(s, { ...f, o: atIn(f, [x * long * 1.2, 0.2, 0]) },
          i % 2 ? c : hex(0xffd23c), 0.14, 0.08)
      }
    } else if (st.kind === 'trail') carpet(s, st, 0.5, track, MADE.dirt, 0.5)
    else if (st.kind === 'road') {
      carpet(s, st, 0.35, (a) => (Math.abs(a) > 0.43 ? hex(0xf4f1e6) : hex(0x5a6374)), MADE.road)
      if (st.name === 'road') for (let u = 2; u < st.n - 4; u += 5) slab(s, st, u, u + 2.4, -0.09, 0.09, 0.02,
        hex(0xffd23c), MADE.road, 0.012)
    } else if (st.kind === 'wood') boards(s, st, wood)
    else if (st.kind === 'ledge') st.name === 'landing' ? boards(s, st, wood) : boards(s, st,
      [0xc98f55, 0xb87d46, 0xd8a267].map(hex), 0.3)
    else if (st.kind === 'ramp') ramp(s, st)
    if (st.name === 'landing') finish(s, st)
    if (st.kind !== 'plate' && st.kind !== 'bar') edgeBricks(s, st, 1, (i) => st.right[i]!, [hex(0xf3c23a)])
    if (st.name === 'trail' || st.name === 'road') edgeBricks(s, st, -1, (i) => st.left[i]! &&
      (st.s[i]! < 40 || (st.s[i]! > CUT.from && st.s[i]! < CUT.to)), [hex(0xf3c23a)])
    if (st.name === 'side road' || st.name === 'plank' || st.name === 'shelf') edgeBricks(s, st, -1, (i) => st.left[i]!,
      [hex(0xf3c23a)])
  }
  river(s)
  // What the kicker leans on.
  for (const d of [-1.1, 1.1]) {
    const k = onWay(STUNT.from - 0.4, d)
    crate(s, turned([k.x, k.y - 0.02, k.z], Math.atan2(k.tx, k.tz)), 0.4)
  }
  return s
}

/** The parked car the short-cut goes over: its middle, and the way it faces. */
export const PARKED = (() => {
  const st = STRIPS.find((x) => x.name === 'car')!
  const i = (st.n - 1) / 2
  const p = on(st, i, 0)
  const at = Math.floor(i)
  return { x: p[0], y: p[1] - 1.55, z: p[2], yaw: Math.atan2(-st.tx[at]!, -st.tz[at]!) }
})()
export const parked = (s: Sink, sag: number): void => boxCar(s, turned([PARKED.x, PARKED.y, PARKED.z], PARKED.yaw),
  hex(0xe9443a), sag)
