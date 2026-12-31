import { add, along, atIn, hex, mix3, mul, sub, tube, turned, unit, within, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { puff } from '../../../roll/props/kit'
import { STUFF, type Prop } from '../../types'

// What grows in the meadow at its true size: he is eight centimetres high, so a daisy is taller than he is. All of it is sewn of felt, as he is, on stems of wound wool. The foot of each is in the
// origin, and its face looks along +x: whoever turns it (meadow.ts) turns its face.

const STEM = hex(0x4f9a3f), DEEP = hex(0x2e7440), CREAM = hex(0xfff3dc), YOLK = hex(0xffb81c), RED = hex(0xf23a24), COAL = hex(0x2a1c2c), BLUE = hex(0x3f62e8), VIOLET = hex(0x7a4fd6),
  PINK = hex(0xf787ae), ROSE = hex(0xd94f86), BUTTER = hex(0xffd21f), DOWN = hex(0xf6efe2)
const { cloth, fur, paper } = STUFF

/** A leaf or a petal of felt: from its root along x, `long` and `wide`, its rims raised by `cup` and its tip by `lift`; the root darker than the tip. `blunt`: how broad its end is, 1 as broad as its middle.
 * `stitched`: so many stitches round its hem, as round his ears. */
function lobe(s: Sink, f: Frame, long: number, wide: number, cup: number, lift: number, root: RGB, tip: RGB, blunt = 0.4, across = 2, stitched = 0): void {
  const rows = across > 2 ? 5 : 3
  const broad = (u: number): number => (0.2 + 0.8 * Math.sin(Math.min(1, u * 1.45) * Math.PI / 2)) * (1 - (1 - blunt) * Math.max(0, (u - 0.5) * 2) ** 2)
  // Its end is round: the middle goes farther out than the rims.
  const on = (u: number, k: number): V3 => atIn(f, [long * u * (1 - 0.2 * k * k * u * u * blunt), lift * u * u + cup * k * k * broad(u), k * wide * broad(u)])
  const at = (i: number, k: number): V3 => on(i / rows, k)
  s.room(rows * across * 6)
  const put = (i: number, j: number): void => {
    const u = i / rows, k = (j / across) * 2 - 1, q = at(i, k), n = unit(add(add(f.y, f.x, (-2 * lift * u) / long), f.z, (-2 * k * cup) / wide)), c = mix3(root, tip, Math.min(1, u * 1.5))
    s.corner(q[0], q[1], q[2], n[0], n[1], n[2], c, cloth)
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < across; j++) { put(i, j); put(i + 1, j); put(i + 1, j + 1); put(i, j); put(i + 1, j + 1); put(i, j + 1) }
  const thread = mix3(tip, CREAM, 0.45)
  s.room(stitched * 6)
  for (let i = 0; i < stitched; i++) {
    // Round from one side over its end to the other, each across the hem.
    const a = ((i + 0.5) / stitched) * 2 - 1, u = 0.98 - 0.5 * a * a, k = Math.sign(a) * Math.min(0.96, Math.abs(a) * 1.35), turn = (d: number): V3 => on(u + d * 0.02 * Math.abs(a), k + d * 0.03 * (1 - a * a * 0.6))
    const inner = (d: number): V3 => on((u + d * 0.02 * Math.abs(a)) * 0.87, (k + d * 0.03 * (1 - a * a * 0.6)) * 0.87), n = f.y
    for (const q of [turn(-1), turn(1), inner(1), turn(-1), inner(1), inner(-1)]) s.corner(q[0] + n[0] * 0.012, q[1] + n[1] * 0.012, q[2] + n[2] * 0.012, n[0], n[1], n[2], thread, cloth)
  }
}
/** A stem in a gentle bow, and the frame of the head on its end: x is its face's way, `up` radians over the horizon. */
function stem(s: Sink, high: number, bow: number, up: number, thick = 0.07, colour = STEM): Frame {
  const points = [0, 0.3, 0.62, 0.88, 1].map((u): V3 => [bow * u * u - 0.12 * Math.sin(u * 3), high * u - 0.12, 0.09 * Math.sin(u * 4)])
  tube(s, along(points, (u) => thick * (1.15 - 0.35 * u)), { c: colour, segs: 5, caps: false, stuff: cloth })
  return { ...turned(points[4]!, 0, 0, up) }
}
/** Round the head's own axis: frame `i` of `n`, x outwards, y towards whoever looks at it. */
const spoke = (head: Frame, i: number, n: number, twist = 0): Frame => {
  const a = (i / n) * Math.PI * 2 + twist, [c, k] = [Math.cos(a), Math.sin(a)]
  const x = add(mul(head.y, c), head.z, k)
  return { o: head.o, x, y: head.x, z: add(mul(head.y, -k), head.z, c) }
}
const leaves = (s: Sink, at: readonly (readonly [high: number, way: number, long: number])[], wide = 0.2): void => {
  for (const [y, way, long] of at) lobe(s, turned([0.02, y, 0], way, 0, 0.55), long, wide * long, 0.05, -0.22 * long, DEEP, STEM, 0.1)
}
/** Radii of a petal with a round end, `n` corners from one side of its foot over its tip to the other: how far out, and how far aside, of its length and its half width. */
const ROUND = [[0.34, 0.62], [0.68, 1], [0.92, 0.72], [1, 0]] as const
/**
 * From far away: a stalk of two sides, `n` petals, and a heart. `fine`: from so near that one sees how each ends; farther off its end is one corner less. As card with corners they had stood in the meadow beside felt and fur (an art
 * director, 2026-12-31): a petal is dark where it begins, pale along its hem, and each lies a little otherwise in the light.
 */
function plain(s: Sink, high: number, bow: number, up: number, r: number, c: RGB, heart: RGB, rh: number, n = 8, wide = 0.3, lift = 0, fine = false): void {
  for (const [a, b] of [[0.06, 0], [0, 0.06]] as const) s.quad([-a, -0.1, -b], [a, -0.1, b], [bow + a, high, b], [bow - a, high, -b], [0.3, 0.95, 0], STEM, cloth)
  const head = turned([bow, high, 0], 0, 0, up), { x: face } = head, foot = mix3(c, heart, 0.45), hem = mix3(c, CREAM, 0.16)
  const put = (q: V3, m: V3, tint: RGB, stuff: number = cloth): void => s.corner(q[0], q[1], q[2], m[0], m[1], m[2], tint, stuff)
  const row = fine ? ROUND : [ROUND[1], [0.98, 0.42]] as const
  s.room(n * row.length * 6 + 24)
  for (let i = 0; i < n; i++) {
    const f = spoke(head, i, n), at = (u: number, w: number): V3 => atIn(f, [r * u * (1 - 0.03 * (i % 3)), lift * u * u, w * wide * r])
    // Its two halves lean to its two sides, as a cup does.
    const m = (w: number): V3 => unit(add(add(face, f.x, -lift * 0.9), f.z, -w * 0.4))
    const rim = [...row.map(([u, w]) => [u, -w] as const), ...[...row].reverse().slice(fine ? 1 : 0).map(([u, w]) => [u, w] as const)]
    for (let k = 1; k < rim.length; k++) {
      const [p, q] = [rim[k - 1]!, rim[k]!]
      put(at(0, 0), face, foot)
      put(at(...p), m(p[1]), hem)
      put(at(...q), m(q[1]), hem)
    }
  }
  // Its heart is a button, round, and stands out: flat it caught the light at its edge, and a black one was white.
  const sides = fine ? 8 : 5, p = (i: number): V3 => atIn(head, [0.04, Math.cos((i / sides) * 6.283) * rh, Math.sin((i / sides) * 6.283) * rh]), top = atIn(head, [0.04 + rh * 0.55, 0, 0])
  for (let i = 0; i < sides; i++) for (const [q, m] of [[top, face], [p(i), unit(add(sub(p(i), head.o), face, 0.1))], [p(i + 1), unit(add(sub(p(i + 1), head.o), face, 0.1))]] as const) put(q, m, heart, STUFF.matt)
}

/** `far` with a second argument is asked for a middle form as well (`fine`), as long as one sees the shape of a petal, up to so many metres: for the two with large ones. */
const SHAPED = 55
const kind = (id: string, draw: (s: Sink) => void, far: (s: Sink, fine: boolean) => void, near = 24, seen = 125): Prop => ({ id: `ring.${id}`, draw, ...(far.length > 1 && { between: { upto: SHAPED, draw: (s: Sink) => far(s, true) } }), far: (s) => far(s, false), plain: near, seen })

export const daisy = kind('daisy', (s) => {
  const head = stem(s, 2.75, 0.3, 0.62)
  leaves(s, [[0.15, 0.6, 1.1], [0.2, 2.7, 1.2], [0.75, 4.4, 0.8]])
  for (let i = 0; i < 13; i++) lobe(s, spoke(head, i, 13), 0.86 - 0.05 * (i % 3), 0.17, 0.035, 0.1 + 0.05 * (i % 2), mix3(CREAM, YOLK, 0.25), CREAM, 0.6)
  puff(s, within(head, turned([0.07, 0, 0], 0)), [0.17, 0.3, 0.3], YOLK, 10, fur)
}, (s, fine) => plain(s, 2.75, 0.3, 0.62, 0.9, CREAM, YOLK, 0.3, 9, 0.26, 0.1, fine))

export const poppy = kind('poppy', (s) => {
  const head = stem(s, 3.5, 0.24, 0.85, 0.06)
  leaves(s, [[0.2, 0.2, 1.3], [0.35, 3.3, 1.2], [0.9, 1.9, 0.9]], 0.14)
  for (let i = 0; i < 4; i++) lobe(s, spoke(head, i, 4, 0.3), 0.98 - 0.1 * (i % 2), 0.68, 0.2, 0.5 + 0.12 * (i % 2), mix3(RED, COAL, 0.7), RED, 0.9, 4, 9)
  puff(s, within(head, turned([0.2, 0, 0], 0)), [0.24, 0.2, 0.2], COAL, 8, fur)
}, (s, fine) => plain(s, 3.5, 0.24, 0.85, 1, RED, COAL, 0.24, 4, 0.72, 0.45, fine))

export const cornflower = kind('cornflower', (s) => {
  const head = stem(s, 3.05, 0.2, 0.75, 0.055, mix3(STEM, BLUE, 0.12))
  leaves(s, [[0.3, 1, 1.5], [0.6, 3.6, 1.4], [1.3, 5.2, 0.9]], 0.09)
  puff(s, within(head, turned([-0.18, 0, 0], 0)), [0.3, 0.19, 0.19], DEEP, 8, cloth)
  for (let i = 0; i < 9; i++) lobe(s, spoke(head, i, 9), 0.72, 0.21, -0.07, 0.34, VIOLET, BLUE, 1)
  for (let i = 0; i < 6; i++) lobe(s, spoke(head, i, 6, 0.4), 0.3, 0.07, 0, 0.32, ROSE, VIOLET, 0.6)
}, (s) => plain(s, 3.05, 0.2, 0.75, 0.78, BLUE, VIOLET, 0.22, 8, 0.3, 0.25))

export const buttercup = kind('buttercup', (s) => {
  const head = stem(s, 2.1, 0.22, 0.8, 0.05)
  leaves(s, [[0.15, 0.9, 0.9], [0.2, 3.9, 0.9], [0.6, 2.4, 0.6]], 0.24)
  for (let i = 0; i < 5; i++) lobe(s, spoke(head, i, 5, 0.2), 0.56, 0.25, 0.04, 0.14, YOLK, BUTTER, 0.85, 4)
  puff(s, within(head, turned([0.08, 0, 0], 0)), [0.14, 0.13, 0.13], YOLK, 7, fur)
}, (s) => plain(s, 2.1, 0.22, 0.8, 0.56, BUTTER, YOLK, 0.14, 5, 0.46, 0.2))

/** A ball of wool on a wire, and three leaves in one: whoever finds the fourth keeps it to himself. */
export const clover = kind('clover', (s) => {
  const head = stem(s, 1.35, 0.1, 0.9, 0.05)
  puff(s, within(head, turned([0.1, 0, 0], 0)), [0.4, 0.42, 0.42], PINK, 9, fur)
  puff(s, within(head, turned([-0.14, 0, 0], 0)), [0.2, 0.34, 0.34], ROSE, 8, fur)
  for (const [x, z, a] of [[0.5, 0.35, 0], [-0.45, 0.3, 2], [-0.1, -0.55, 4]] as const) {
    tube(s, along([[0, -0.1, 0], [x * 0.6, 0.45, z * 0.6], [x, 0.72, z]], () => 0.035), { c: STEM, segs: 4, caps: false, stuff: cloth })
    for (let i = 0; i < 3; i++) lobe(s, turned([x, 0.72, z], a + i * 2.094, 0, 0.12), 0.42, 0.24, 0.04, 0.04, mix3(STEM, CREAM, 0.35), STEM, 0.9)
  }
}, (s) => {
  plain(s, 1.35, 0.1, 0.9, 0, PINK, ROSE, 0.2, 0)
  puff(s, turned([0.1, 1.4, 0], 0), [0.42, 0.42, 0.42], PINK, 7, fur, 4)
}, 16, 80)

/** Gone to seed: a ball of threads, and a tuft of down on the end of each. */
export const clock = kind('dandelion', (s) => {
  const head = stem(s, 3.1, 0.06, 1.35, 0.06, mix3(STEM, CREAM, 0.25))
  leaves(s, [[0.02, 0.3, 1.5], [0.02, 1.9, 1.3], [0.02, 3.4, 1.5], [0.02, 5, 1.2]], 0.15)
  puff(s, head, [0.13, 0.13, 0.13], hex(0xa88a5c), 7, fur)
  s.room(30 * 15)
  for (let i = 0; i < 30; i++) {
    const y = 1 - (2 * (i + 0.5)) / 30, r = Math.sqrt(1 - y * y), a = i * 2.39996
    const n: V3 = [r * Math.cos(a), y, r * Math.sin(a)], u = unit([n[2], 0.01, -n[0]]), v: V3 = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]
    const o = head.o, tip = add(o, n, 0.66)
    const put = (p: V3, c: RGB): void => s.corner(p[0], p[1], p[2], n[0], n[1], n[2], c, cloth)
    put(add(o, u, 0.012), DOWN); put(add(o, u, -0.012), DOWN); put(tip, DOWN)
    for (let k = 0; k < 4; k++) {
      const b = (k * Math.PI) / 4 + i, d = add(mul(u, Math.cos(b)), v, Math.sin(b)), e = add(mul(u, -Math.sin(b)), v, Math.cos(b))
      put(add(tip, d, -0.2), CREAM); put(add(tip, d, 0.2), CREAM); put(add(add(tip, n, 0.13), e, 0.03), CREAM)
    }
  }
}, (s) => {
  plain(s, 3.1, 0.06, 1.35, 0, DOWN, CREAM, 0.3, 0)
  puff(s, turned([0.06, 3.1, 0], 0), [0.62, 0.62, 0.62], DOWN, 7, fur, 4)
}, 20)

