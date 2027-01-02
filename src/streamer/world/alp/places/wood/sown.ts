import { FOREST } from '../alp/forest'
import { diceOf, hash, hills, mix, rise } from '../../../land/noise'
import { girth, leanAt } from './bark'
import { ground, type Floor } from './floor'
import { AGARIC, ANTHILL, flat, HEDGEHOG, inside, LOG, RING, SHAFTS, TRUNKS, type Trunk } from './plan'
import { CROWN } from './fir'
import type { SprigKind } from './sprigs'
import type { Land } from '../../../types'

// Where each thing of sprigs.ts stands. What is small and there by the thousand is worked out a square at a time, when somebody comes near it; what is large somebody has set down (HAND), or it grows out of a trunk.

/** Numbers of a sprig: where its foot is, how large; which way it stands up; and how far it is turned about that. */
export const SPRIG = 8
/** Metres on a side of a square of the small ones. */
export const BED = 8
export type Bed = Partial<Record<SprigKind, Float32Array>>

class List {
  readonly all: number[] = []
  add(x: number, y: number, z: number, size: number, up: readonly [number, number, number], turn: number): void { this.all.push(x, y, z, size, ...up, turn) }
  done(): Float32Array { return Float32Array.from(this.all) }
}
/** Metres from one to the next of those that cover the ground. */
const APART = { star: 0.34, feather: 0.4, sorrel: 0.9, litter: 2.6 } as const

/** A square of the floor of the wood: the small ones in it, in no order, so that some of them are as good as all of them. */
export function bed(floor: Floor, col: number, row: number): Bed {
  const [x0, z0] = [col * BED, row * BED], out: Bed = {}
  if (![0, 0.5, 1].some((u) => [0, 0.5, 1].some((v) => floor.at(x0 + u * BED, z0 + v * BED).carpet > 0.1))) return out
  // The floor once, coarsely: between its points nobody has to ask it again.
  const n = 16, wide = n + 3, h = new Float32Array(wide * wide), m = h.slice(), way = h.slice(), deep = h.slice()
  for (let j = 0; j < wide; j++) for (let i = 0; i < wide; i++) { const q = floor.at(x0 + ((i - 1) / n) * BED, z0 + ((j - 1) / n) * BED), k = j * wide + i; h[k] = q.y; m[k] = q.moss; way[k] = q.path; deep[k] = q.carpet }
  const read = (of: Float32Array, x: number, z: number): number => { const u = ((x - x0) / BED) * n + 1, v = ((z - z0) / BED) * n + 1, i = Math.min(n + 1, u | 0), j = Math.min(n + 1, v | 0), a = u - i, b = v - j, k = j * wide + i; return (of[k]! * (1 - a) + of[k + 1]! * a) * (1 - b) + (of[k + wide]! * (1 - a) + of[k + wide + 1]! * a) * b }
  for (const [nth, kind] of (Object.keys(APART) as (keyof typeof APART)[]).entries()) {
    const apart = APART[kind], list: { at: number[]; k: number }[] = [], seed = 700 + nth * 9
    for (let j = Math.ceil(z0 / apart); j * apart < z0 + BED; j++) for (let i = Math.ceil(x0 / apart); i * apart < x0 + BED; i++) {
      const x = (i + 0.9 * (hash(i, j, seed) - 0.5)) * apart, z = (j + 0.9 * (hash(i, j, seed + 1) - 0.5)) * apart, d = hash(i, j, seed + 2)
      if (x < x0 || z < z0 || x >= x0 + BED || z >= z0 + BED || read(deep, x, z) < 0.35 + 0.3 * d) continue
      const green = read(m, x, z), path = read(way, x, z)
      // Each has its own cushions: this one here, that one there.
      const own = hills(x / 5.3, z / 5.3, 61) + 0.5 * hills(x / 1.9, z / 1.9, 62)
      const lit = kind === 'sorrel' ? Math.max(...SHAFTS.map(([a, , b, r]) => 1 - rise(r * 0.8, r * 2.1, Math.hypot(x - a, z - b)))) : 0
      const many = kind === 'star' ? rise(0.35, 0.7, green) * rise(-0.12, 0.2, own) : kind === 'feather' ? rise(0.3, 0.62, green) * (1 - rise(-0.1, 0.24, own))
        : kind === 'sorrel' ? rise(0.8, 2, path) * (0.8 * lit + 0.5 * rise(0.25, 0.6, hills(x / 9, z / 9, 63))) * rise(0.1, 0.5, green) : 0.3 * rise(0.2, 1.4, path) * (1 - 0.6 * green)
      if (d > many) continue
      const [sx, sz] = [(read(h, x + 0.3, z) - read(h, x - 0.3, z)) / 0.6, (read(h, x, z + 0.3) - read(h, x, z - 0.3)) / 0.6], l = Math.hypot(sx, 1, sz), stands = kind === 'litter' ? 1 : 0.75
      // (Towards its edge a cushion gets lower, and runs out: all of one height it had ended like a hedge.)
      const runs = kind === 'star' || kind === 'feather' ? 0.4 + 0.6 * Math.sqrt(many) : 1, size = runs * (kind === 'star' ? mix(0.7, 1.35, hash(i, j, seed + 3) ** 1.5) * (0.75 + 0.5 * green) : kind === 'feather' ? mix(0.8, 1.35, hash(i, j, seed + 3)) : kind === 'sorrel' ? mix(0.75, 1.15, hash(i, j, seed + 3)) : mix(0.5, 1.5, hash(i, j, seed + 3) ** 2))
      list.push({ at: [x, read(h, x, z) - (kind === 'litter' ? 0 : 0.06), z, size, (-sx / l) * stands, 1 / l, (-sz / l) * stands, hash(i, j, seed + 4) * 6.2832], k: hash(i, j, seed + 5) })
    }
    if (list.length) out[kind] = Float32Array.from(list.sort((a, b) => a.k - b.k).flatMap((q) => q.at))
  }
  return out
}

