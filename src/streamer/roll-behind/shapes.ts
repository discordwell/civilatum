// The shapes the Heap is made of: blocks with round edges, studs, cones, tyres, and the few things built from them.
import { Sink, add, along, atIn, ball, cross, dirIn, rod, shade, tube, turned, unit,
  within } from '../deadwatch/ending/mesh'
import type { Frame, RGB, Ring, V3 } from '../deadwatch/ending/mesh'
import { MADE } from './stage'

type Side = 'x' | '-x' | 'y' | '-y' | 'z' | '-z'

/** A block with round edges; `r` is half of each side. Sides nobody sees are left out. */
export function chunk(s: Sink, f: Frame, r: V3, c: RGB, made: number = MADE.matte, skip: readonly Side[] = ['-y'],
  soft = 0.09): void {
  const b = Math.min(soft, r[0] * 0.5, r[1] * 0.5, r[2] * 0.5)
  const out = (axis: number, sign: number): boolean => !skip.includes(`${sign < 0 ? '-' : ''}${'xyz'[axis]}` as Side)
  const ax = [f.x, f.y, f.z] as const
  const put = (axis: number, g: readonly number[]): void => {
    const p = [0, 1, 2].map((i) => g[i]! * (i === axis ? r[i]! : r[i]! - b))
    const o = atIn(f, [p[0]!, p[1]!, p[2]!])
    const n = ax[axis]!
    const k = g[axis]!
    s.corner(o[0], o[1], o[2], n[0] * k, n[1] * k, n[2] * k, c, made)
  }
  s.room(140)
  for (let a = 0; a < 3; a++)
    for (const k of [-1, 1]) {
      if (!out(a, k)) continue
      const [p, q] = [(a + 1) % 3, (a + 2) % 3]
      const g = (u: number, v: number): number[] => {
        const e = [0, 0, 0]
        e[a] = k
        e[p] = u
        e[q] = v
        return e
      }
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]] as const) put(a, g(u, v))
      // The edge to the next axis, once for each pair.
      for (const m of [-1, 1]) {
        if (!out(p, m)) continue
        const e = (w: number): number[] => g(m, w)
        for (const [axis, w] of [[a, -1], [a, 1], [p, 1], [a, -1], [p, 1], [p, -1]] as const) put(axis, e(w))
        if (a === 0) for (const w of [-1, 1]) if (out(q, w)) for (const axis of [a, p, q]) put(axis, e(w))
      }
    }
}

const ringsUp = (f: Frame, rows: readonly (readonly [number, number])[]): Ring[] =>
  rows.map(([y, r]) => ({ o: atIn(f, [0, y, 0]), x: f.x, z: f.z, rx: r, rz: r }))
/** Something turned on a lathe: heights and how far out. */
export const lathe = (s: Sink, f: Frame, rows: readonly (readonly [number, number])[], c: RGB,
  made: number = MADE.matte, segs = 14): void =>
  tube(s, ringsUp(f, rows), { c, stuff: made, segs })

export const stud = (s: Sink, f: Frame, c: RGB, r = 0.17, h = 0.075): void => lathe(s, f,
  [[0, r], [h * 0.75, r], [h, r * 0.86]], c, MADE.gloss, 10)

export const ringOf = (s: Sink, f: Frame, r: number, thick: number, c: RGB, made: number = MADE.matte,
  segs = 18): void => {
  const points = Array.from({ length: segs + 1 }, (_, i): V3 => atIn(f,
    [Math.cos((i / segs) * 2 * Math.PI) * r, 0, Math.sin((i / segs) * 2 * Math.PI) * r]))
  tube(s, along(points, () => thick, f.y), { c, stuff: made, segs: 8, caps: false })
}

const ORANGE: RGB = [1, 0.42, 0.08]
const WHITE: RGB = [1, 0.97, 0.92]
const DARK: RGB = [0.16, 0.17, 0.2]

