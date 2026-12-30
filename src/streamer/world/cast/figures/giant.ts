import { add, atIn, cross, mul, sub, unit, within, turned, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { Shape, through } from '../craft/clay'
import { figure, show, type Mien, type Skin } from '../craft/figure'
import { lerp, PAINTS, STARE, trunk } from './flamingo'

// The giant in the sea: the same garden flamingo, ordered ten times too large. Somebody has bolted its two halves together where the mould closes, put a turntable of steel into its
// neck, because it is a lighthouse as well, and welded it a leg; since then it has rusted, and the gulls have been there. It faces +x, its foot is in the origin and it is 28 m high.
// Its neck goes through seven points (places/coast/giant.ts says where they are); the skin is three bows of it, one after the other.

const NECK = ['n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8', 'n9'] as const
type Bone = 'body' | 'head' | 'jaw' | typeof NECK[number]
type Paint = 'pink' | 'pale' | 'beak' | 'ink' | 'wire' | 'mouth' | 'lime' | 'olive'
type Part = Skin<Bone, Paint>
const K = 10
/** Where its head is as it was made: the neck comes in there, from behind. */
const HEAD: V3 = [5.9, 25.3, 0]
/** Where the lower half of the beak hangs, in the head's frame. */
export const HINGE: V3 = [4.5, -0.55, 0]
const h = (x: number, y: number, z = 0): V3 => [HEAD[0] + x, HEAD[1] + y, z], j = (x: number, y: number, z = 0): V3 => h(HINGE[0] + x, HINGE[1] + y, z)
/** Half an eye, and the frame of each: z out of it, y up. In the space of its head. */
export const EYE = 1.32
export const EYES: readonly Frame[] = [-1, 1].map((z) => {
  const a = 0.72 * z, n: V3 = [Math.cos(a) * 0.94, 0.34, Math.sin(a) * 0.94], x: V3 = [-Math.sin(a), 0, Math.cos(a)], y = cross(n, x)
  return { o: [2.7 + n[0] * 3.42, 1.95 + n[1] * 2.6, n[2] * 2.86], x, y: y[1] < 0 ? mul(y, -1) : y, z: n }
})
/** How thick the neck is, from its foot (0) to the head (1). */
const neckAt = (u: number): number => 1.72 - 0.75 * Math.sin((Math.min(1, u * 1.6) * Math.PI) / 2) + 0.22 * Math.max(0, u - 0.7)
const plastic = { stuff: 'blown', paint: ['pink', 'pale'] } as const
const pipe = (points: readonly V3[], r: number | ((t: number) => number), steps = 10, worn = 0.3): Part => ({ stuff: 'wire', paint: 'wire', bone: 'body', worn, line: { path: through(points), r, steps, sides: 14 } })
const steel = (bone: Bone, at: V3, axis: V3, rows: readonly (readonly [number, number])[], sides = 26): Part => ({ stuff: 'wire', paint: 'wire', bone, worn: 0.34, lathe: { at, axis, rows, sides } })
/** The head of a bolt, on its washer: `r` half as wide as that. */
const bolt = (bone: Bone, at: V3, out: V3, r: number): Part[] => [
  { ...steel(bone, at, out, [[-0.1 * r, r], [0.22 * r, r], [0.26 * r, 0.8 * r]], 14), near: 1 }, { ...steel(bone, at, out, [[0.2 * r, 0.68 * r], [0.8 * r, 0.68 * r], [0.92 * r, 0.5 * r], [0.93 * r, 0.001]], 6), near: 1, worn: 0.6 },
]
const body_ = trunk(K, 0.35), BODY: Part = { ...body_, lumps: [...body_.lumps, { at: [5.25, 14.15, 0], r: 1.86, soft: 1.7 }] }
/** The first point of a skin that a line from inside it comes to; and which way is out there. */
const onto = (part: Part) => {
  const shape = new Shape(part.lumps!, part.soft!, () => 0)
  return (o: V3, way: V3): { at: V3; out: V3 } => {
    const d = unit(way)
    let p = o
    for (let i = 0, deep = -1; i < 80 && deep < -0.004; i++) p = add(p, d, Math.max(0.004, -(deep = shape.at(...p)) * 0.8))
    return { at: p, out: unit(shape.slope(...p, 0.05)) }
  }
}
/** Its head, without the beak. */
const SKULL: Part = { ...plastic, bone: 'head', soft: 1.3, cell: 0.62, seam: (q) => q[2], lumps: [{ at: h(-0.3, -0.08), to: h(1.3, 0.5), r: 1.06, thin: 1.9 }, { at: h(2.7, 1), r: [3.6, 3.25, 2.95] }, { at: h(4.35, 0.6), r: [2.3, 2.05, 2.15] }] }
const onBody = onto(BODY), onHead = onto(SKULL)
/** Down its breast and along its belly, where the halves meet, somebody has bolted them together. */
const bolts = Array.from({ length: 10 }, (_, i): Part[] => {
  const a = 0.42 - i * 0.27, { at, out } = onBody([0.5, 11.6, 0], [Math.cos(a), Math.sin(a), 0])
  return [1, -1].flatMap((z) => { const p = onBody([at[0] - out[0] * 2, at[1] - out[1] * 2, z * 0.62], out); return bolt('body', p.at, p.out, 0.36) })
}).flat()
/** What the gulls have left on a skin, `r` across; it has run down on the side where it lies. */
const lime = (bone: Bone, on: ReturnType<typeof onto>, x: number, z: number, from: number, r: number, runs: number): Part[] => {
  const spot = (u: number, v: number) => on([x + u, from, (z + v) * 0.4], [0, 1, ((z + v) * 0.6) / 2.6]), side = Math.sign(z) || 1, mid = spot(0, 0)
  const flat = (u: number, v: number, k: number) => { const { at, out } = spot(u, v); return { at: add(at, out, -0.045 * r), r: [r * k, r * 0.1, r * k * 0.85] as const, turn: [0, Math.atan2(out[2], out[1]), Math.atan2(-out[0], out[1])] as const } }
  return [
    { stuff: 'felt', paint: ['lime', 'olive'], bone, near: 1, aside: true, soft: r * 0.25, cell: 0.28, patch: (p) => Math.hypot(p[0] - mid.at[0] - r * 0.15, p[2] - mid.at[2]) - r * 0.2, lumps: [flat(0, 0, 0.8), flat(r * 0.55, r * 0.35, 0.45), flat(-r * 0.6, r * 0.2, 0.42), flat(-r * 0.2, -r * 0.6, 0.45), flat(r * 1.25, -r * 0.3, 0.2), flat(-r * 1.1, -r * 0.8, 0.15)] },
    ...Array.from({ length: runs }, (_, i): Part => {
      const u = (i - (runs - 1) / 2) * r * 0.5, long = r * (1.7 + 0.9 * Math.sin(x * 3 + i * 2.1))
      return { stuff: 'felt', paint: 'lime', bone, near: 1, line: { path: through([0, 0.35, 0.7, 1].map((t) => { const { at, out } = spot(u + 0.12 * r * Math.sin(t * 5 + i), side * long * t); return add(at, out, -0.055 * r) })), r: lerp(r * 0.13, r * 0.085, r * 0.075, r * 0.1), steps: 8, sides: 8 } }
    }),
  ]
}
const web = (a: number, long: number): Part => pipe([[0, 0.55, 0], [Math.cos(a) * 1.7, 0.42, Math.sin(a) * 1.7], [Math.cos(a) * long, 0.12, Math.sin(a) * long]], lerp(0.62, 0.42, 0.22), 6, 0.55)

const skins: readonly Part[] = [
  BODY,
  { ...plastic, bone: 'body', seam: (q) => q[2], line: { path: through([[-8.6, 14.1, 0], [-11, 14.75, 0], [-13.3, 15.6, 0]]), r: lerp(1.4, 0.72, 0.12), wide: lerp(1.6, 3, 3.6), steps: 9, sides: 16 } },
  ...bolts,
  // The neck, in three bows; the last begins on the turntable.
  ...[0, 1, 2].map((i): Part => ({
    ...plastic, bone: NECK[i * 3]!, seam: (q) => q[2], worn: 0.12,
    limb: { bones: [NECK[i * 3]!, NECK[i * 3 + 1]!, NECK[i * 3 + 2]!], long: 4.2, r: (t) => neckAt((i + t) / 3), flush: true },
  })),
  steel('n6', [0, 0, 0], [0, 1, 0], [[-0.62, 1.0], [-0.6, 1.1], [-0.24, 1.12], [-0.22, 1.42], [-0.03, 1.42], [-0.02, 1.2], [-0.01, 0.4]]),
  steel('n7', [0, 0, 0], [0, 1, 0], [[0.01, 0.4], [0.02, 1.2], [0.03, 1.42], [0.2, 1.42], [0.22, 1.12], [0.5, 1.1], [0.52, 1.0]]),
  ...Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * Math.PI * 2; return bolt('n7', [Math.cos(a) * 1.265, 0.2, Math.sin(a) * 1.265], [0, 1, 0], 0.13) }).flat(),
  // Its head.
  SKULL,
  {
    stuff: 'blown', paint: ['beak', 'ink'], bone: 'head', patch: (q) => 8.0 + HEAD[0] - q[0] + 0.55 * (q[1] - HEAD[1] - 0.8), seam: (q) => q[2],
    line: { path: through([h(4.2, 0.72), h(5.8, 0.82), h(7.2, 0.82), h(8.4, 0.52), h(9.3, -0.14), h(9.88, -1.05), h(10.12, -2.0)]), r: lerp(1.62, 1.4, 1.2, 0.98, 0.74, 0.46, 0.06), wide: lerp(1.02, 1.05, 1.14, 1.2, 1.28, 1.5, 1.6), steps: 22, sides: 22 },
  },
  { stuff: 'dark', paint: 'ink', bone: 'head', pair: true, near: 1, bead: { at: h(7.1, 1.83, 0.62), r: [0.42, 0.1, 0.14], out: [0.1, 1, 0.3] } },
  { stuff: 'rubber', paint: 'mouth', bone: 'head', line: { path: through([h(4.4, -0.5), h(6.4, -0.3), h(8, -0.28)]), r: 0.14, wide: () => 6, steps: 5, sides: 14 } },
  // The lower half: this one opens.
  {
    stuff: 'blown', paint: ['beak', 'ink'], bone: 'jaw', patch: (q) => 3.0 + HEAD[0] + HINGE[0] - q[0], seam: (q) => q[2],
    line: { path: through([j(-0.7, -0.2), j(1.2, -0.2), j(2.8, -0.22), j(4.2, -0.52), j(5.1, -1.1), j(5.8, -1.9)]), r: lerp(0.32, 0.36, 0.36, 0.33, 0.27, 0.05), wide: lerp(4.1, 4.0, 3.8, 3.5, 3.3, 3.2), steps: 16, sides: 20 },
  },
  { stuff: 'rubber', paint: 'mouth', bone: 'jaw', line: { path: through([j(-0.4, 0.08), j(1.6, 0.1), j(3.5, 0)]), r: lerp(0.14, 0.15, 0.08), wide: lerp(7.8, 7.4, 8), steps: 6, sides: 14 } },
  // It stands on one leg: a pipe, with a clamp for a knee and four toes welded to it. The other is drawn up, and its foot hangs.
  pipe([[0, 0.05, 0], [0, 3.6, 0]], 0.8, 4, 0.42), pipe([[0, 3.5, 0], [0.12, 4.2, 0], [-0.02, 4.9, 0]], lerp(0.9, 1.16, 0.9), 8, 0.5), pipe([[0, 4.8, 0], [-0.3, 8.6, 0]], 0.8, 4),
  steel('body', [-0.28, 8.0, 0], [0.08, -1, 0], [[-0.3, 1.5], [0.1, 1.45], [0.14, 0.8]]),
  ...[-0.55, 0, 0.55].map((a) => web(a, 3.4)), web(Math.PI, 2.2),
  pipe([[-1.2, 8.4, 1.6], [2.6, 7.4, 1.9], [3.35, 6.95, 1.95]], 0.62, 8), pipe([[3.35, 6.95, 1.95], [2.6, 6.3, 1.95], [-1.5, 5.4, 1.8]], 0.62, 8), { stuff: 'wire', paint: 'wire', bone: 'body', worn: 0.5, soft: 0.1, cell: 0.5, lumps: [{ at: [3.3, 6.95, 1.95], r: [0.95, 0.9, 0.86] }] },
  ...[-0.5, 0, 0.5].map((a) => pipe([[-1.5, 5.4, 1.8], [-2.6, 4.6, 1.8 + Math.sin(a) * 0.9], [-3.1, 3.2, 1.8 + Math.sin(a) * 1.7]], lerp(0.5, 0.36, 0.17), 7, 0.45)),
  // Whoever sits on a lighthouse all day.
  ...lime('head', onHead, HEAD[0] + 1.5, 1.2, HEAD[1] + 1.2, 0.85, 0), ...lime('head', onHead, HEAD[0] + 0.7, -2.4, HEAD[1] + 0.8, 0.5, 2),
  ...lime('body', onBody, -3.2, 1.3, 12, 1.05, 0), ...lime('body', onBody, -6.2, -1.2, 13, 0.75, 0), ...lime('body', onBody, 1.2, -1.3, 12, 0.55, 0), ...lime('body', onBody, -8.4, 0.9, 14, 0.5, 0),
  ...lime('body', onBody, 2.6, 3.4, 11.4, 0.8, 3), ...lime('body', onBody, -0.8, -3.9, 11.4, 0.7, 2), ...lime('body', onBody, 4, -2.4, 11.6, 0.5, 2),
]
const none: V3 = [0, 0, 0]
export const GIANT = figure({
  id: 'giant', cell: 0.78, reach: 31,
  bones: { body: none, head: HEAD, jaw: j(0, 0), ...(Object.fromEntries(NECK.map((n) => [n, none])) as Record<typeof NECK[number], V3>) },
  paints: { ...PAINTS, wire: 0x4a3f50, mouth: 0xc02a4c, lime: 0xf4f0e2, olive: 0x8a8a5c },
  face: { at: h(5.2, 2.95, 1.72), out: 0.64, size: EYE, tall: 1.36 },
  skins,
})

