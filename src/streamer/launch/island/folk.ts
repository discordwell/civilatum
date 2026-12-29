import { add, atIn, ball, hex, rod, sub, tube, along, turned, type RGB, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { local } from '../../roll/head'
import { T } from '../../roll/tuning'
import { puff } from '../../world/cast/paint'
import { STUFF, type Prop } from '../../world/types'

// Whoever plays it now, small: a mouse and a wheel of cheese, each in three sizes of detail, so that thousands fit into a
// picture. Near him the real ones fall (near.ts). The cheese turns about its axle, so it is a thing of its own.

const TAU = Math.PI * 2
const cream = hex(0xffdfa2), pink = hex(0xff8984), ink = hex(0x321a29)
const red = hex(0xff293c), flesh = hex(0xffad1c), band = hex(0xffc84a)

/** Six of them: what they wear, and in which fur. */
export const LOOKS: readonly { fur: RGB; lid: RGB; brim: RGB; kind: 'helmet' | 'party' | 'cowboy' }[] = [
  { fur: hex(0xb65a32), lid: hex(0xffc317), brim: hex(0xe09a00), kind: 'helmet' },
  { fur: hex(0x8d8a9c), lid: hex(0xef3340), brim: hex(0xb71f35), kind: 'helmet' },
  { fur: hex(0xd99a55), lid: hex(0x2f86ea), brim: hex(0x1d5fc0), kind: 'helmet' },
  { fur: hex(0x7a4636), lid: hex(0x25c977), brim: hex(0x128d56), kind: 'helmet' },
  { fur: hex(0xb65a32), lid: hex(0xff5fa8), brim: hex(0xffd23f), kind: 'party' },
  { fur: hex(0x9a7a68), lid: hex(0xd9803a), brim: hex(0xb9622a), kind: 'cowboy' },
]
export type Poses = 'rides' | 'up' | 'looks'
/** 0 for near by, 1 from some way off, 2 for a speck. */
export type Rough = 0 | 1 | 2

/** A point of the cheese: `a` from the wedge, which is at the bottom. */
const on = (a: number, r: number, z: number): V3 => [r * Math.sin(a), -r * Math.cos(a), z]

function cheese(s: Sink, rough: Rough): void {
  const n = [18, 9, 7][rough]!, half = rough === 2 ? 0.3 : 0.485
  const a = (i: number) => T.wedge + ((TAU - 2 * T.wedge) * i) / n
  for (const side of [-1, 1]) for (let i = 0; i < n; i++) {
    s.room(3)
    for (const p of [on(0, 0, half * side), on(a(i), 1, half * side), on(a(i + 1), 1, half * side)])
      s.corner(...p, 0, 0, side, rough === 2 ? flesh : [p[0], p[1], side], rough === 2 ? STUFF.matt : STUFF.cheese)
  }
  if (rough === 2) return // a speck has no rind that one could see
  const rims: [number, number, RGB][] = rough ? [[-half, half, red]] : [[-half, -0.27, red], [-0.27, 0.27, band], [0.27, half, red]]
  for (const [z0, z1, c] of rims) for (let i = 0; i < n; i++) {
    const [u, v] = [on(a(i), 1, 0), on(a(i + 1), 1, 0)]
    s.quad([u[0], u[1], z0], [v[0], v[1], z0], [v[0], v[1], z1], [u[0], u[1], z1], [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2, 0], c, STUFF.gloss)
  }
  for (const side of [-1, 1]) {
    const p = on(side * T.wedge, 1, 0)
    s.quad([0, 0, half], [p[0], p[1], half], [p[0], p[1], -half], [0, 0, -half], [-Math.cos(side * T.wedge) * side, -Math.sin(side * T.wedge) * side, 0], flesh, 0)
  }
}

/** His soles are at the origin, he looks along x and is as high as he is on the island. */
function mouse(s: Sink, { fur, lid, brim, kind }: (typeof LOOKS)[number], pose: Poses, rough: Rough): void {
  const up = pose === 'up', looks = pose === 'looks'
  const head = turned([looks ? 0.04 : 0.09, 0.75, 0], 0, 0, up ? 0.3 : looks ? 0.52 : 0)
  const crown = local(head, [-0.03, 0.15, 0], 0, 0, 0.1)
  const n = [9, 6, 4][rough]!, rows = [5, 3, 2][rough]!
  puff(s, turned([0, 0.36, 0], 0), [0.31, 0.33, 0.3], fur, n, 0, rows)
  puff(s, head, [0.4, 0.34, 0.41], fur, n, 0, rows)
  for (const d of [-1, 1]) {
    // Two round ears: that is how one knows him, however small he is.
    const ear = local(head, [-0.16, 0.3, d * 0.46], -d * 0.6)
    if (rough) s.quad(atIn(ear, [0, -0.24, 0]), atIn(ear, [0, 0, 0.24 * d]), atIn(ear, [0, 0.26, 0]), atIn(ear, [0, 0, -0.2 * d]), ear.x, pink, 0)
    else {
      puff(s, ear, [0.09, 0.25, 0.23], fur, 8, 0, 4)
      puff(s, local(ear, [0.06, 0, 0]), [0.07, 0.17, 0.16], pink, 7, 0, 3)
    }
    if (rough === 2) continue
    // Paws on what he rides, or in the air.
    const shoulder: V3 = [0.05, 0.42, d * 0.24], hand: V3 = up ? [0.1, 1.12, d * 0.72] : looks ? [0.12, 0.14, d * 0.42] : [0.16, 0.4, d * 0.62]
    if (rough) {
      const wide: V3 = up ? [0, 0, 0.08] : [0, 0.08, 0]
      s.quad(add(shoulder, wide), add(hand, wide), sub(hand, wide), sub(shoulder, wide), [1, 0, 0], fur, 0)
      continue
    }
    rod(s, shoulder, hand, 0.07, fur, 0, 6)
    puff(s, turned(hand, 0), [0.1, 0.1, 0.1], pink, 6, 0, 3)
    puff(s, turned([0.08, 0.05, d * 0.17], 0), [0.15, 0.07, 0.1], pink, 6, 0, 3)
    puff(s, local(head, [0.33, 0.03, d * 0.22]), [0.05, 0.1, 0.07], ink, 6, 0, 4)
  }
  if (rough === 1) puff(s, local(head, [0.33, -0.12, 0]), [0.16, 0.12, 0.2], cream, 4, 0, 2)
  if (!rough) {
    puff(s, turned([0.13, 0.33, 0], 0), [0.22, 0.25, 0.23], cream, 8, 0, 4)
    puff(s, local(head, [0.33, -0.12, 0]), [0.16, 0.12, 0.2], cream, 8, 0, 3)
    puff(s, local(head, [0.47, -0.06, 0]), [0.08, 0.07, 0.1], ink, 5, 0, 3)
    tube(s, along([[-0.26, 0.26, 0], [-0.55, 0.2, 0.05], [-0.78, 0.34, 0.12], [-0.84, 0.6, 0.18], [-0.68, 0.74, 0.2]], (u) => 0.05 - u * 0.025, [0, 0, 1]), { c: pink, segs: 5 })
  }
  // What he has on: a dome, a cone of paper, or a crown with a brim; for a speck a tent of its colour.
  const m = [12, 6, 4][rough]!
  const rings = rough === 2 ? [[0, 0.5, lid], [0.46, 0.04, lid]] as const
    : kind === 'party' ? [[0.1, 0.33, lid], [0.42, 0.18, brim], [0.8, 0.02, lid]] as const
      : kind === 'cowboy' ? [[0.12, 0.72, brim], [0.16, 0.36, lid], [0.5, 0.27, lid], [0.52, 0.02, lid]] as const
        : [[-0.02, 0.56, brim], [0.03, 0.48, lid], [0.27, 0.36, lid], [0.41, 0.05, lid]] as const
  if (kind === 'helmet' && !rough) {
    ball(s, crown, [0.48, 0.41, 0.47], lid, 1, m, 0, 0.51)
    ball(s, local(crown, [0.04, 0, 0]), [0.55, 0.05, 0.52], brim, 1, m)
  } else tube(s, rings.map(([y, r, c]) => ({ o: add(crown.o, crown.y, y), x: crown.x, z: crown.z, rx: r, rz: r, c })), { c: lid, segs: m, caps: false })
}

const thing = (id: string, draw: (s: Sink) => void): Prop => ({ id, seen: 900, solid: true, draw, far: draw })
const three = <T>(of: (rough: Rough) => T): readonly [T, T, T] => [of(0), of(1), of(2)]

export const CHEESE = three((rough) => thing(`launch cheese ${rough}`, (s) => cheese(s, rough)))
export const MICE = LOOKS.map((look, i) => {
  const all = (pose: Poses) => three((rough) => thing(`launch mouse ${i} ${pose} ${rough}`, (s) => mouse(s, look, pose, rough)))
  return { rides: all('rides'), up: all('up'), looks: all('looks') }
})
/** What the sun would do if it could see them all: a dark patch under each. */
export const SHADE = thing('launch shade', (s) => {
  const c = hex(0x2b5b4b), n = 5
  s.room(n * 3)
  for (let i = 0; i < n; i++) for (const [k, r] of [[0, 0], [i + 1, 1], [i, 1]]) s.corner(Math.cos((k / n) * TAU) * r * 1.25, 0, Math.sin((k / n) * TAU) * r * 0.85, 0, 1, 0, c, STUFF.flat)
})
/** What one sees of the speed at which they come down. */
export const STREAK = thing('launch streak', (s) => {
  s.room(6)
  for (const [x, z] of [[1, 0], [0, 1]]) for (const [a, y] of [[0.34, 0], [-0.34, 0], [0, 1]]) s.corner(a * x, y, a * z, z, 0, x, hex(0xfffdf0), STUFF.glow)
})