/** A traffic cone, standing in its frame. */
export function coneAt(s: Sink, f: Frame, k = 1): void {
  chunk(s, within(f, { o: [0, 0.03 * k, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }), [0.2 * k, 0.03 * k, 0.2 * k],
    ORANGE, MADE.gloss, [], 0.02)
  const rows = [[0.05, 0.155], [0.25, 0.1], [0.25, 0.105], [0.4, 0.068], [0.4, 0.062], [0.56, 0.026],
    [0.57, 0.012]] as const
  tube(s, ringsUp(f, rows.map(([y, r]) => [y * k, r * k] as const)).map((r,
    i) => ({ ...r, c: i === 2 ? WHITE : ORANGE })), { c: ORANGE, stuff: MADE.gloss, segs: 14 })
}

export const tyre = (s: Sink, f: Frame, r = 0.42): void => {
  ringOf(s, f, r, r * 0.36, DARK, MADE.matte, 20)
  ringOf(s, f, r * 0.58, r * 0.08, [0.62, 0.64, 0.68], MADE.metal, 16)
}

/** The box car: "a box, drive to the green thing". Square even in its wheels. */
export function boxCar(s: Sink, f: Frame, c: RGB, sag = 0): void {
  const part = (o: V3, r: V3, tint: RGB, made: number = MADE.gloss, soft = 0.09): void =>
    chunk(s, within(f, { o, x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }), r, tint, made, [], soft)
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      part([x * 0.84, 0.36, z * 1.12], [0.17, 0.35, 0.35], DARK, MADE.matte, 0.05)
      part([x * 1.0, 0.36, z * 1.12], [0.03, 0.17, 0.17], [0.85, 0.86, 0.9], MADE.metal, 0.02)
    }
  const y = -0.09 * sag
  part([0, 0.72 + y, 0], [0.92, 0.36, 1.75], c)
  part([0, 1.28 + y, 0], [0.86, 0.26, 1.72], c)
  part([0, 1.5 + y, 0], [0.95, 0.055, 1.8], shade(c, 1.12), MADE.gloss, 0.04)
  // Windows, lamps, bumpers.
  for (const x of [-1, 1]) for (const z of [-0.85, 0.05, 0.95]) part([x * 0.855, 1.25 + y, z], [0.02, 0.17, 0.36],
    [0.3, 0.52, 0.66], MADE.gloss, 0.015)
  for (const z of [-1, 1]) {
    part([0, 1.25 + y, z * 1.715], [0.68, 0.17, 0.02], [0.3, 0.52, 0.66], MADE.gloss, 0.015)
    part([0, 0.45 + y, z * 1.78], [0.86, 0.09, 0.08], [0.85, 0.86, 0.9], MADE.metal, 0.04)
    for (const x of [-1, 1]) part([x * 0.68, 0.78 + y, z * 1.76], [0.13, 0.1, 0.03],
      z < 0 ? [1, 0.95, 0.7] : [0.95, 0.12, 0.1], MADE.glow, 0.02)
  }
}

/** The covered wagon, long along z. `push` is how far something has pushed its canvas in. */
export function wagon(s: Sink, f: Frame, push = 0): void {
  const wood: RGB = [0.55, 0.34, 0.18]
  const cloth: RGB = [0.98, 0.93, 0.82]
  const at = (o: V3): Frame => within(f, { o, x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] })
  chunk(s, at([0, 0.62, 0]), [0.86, 0.26, 1.45], wood, MADE.wood, [], 0.05)
  for (const y of [0.52, 0.72]) chunk(s, at([0, y, 0]), [0.885, 0.05, 1.48], shade(wood, 1.22), MADE.wood, [], 0.02)
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const w = within(f, { o: [x * 1.04, 0.42, z * 0.98], x: [0, 1, 0], y: [1, 0, 0], z: [0, 0, 1] })
      ringOf(s, w, 0.42, 0.05, shade(wood, 0.8), MADE.wood, 20)
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI + 0.3
        rod(s, atIn(w, [Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4]), atIn(w, [-Math.cos(a) * 0.4, 0, -Math.sin(a) * 0.4]),
          0.026, shade(wood, 1.1), MADE.wood, 6)
      }
      ball(s, w, [0.08, 0.08, 0.08], wood, MADE.wood, 10)
    }
  // The canvas: hoops under cloth, pushed in where the wheel lands.
  const rows = 14
  const segs = 16
  const P = (i: number, j: number): V3 => {
    const z = (i / rows) * 2 - 1
    const a = (j / segs) * Math.PI
    const hoop = 1 - 0.045 * (0.5 - 0.5 * Math.cos((i / rows) * Math.PI * 6))
    const dip = push * Math.exp(-z * z * 3) * Math.sin(a) ** 2
    return atIn(f, [Math.cos(a) * 0.93 * hoop * (1 + push * 0.1), 0.86 + Math.sin(a) * 1.02 * hoop - dip * 0.55,
      z * 1.5 * (1 + 0.06 * Math.sin(a))])
  }
  s.room(rows * segs * 6)
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < segs; j++) {
      const n = unit(cross(add(P(i + 1, j), P(i, j), -1), add(P(i, j + 1), P(i, j), -1)))
      const up = dirIn(f, [Math.cos(((j + 0.5) / segs) * Math.PI), Math.sin(((j + 0.5) / segs) * Math.PI), 0])
      const m = n[0] * up[0] + n[1] * up[1] + n[2] * up[2] < 0 ? ([-n[0], -n[1], -n[2]] as V3) : n
      const c = shade(cloth, i % 4 === 0 ? 0.93 : 1)
      for (const [p, q] of [[i, j], [i, j + 1], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i + 1, j]] as const) {
        const o = P(p, q)
        s.corner(o[0], o[1], o[2], m[0], m[1], m[2], c, MADE.cloth)
      }
    }
}