const nine = NECK.map(() => null) as (Frame | null)[]
/**
 * `points`: seven, from its breast to its head, in the frame `body`; from the fifth on they have gone round by `turn` on the turntable. `mien.gaze` as for everybody.
 */
export function giantOf(s: Sink, body: Frame, points: readonly V3[], turn: number, head: Frame, jaw: Frame, mien: Mien): void {
  const p = (i: number): V3 => points[Math.max(0, Math.min(6, i))]!, side: V3 = [Math.sin(turn), 0, Math.cos(turn)]
  // Where it stood before it went round, for the way the lower half ends.
  const back = turned(p(4), -turn), was = (i: number): V3 => atIn(back, sub(p(i), p(4)))
  const bow = (i: number, a: V3, b: V3, c: V3, from: V3, to: V3, z: V3): void => {
    // So that it goes through the point in the middle.
    const mid: V3 = [0, 1, 2].map((k) => 2 * b[k]! - 0.5 * (a[k]! + c[k]!)) as unknown as V3
    for (const [k, [o, way]] of ([[a, from], [mid, sub(c, a)], [c, to]] as const).entries()) {
      const y = unit(way), x = unit(cross(y, z))
      nine[i * 3 + k] = within(body, { o, x, y, z: cross(x, y) })
    }
  }
  const at2 = sub(p(3), p(1)), at4 = sub(was(5), p(3)), flat: V3 = [0, 0, 1]
  bow(0, p(0), p(1), p(2), sub(p(1), p(0)), at2, flat)
  bow(1, p(2), p(3), p(4), at2, at4, flat)
  bow(2, p(4), p(5), p(6), [at4[0] * Math.cos(turn), at4[1], -at4[0] * Math.sin(turn)], sub(p(6), p(5)), side)
  show(s, GIANT, { body, head, jaw, ...(Object.fromEntries(NECK.map((n, i) => [n, nine[i]!])) as Record<typeof NECK[number], Frame>) }, { ...STARE, wide: 1.6, seed: 40, ...mien })
}