/** Which way it is open to one who stands at the edge of the wood, as an angle on the map: there no other trunk stands within so many metres. Null: it has others all round it. */
const EDGE = { clear: 95, half: 0.95 } as const
function openOf(t: Trunk): number | null {
  const others = TRUNKS.filter((o) => o !== t && Math.hypot(o.x - t.x, o.z - t.z) < EDGE.clear).map((o) => Math.atan2(o.z - t.z, o.x - t.x)).sort((a, b) => a - b)
  if (others.length < 2) return null
  const [wide, middle] = others.map((a, i) => { const gap = (others[i + 1] ?? others[0]! + 2 * Math.PI) - a; return [gap, a + gap / 2] as const }).reduce((a, b) => (b[0] > a[0] ? b : a))
  return wide > 2 * EDGE.half + 0.5 ? middle : null
}
/** What stands on a trunk: dead branches as far up as no light comes, what is left of others, and then its crown: a cone, broadest where it begins. */
function* grows(t: Trunk, y: number, snags: List, stubs: List, boughs: List): Generator<void> {
  const dice = diceOf(`spruce ${t.x} ${t.z}`), foot = t.high * 0.27, broad = t.broad ?? 1, close = t.broad ? 0.95 * broad : 1
  const out = (h: number, a: number, size: number, up: number, list: List): void => {
    const r = girth(t, a, h) * 0.92, [lx, , lz] = leanAt(t, h), c = Math.cos(a), s = Math.sin(a)
    // Its x goes out from the trunk, turned about an upright that may lean: that is how steep it stands there.
    list.add(t.x + lx + c * r, y + h, t.z + lz + s * r, size, [-c * up, 1, -s * up], -a)
  }
  for (let h = 13 + 9 * dice(); h < foot + 12; h += mix(3.4, 8.5, dice())) out(h, dice() * 6.2832, mix(0.45, 1.15, dice()) * (0.8 + 0.5 * rise(20, 70, h)), mix(-0.25, 0.3, dice()), snags)
  for (let h = 7 + 5 * dice(); h < foot; h += mix(3, 7.5, dice())) out(h, dice() * 6.2832, mix(0.5, 1.25, dice()) * mix(1, broad, 0.5), mix(-0.3, 0.5, dice()), stubs)
  // At the edge of the wood it has had light on one side all its life, and there it is twice as thick with boughs: with those of a tree in the middle one looked between them at the dark of its crown, and the forest began with a straight upright edge (an art director, 2027-01-02).
  const open = t.broad ? null : openOf(t), more = diceOf(`edge ${t.x} ${t.z}`)
  let turn = dice() * 6
  for (let h = foot; h < t.high * 0.965; ) {
    // Five to seven to a storey, and no two of them come out of the trunk at the same height.
    const u = (h - foot) / (t.high - foot), many = u > 0.85 ? 4 : 5 + Math.floor(dice() * 2.99), storey = mix(6.6, 2.7, u) * close
    turn += 2.4
    for (let i = 0; i < many; i++) out(h + storey * 0.9 * (dice() - 0.5), turn + ((i + 0.6 * dice()) / many) * 6.2832, mix(1.34, 0.13, u ** 0.92) * mix(0.72, 1.14, dice()) * broad, mix(-0.3, 0.66, u ** 0.8) + 0.2 * (dice() - 0.5), boughs)
    if (open !== null) for (const k of [0.3, 0.75]) out(h + storey * (k + 0.2 * (more() - 0.5)), open + 2 * EDGE.half * (more() - 0.5), mix(1.34, 0.13, u ** 0.92) * mix(0.8, 1.06, more()), mix(-0.3, 0.66, u ** 0.8) + 0.2 * (more() - 0.5), boughs)
    h += storey
  }
  // At its top there is one shoot, upright.
  const [lx, , lz] = leanAt(t, t.high)
  boughs.add(t.x + lx * 0.965, y + t.high * 0.965, t.z + lz * 0.965, 0.2 * broad, [-9, 1, 0], 0)
  yield
}