/** A flag on its pole, waving at `t`. */
export function flag(s: Sink, f: Frame, high: number, wide: number, tint: RGB, t: number, pole: RGB = WHITE): void {
  rod(s, f.o, atIn(f, [0, high, 0]), 0.035 * Math.sqrt(high), pole, MADE.gloss, 10)
  ball(s, { ...f, o: atIn(f, [0, high, 0]) }, [0.07 * Math.sqrt(high), 0.07 * Math.sqrt(high), 0.07 * Math.sqrt(high)],
    [1, 0.8, 0.2], MADE.metal, 12)
  const tall = wide * 0.62
  const cols = 14
  const P = (i: number, v: number): V3 => {
    const u = i / cols
    return atIn(f, [u * wide, high - 0.1 * wide - v * tall * (1 - 0.12 * u) - u * u * 0.1 * wide,
      Math.sin(u * 7 - t * 6) * 0.13 * wide * u])
  }
  s.room(cols * 6)
  for (let i = 0; i < cols; i++) {
    const n = unit(cross(add(P(i + 1, 0), P(i, 0), -1), add(P(i, 1), P(i, 0), -1)))
    for (const [p, v] of [[i, 0], [i + 1, 0], [i + 1, 1], [i, 0], [i + 1, 1], [i, 1]] as const) {
      const o = P(p, v)
      s.corner(o[0], o[1], o[2], n[0], n[1], n[2], tint, MADE.cloth)
    }
  }
}

/** The ox that pulled the wagon. It stands in the river, and does not mind you. */
export function ox(s: Sink, f: Frame, squash = 0): void {
  const hide: RGB = [0.62, 0.42, 0.3]
  const pale: RGB = [0.95, 0.88, 0.78]
  const k = 1 - 0.35 * squash
  const at = (o: V3, yaw = 0): Frame => within(f, turned([o[0], o[1] * k, o[2]], yaw))
  ball(s, at([0, 0.62, 0]), [0.42, 0.4 * k, 0.72], hide, MADE.fur, 18)
  ball(s, at([0.02, 0.72, 0.2]), [0.3, 0.32 * k, 0.32], pale, MADE.fur, 14)
  for (const x of [-1, 1]) for (const z of [-1, 1]) rod(s, atIn(f, [x * 0.24, 0.5 * k, z * 0.42]),
    atIn(f, [x * 0.25, -0.2, z * 0.44]), 0.1, hide, MADE.fur, 9)
  const head = at([0, 0.86, 0.86])
  ball(s, head, [0.22, 0.24, 0.27], hide, MADE.fur, 14)
  ball(s, within(head, turned([0, -0.1, 0.2], 0)), [0.17, 0.13, 0.14], pale, MADE.fur, 12)
  for (const x of [-1, 1]) {
    ball(s, within(head, turned([x * 0.07, -0.08, 0.33], 0)), [0.03, 0.035, 0.02], DARK, MADE.matte, 8)
    ball(s, within(head, turned([x * 0.13, 0.06, 0.21], 0)), [0.035, 0.045, 0.03], DARK, MADE.gloss, 9)
    ball(s, within(head, turned([x * 0.27, 0.06, 0.0], 0, 0, -x * 0.4)), [0.11, 0.05, 0.04], hide, MADE.fur, 9)
    tube(s, along([[x * 0.13, 0.18, 0], [x * 0.3, 0.26, 0.02], [x * 0.36, 0.42, 0.06]].map((p) => atIn(head,
      p as unknown as V3)), (u) => 0.045 * (1 - u) + 0.008, head.z), { c: pale, stuff: MADE.gloss, segs: 8 })
  }
}

