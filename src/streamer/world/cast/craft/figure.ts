// A figure: skins of clay, wool, plush or wire on a few bones, some colours, and a face where it has one. See README.md beside this.
//
//   const FROG = figure({ id: 'frog', bones: { body: [0, 0, 0], head: [0.4, 1, 0] }, paints: { skin: 0x55aa33, belly: 0xeeeeaa }, skins: [...] })
//   show(sink, FROG, { body: f, head: at(f, [0.4, 1, 0], yaw) }, { shut: 0.3 })
//
// It goes through the sink as the mouse does (hero/bones.ts): nine corners a bone, of triangles without a surface. So whatever is done to a picture of corners (kept, stamped,
// squashed, pressed flat, carried off by the arrow) is done to it as well, and the painter finds it there (draw/troupe.ts).
import { add, cross, hex, len, mul, sub, unit, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { bead, fold, Heap, limb, melt, Shape, sweep, turn, type Coat, type Lump, type Mesh } from './clay'

/**
 * What a skin is made of. `rubber` soft, matt and a little see-through at its edges; `hard` moulded plastic, porcelain, enamel; `knit` stitches; `plush` worn velvet; `felt` cloth
 * without a thread to be seen; `yarn` a thread; `wire` metal; `eye` is drawn on a ball (`bead`); `dark` a hole.
 */
export const STUFFS = ['rubber', 'hard', 'knit', 'plush', 'felt', 'yarn', 'wire', 'eye', 'dark'] as const
export type Stuff = typeof STUFFS[number]

type Of<T> = T | ((p: V3) => number)
/** One skin. One of `lumps`, `limb`, `line`, `lathe` and `bead` says what shape it has. */
export interface Skin<B extends string = string, P extends string = string> {
  stuff: Stuff
  /** Its colour; where `patch` is less than nothing the second one, and where `band` is the third. */
  paint: P | readonly [P, P?, P?]
  /** The bone that holds it, or whatever of it says nothing else. */
  bone?: B
  /** It is there twice: once more on the other side (z), on the bones whose names end in L instead of R. */
  pair?: boolean
  lumps?: readonly Lump<B>[]
  /** How far its lumps run into each other, in metres. */
  soft?: number
  /** Added to how far one is from the skin: dents and folds. */
  rough?: (p: V3) => number
  /** From the first bone past the second to the third, `long` when it is straight (`bow`). */
  limb?: { bones: readonly [B, B, B]; long: number; r: (t: number) => number }
  line?: { path: (t: number) => V3; r: number | ((t: number) => number); steps: number; closed?: boolean; sides?: number }
  lathe?: { at: V3; axis: V3; rows: readonly (readonly [high: number, r: number])[]; sides?: number }
  bead?: { at: V3; r: V3 | number; out: V3 }
  /** Metres to a line on it: a seam, the ridge of a mould, a groove. On one side of it more than nothing, on the other less. */
  seam?: (p: V3) => number
  patch?: (p: V3) => number
  band?: (p: V3) => number
  /** How worn it is there, 0 to 1. */
  worn?: Of<number>
  /** What its stitches run round: a point of the axis, upright. Left out: the middle of its first lump. */
  round?: V3
  /** How wide a stitch of `knit` is where it is widest, in metres. */
  gauge?: number
  /** Its net is so many times as wide as the figure's. */
  cell?: number
  /** It is not always there: it throws no shade on the others. */
  aside?: boolean
  /** Only near by: `1` not in the coarsest, `2` only in the finest. */
  near?: 1 | 2
}
/** Where its eyes are, if they are painted on a skin of rubber: on both sides of `at`, `out` the way they look (radians round), `size` metres across. */
export interface Face { at: V3; out: number; size: number; tall: number }

export interface Plan<B extends string, P extends string> {
  id: string
  /** Where each joint is as it was made. The first bone is the one the figure stands on. */
  bones: Readonly<Record<B, V3>>
  /** Colours as one mixes them: at most six. */
  paints: Readonly<Record<P, number>>
  skins: readonly Skin<NoInfer<B>, NoInfer<P>>[]
  face?: Face
  /** How wide its net is near by, in metres. */
  cell: number
  /** Half its size round its first bone, as far as anything of it can reach: what is out of sight is not drawn. */
  reach: number
}
export interface Figure<B extends string = string, P extends string = string> extends Plan<B, P> {
  n: number
  names: readonly B[]
  colours: readonly P[]
  /** Its three nets, the coarsest first, each made when somebody asks; `sculpt` does it bit by bit. */
  meshes: (Mesh | undefined)[]
}

/** Every figure there is, by its number. */
export const FIGURES: Figure[] = []
export const MOST_PAINTS = 6

export function figure<const B extends string, const P extends string>(plan: Plan<B, P>): Figure<B, P> {
  const names = Object.keys(plan.bones) as B[], colours = Object.keys(plan.paints) as P[]
  if (colours.length > MOST_PAINTS) throw new Error(`${plan.id} has more than ${MOST_PAINTS} colours`)
  const it: Figure<B, P> = { ...plan, n: FIGURES.length, names, colours, meshes: [] }
  FIGURES.push(it as unknown as Figure)
  return it
}

const flip = ([x, y, z]: V3): V3 => [x, y, -z]
/** The same skin on its other side. */
function other<B extends string, P extends string>(s: Skin<B, P>): Skin<B, P> {
  const bone = <T extends B | undefined>(b: T): T => b?.replace(/R(\d?)$/, 'L$1') as T
  const at = (f?: (p: V3) => number) => f && ((p: V3) => f(flip(p)))
  return {
    ...s, pair: false, bone: bone(s.bone), seam: at(s.seam), patch: at(s.patch), band: at(s.band), rough: at(s.rough), worn: typeof s.worn === 'function' ? at(s.worn) : s.worn, round: s.round && flip(s.round),
    lumps: s.lumps?.map((l) => ({ ...l, at: flip(l.at), to: l.to && flip(l.to), bone: bone(l.bone), turn: l.turn && [-l.turn[0], -(l.turn[1] ?? 0), l.turn[2] ?? 0] as const })),
    limb: s.limb && { ...s.limb, bones: s.limb.bones.map(bone) as unknown as readonly [B, B, B] },
    line: s.line && { ...s.line, path: (t) => flip(s.line!.path(t)) },
    lathe: s.lathe && { ...s.lathe, at: flip(s.lathe.at), axis: flip(s.lathe.axis) },
    bead: s.bead && { ...s.bead, at: flip(s.bead.at), out: flip(s.bead.out) },
  }
}

/** Metres between two corners of a net, near by, further away and far away. */
const COARSER = [3.4, 1.75, 1] as const

/** Makes the net of a figure, bit by bit. `level` 0 is the coarsest, 2 the finest. */
export function* sculpt(it: Figure, level: number): Generator<void, Mesh> {
  if (it.meshes[level]) return it.meshes[level]!
  const heap = new Heap(), shapes: Shape[] = []
  const boneOf = (name: string): number => {
    const n = it.names.indexOf(name)
    if (n < 0) throw new Error(`${it.id} has no bone ${name}`)
    return n
  }
  const sides = (n: number): number => Math.max(4, Math.round(n * [0.34, 0.6, 1][level]!))
  for (const one of it.skins.flatMap((s) => (s.pair ? [s, other(s)] : [s]))) {
    const own = one.bone ?? it.names[0]!
    const shape = one.lumps && new Shape(one.lumps, one.soft ?? 0.1, (b) => boneOf(b ?? own), one.rough)
    // What is too small to be made still throws its shade.
    if (shape && !one.aside && one.stuff !== 'yarn') shapes.push(shape)
    if (one.near && level < one.near) continue
    const paints = (typeof one.paint === 'string' ? [one.paint] : one.paint).map((p) => (p ? it.colours.indexOf(p) : 0))
    const [cx, , cz] = one.round ?? one.lumps?.[0]?.at ?? [0, 0, 0]
    const { worn = 0, gauge = 0.075 } = one
    // As many stitches as go round it where it is widest.
    const widest = one.limb ? Math.max(...[0, 0.3, 0.6, 1].map(one.limb.r)) : shape ? Math.max(...shape.room().map((p) => Math.max(Math.abs(p[0] - cx), Math.abs(p[2] - cz)))) : 1
    const stitches = Math.max(8, Math.round((Math.PI * 2 * widest) / gauge)) + gauge
    const coat: Coat = {
      stuff: STUFFS.indexOf(one.stuff), paints: paints[0]! + 8 * (paints[1] ?? paints[0]!) + 64 * (paints[2] ?? paints[0]!),
      wrap: (p) => [p[0] - cx, p[1], p[2] - cz],
      marks: (p) => [one.patch?.(p) ?? 9, one.seam?.(p) ?? 9, one.band?.(p) ?? 9, one.stuff === 'knit' ? stitches : typeof worn === 'function' ? worn(p) : worn],
    }
    if (shape) yield* melt(heap, shape, it.cell * (one.cell ?? 1) * COARSER[level]!, coat)
    if (one.limb) limb(heap, one.limb.bones.map(boneOf) as unknown as readonly [number, number, number], one.limb.long, one.limb.r, [4, 9, 18][level]!, sides(18), coat)
    if (one.line) {
      const { path, r, steps, closed } = one.line
      sweep(heap, path, typeof r === 'number' ? () => r : r, Math.max(2, Math.round(steps * [0.4, 0.7, 1][level]!)), sides(one.line.sides ?? 7), boneOf(own), coat, closed)
    }
    if (one.lathe) turn(heap, one.lathe.at, one.lathe.axis, one.lathe.rows, sides(one.lathe.sides ?? 20), boneOf(own), coat)
    if (one.bead) bead(heap, one.bead.at, typeof one.bead.r === 'number' ? [one.bead.r, one.bead.r, one.bead.r] : one.bead.r, one.bead.out, sides(22), boneOf(own), coat)
    yield
  }
  const mesh: Mesh = { data: heap.data.slice(0, heap.n), ix: Uint32Array.from(heap.ix) }
  yield* fold(mesh, shapes)
  return (it.meshes[level] = mesh)
}

// ---- into the picture

/** What a face does now. All of it 0 where nobody says anything. */
export interface Mien {
  /** Its lids: 0 open, 1 shut. And how far beyond that they are open: fright, 0 to 1. */
  shut?: number
  wide?: number
  /** Where its eyes go without its head: to its left, and up, -1 to 1. */
  gaze?: readonly [left: number, up: number]
  /** How far its mouth is open, and how it smiles: -1 to 1. */
  open?: number
  smile?: number
  /** Brows: -1 cross, 1 worried. Left out: it has none. */
  brow?: number
  /** A number of its own: which one of many it is. */
  seed?: number
  /** Other colours than its own. */
  paints?: readonly (RGB | undefined)[]
}

/** The first corner of a figure says in its stuff which one it is; what is kept or falls through a hole adds 50 and 100 (draw/kept.ts). */
export const MARK = 1000
/** Corners a bone takes. */
export const CORNERS = 9
/** So long are the arms of the cross that stands for a bone: as long as the figure is large, so that whoever measures the corners knows how much room it takes. */
export const armOf = (it: Figure): number => it.reach * 0.6

const none: RGB = [0, 0, 0]
const paintsOf = new WeakMap<Figure, readonly RGB[]>()
/** Its colours, those it was made with where nobody says anything else. */
export function coloursOf(it: Figure, other?: Mien['paints']): readonly RGB[] {
  let own = paintsOf.get(it)
  if (!own) paintsOf.set(it, own = it.colours.map((c) => hex(it.paints[c]!)))
  return other ? own.map((c, i) => other[i] ?? c) : own
}

/** Puts a figure into the picture: each bone where it is now, whole frames; left out it is not there, and nothing of it. */
export function show<B extends string, P extends string>(s: Sink, it: Figure<B, P>, bones: Partial<Readonly<Record<B, Frame>>>, mien: Mien = {}): void {
  const own = it as unknown as Figure, k = armOf(own), all = coloursOf(own, mien.paints)
  const [left, up] = mien.gaze ?? [0, 0]
  // Nine corners have nine colours to say it with.
  const says: RGB[] = [[mien.shut ?? 0, mien.wide ?? 0, mien.open ?? 0], [left, up, mien.smile ?? 0], [mien.brow ?? 9, mien.seed ?? 0, 0], ...all]
  s.room(it.names.length * CORNERS)
  const root = bones[it.names[0]!]!.o
  it.names.forEach((name, i) => {
    const f = bones[name], at = f?.o ?? root
    const c = (j: number): RGB => (i ? none : says[j] ?? none)
    const put = (axis: V3 | undefined, j: number): void => {
      const [x, y, z] = axis ? mul(axis, k) : none
      s.corner(at[0] + x, at[1] + y, at[2] + z, 0, 1, 0, c(j), i || j ? 0 : -MARK * (it.n + 1))
      s.corner(at[0] - x, at[1] - y, at[2] - z, 0, 1, 0, c(j + 1), 0)
      s.corner(at[0] - x, at[1] - y, at[2] - z, 0, 1, 0, c(j + 2), 0)
    }
    put(f?.x, 0)
    put(f?.y, 3)
    put(f?.z, 6)
  })
}

/**
 * The three frames of a limb: from `from` to `to`, its elbow pushed towards `elbow`. It leaves the body towards the elbow and comes to the hand from there; `across` is any
 * direction that is not along it.
 */
export function bow(from: V3, elbow: V3, to: V3, across: V3 = [0, 0, 1]): [Frame, Frame, Frame] {
  const frame = (o: V3, way: V3): Frame => {
    const y = len(way) > 1e-4 ? unit(way) : [0, -1, 0] as const
    let x = cross(y, across)
    if (len(x) < 1e-3) x = cross(y, [1, 0, 0])
    x = unit(x)
    return { o, x, y, z: cross(x, y) }
  }
  return [frame(from, sub(elbow, from)), frame(elbow, sub(to, from)), frame(to, sub(to, elbow))]
}
/** Where an elbow is that has to be somewhere between two points: in the middle, `by` metres that way. */
export const elbowOf = (a: V3, b: V3, way: V3, by: number): V3 => add(mul(add(a, b), 0.5), len(way) ? unit(way) : [0, 0, 0], by)