/** Grass that nobody has mown, as high as he is and higher, some of it with an ear on it. */
const blades = (n: number, wide: number, ears: boolean, c: readonly RGB[]) => (s: Sink): void => {
  s.room(n * 9)
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, r = 0.12 + (i % 4) * 0.12, high = 1.35 + ((i * 7) % 5) * 0.27, out = 0.34 + (i % 3) * 0.2, [x, z] = [Math.cos(a), Math.sin(a)], tint = c[i % c.length]!
    const at = (u: number, w: number): V3 => [x * (r + out * u * u) - z * w, high * u - 0.1, z * (r + out * u * u) + x * w]
    const put = (p: V3, k: number): void => s.corner(p[0], p[1], p[2], x * 0.35, 0.9, z * 0.35, mul(tint, k), paper)
    const [f, g, m, q, t] = [at(0, -wide), at(0, wide), at(0.55, -wide * 0.85), at(0.55, wide * 0.85), at(1, 0)]
    put(f, 0.55); put(g, 0.55); put(q, 0.9); put(f, 0.55); put(q, 0.9); put(m, 0.9); put(m, 0.9); put(q, 0.9); put(t, 1.15)
    if (ears && i % 3 === 0) {
      const y = add(t, unit([x * out, high * 0.5, z * out]), 0.5), w: V3 = [-z * 0.075, 0, x * 0.075], mid = mix3(t, y, 0.4)
      s.room(6)
      for (const p of [t, add(mid, w), y, t, y, add(mid, w, -1)]) s.corner(p[0], p[1], p[2], x * 0.35, 0.9, z * 0.35, hex(0xe9cf8a), paper)
    }
  }
}
const GREEN = [0x6fb63a, 0x4f9a36, 0x8cc84a, 0x5fa83c].map(hex), DRY = [0xd8b45a, 0xc79a45, 0xe6c874, 0xa9a24a].map(hex)
export const tall = kind('tall', blades(9, 0.075, true, GREEN), blades(4, 0.15, false, GREEN), 15, 95)
export const straw = kind('straw', blades(9, 0.07, true, DRY), blades(4, 0.15, false, DRY), 15, 95)