/** A rubber duck, big. */
export function duck(s: Sink, f: Frame, squash = 0): void {
  const y: RGB = [1, 0.82, 0.12]
  const k = 1 - 0.45 * squash
  const at = (o: V3): Frame => within(f, turned([o[0], o[1] * k, o[2]], 0))
  ball(s, at([0, 0.42, 0]), [0.55 * (1 + squash * 0.3), 0.42 * k, 0.68 * (1 + squash * 0.3)], y, MADE.gloss, 20)
  ball(s, at([0, 0.62, -0.58]), [0.2, 0.2 * k, 0.24], y, MADE.gloss, 12)
  ball(s, at([0, 1.02, 0.34]), [0.34, 0.34 * k, 0.34], y, MADE.gloss, 18)
  ball(s, at([0, 0.96, 0.68]), [0.17, 0.07 * k, 0.18], ORANGE, MADE.gloss, 12)
  for (const x of [-1, 1]) {
    ball(s, at([x * 0.15, 1.12, 0.62]), [0.05, 0.065, 0.04], DARK, MADE.gloss, 10)
    ball(s, at([x * 0.5, 0.5, -0.05]), [0.12, 0.22 * k, 0.36], shade(y, 0.95), MADE.gloss, 12)
  }
}

/** A pile of mattresses. */
export function mattress(s: Sink, f: Frame, squash = 0): void {
  const tints: RGB[] = [[0.55, 0.75, 0.95], [0.98, 0.8, 0.82], [0.95, 0.95, 0.98]]
  tints.forEach((c, i) => {
    const k = 1 - 0.5 * squash * ((i + 1) / 3)
    chunk(s, within(f, turned([(i - 1) * 0.06, (0.2 + i * 0.36) * (1 - 0.3 * squash), 0], (i - 1) * 0.16)),
      [1.05, 0.18 * k, 0.75], c, MADE.cloth, [], 0.12)
  })
}

export function crate(s: Sink, f: Frame, r = 0.5): void {
  const c: RGB = [0.78, 0.55, 0.3]
  const at = (o: V3): Frame => within(f, turned([o[0], o[1] + r, o[2]], 0))
  chunk(s, at([0, 0, 0]), [r * 0.92, r * 0.92, r * 0.92], shade(c, 0.8), MADE.wood, [], 0.02)
  for (const x of [-1, 1]) for (const z of [-1, 1]) chunk(s, at([x * r * 0.88, 0, z * r * 0.88]),
    [r * 0.13, r, r * 0.13], c, MADE.wood, [], 0.02)
  for (const y of [-1, 1]) for (const q of [-1, 1]) {
    chunk(s, at([0, y * r * 0.88, q * r * 0.89]), [r * 0.8, r * 0.13, r * 0.1], c, MADE.wood, [], 0.02)
    chunk(s, at([q * r * 0.89, y * r * 0.88, 0]), [r * 0.1, r * 0.13, r * 0.8], c, MADE.wood, [], 0.02)
  }
}

/** A suitcase from the family's car. */
export function suitcase(s: Sink, f: Frame, c: RGB, k = 1): void {
  const at = (o: V3): Frame => within(f, turned([o[0] * k, o[1] * k, o[2] * k], 0))
  chunk(s, at([0, 0.33, 0]), [0.48 * k, 0.33 * k, 0.17 * k], c, MADE.cloth, [], 0.07)
  for (const x of [-0.27, 0.27]) chunk(s, at([x, 0.33, 0]), [0.045 * k, 0.34 * k, 0.18 * k], shade(c, 0.6), MADE.wood,
    [], 0.02)
  tube(s, along([[-0.1, 0.65, 0], [-0.08, 0.74, 0], [0.08, 0.74, 0],
    [0.1, 0.65, 0]].map((p) => atIn(f, [p[0]! * k, p[1]! * k, 0])), () => 0.022 * k, f.z), { c: DARK, segs: 6 })
}

/** A tree out of a toy box. */
export function tree(s: Sink, f: Frame, k: number, c: RGB): void {
  rod(s, f.o, atIn(f, [0, 0.9 * k, 0]), 0.13 * k, [0.45, 0.3, 0.18], MADE.wood, 6)
  ball(s, { ...f, o: atIn(f, [0, 1.6 * k, 0]) }, [0.85 * k, 1 * k, 0.85 * k], c, MADE.grass, 9)
}