/** Set down by hand: what, where, how large. */
const HAND: readonly (readonly [kind: SprigKind, x: number, z: number, size: number, turn?: number])[] = [
  // Before the postcard's eye a fern on the right, and more of them where the light comes down.
  ['fern', -167.5, -181.5, 0.82, 1], ['fern', -184, -200, 1], ['fern', -207, -179, 0.86, 2], ['fern', -211, -190, 1.05, 4], ['fern', -219, -191, 0.95], ['fern', -232, -206, 1.1, 1], ['fern', -258, -199, 1, 3], ['fern', -193, -208, 1, 5],
  ['fern', -204, -238, 1.08], ['fern', -188, -240, 0.9, 2], ['fern', -176, -214, 1], ['fern', -262, -198, 1.05, 1], ['fern', -245, -230, 1], ['fern', -164, -206, 0.8, 4], ['fern', -178, -246, 0.95], ['fern', -270, -226, 1.1],
  ['bilberry', -163.5, -177.5, 0.72], ['bilberry', -192, -160.5, 0.92, 2], ['bilberry', -206, -163.5, 0.75, 1], ['bilberry', -233, -190, 0.9, 1], ['bilberry', -252, -192.5, 1, 3], ['bilberry', -256, -187, 0.85], ['bilberry', -246, -209, 0.95, 2], ['bilberry', -249, -196, 0.7, 4], ['bilberry', -180, -224, 1], ['bilberry', -212, -166, 0.7],
  ['young', -207, -161.5, 0.62], ['young', -252, -158, 0.8, 1], ['young', -270, -194, 1.05, 2], ['young', -222, -236, 0.55], ['young', -160, -222, 0.95, 1], ['young', -278, -162, 0.8], ['young', -230, -170, 0.5, 2], ['young', -292, -196, 1.2], ['young', -290, -224, 1], ['young', -184, -254, 0.7],
]
export type Standing = Partial<Record<SprigKind, Float32Array>>
/** Everything large, once. */
export function* standing(land: Land, floor: Floor): Generator<void, Standing> {
  const { y } = ground(land), lists = { fern: new List(), bilberry: new List(), young: new List(), snag: new List(), stub: new List(), bough: new List(), crown: new List(), bonnet: new List() }
  for (const t of TRUNKS) {
    yield* grows(t, y(t.x, t.z), lists.snag, lists.stub, lists.bough)
    lists.crown.add(t.x, y(t.x, t.z), t.z, t.high / CROWN, [t.lean[0] / 100, 1, t.lean[1] / 100], t.x)
  }
  // And those behind the wall (alp/places/alp/forest.ts has their trunks).
  for (const t of FOREST) {
    const foot = y(t.x, t.z), wide = (238 * (t.broad ?? 1)) / t.high
    yield* grows(t, foot, lists.snag, lists.stub, lists.bough)
    // As high as its tree, and as wide as its boughs want it: that is how long its upright is.
    lists.crown.add(t.x, foot, t.z, t.high / CROWN, [(t.lean[0] / 100) * wide, wide, (t.lean[1] / 100) * wide], t.x)
  }
  for (const [kind, x, z, size, turn = 0] of HAND) lists[kind as 'fern'].add(x, floor.at(x, z).y - 0.05, z, size, [0, 1, 0], turn)
  // The ring: seventeen of them, all of one age, round nothing. And some on what has fallen.
  const roll = diceOf('the ring')
  for (let i = 0; i < 17; i++) { const a = (i / 17) * 6.2832 + 0.14 * (roll() - 0.5), q = RING.r * (1 + 0.1 * (roll() - 0.5)), x = RING.x + Math.cos(a) * q, z = RING.z + Math.sin(a) * q; lists.bonnet.add(x, floor.at(x, z).y - 0.1, z, mix(0.7, 1.25, roll()), [0.25 * (roll() - 0.5), 1, 0.25 * (roll() - 0.5)], roll() * 6.28) }
  for (const [x, z, n] of [[-189.5, -184.5, 5], [-213.5, -211.5, 4], [-170, -185, 4], [-238, -189.5, 5]] as const) for (let i = 0; i < n; i++) { const a = i * 1.7 + x, b = z + (roll() - 0.5) * 2.4, c = x + (roll() - 0.5) * 2.4; lists.bonnet.add(c, floor.at(c, b).y - 0.1, b, mix(0.5, 1.05, roll()), [0.4 * (roll() - 0.5), 1, 0.4 * (roll() - 0.5)], a) }
  // And what has sown itself: ferns where it is damp, bilberries in company, young ones at the edge.
  const dice = diceOf('the undergrowth')
  for (let i = 0; i < 260; i++) {
    const x = mix(-292, -124, dice()), z = mix(-286, -136, dice()), q = floor.at(x, z), kind = (['fern', 'bilberry', 'bilberry', 'fern', 'young'] as const)[Math.floor(dice() * 5)]!, k = dice()
    if (q.carpet < 0.75 || q.path < 5 || flat([x, z], AGARIC) < 9 || flat([x, z], [HEDGEHOG.x, HEDGEHOG.z]) < 7 || flat([x, z], [ANTHILL.x, ANTHILL.z]) < 15 || flat([x, z], [RING.x, RING.z]) < RING.r + 3 || inside(x, z, LOG.out + 3)) continue
    if (TRUNKS.some((t) => Math.hypot(t.x - x, t.z - z) < t.r * 1.9) || HAND.some(([, a, b]) => Math.hypot(a - x, b - z) < 7)) continue
    const own = hills(x / 21, z / 21, kind === 'fern' ? 71 : 72)
    if (own < (kind === 'young' ? 0.25 : -0.05) + 0.5 * k) continue
    // Not between the postcard's eye and what it looks at.
    if (x > -196 && x < -150 && z > -184 && z < -160) continue
    lists[kind].add(x, q.y - 0.05, z, kind === 'young' ? mix(0.5, 1.2, dice()) : kind === 'fern' ? mix(0.65, 1.1, dice()) : mix(0.55, 1, dice()), [0, 1, 0], dice() * 6.2832)
  }
  return Object.fromEntries(Object.entries(lists).map(([k, l]) => [k, l.done()]))
}
