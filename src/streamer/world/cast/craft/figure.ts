// A figure: skins of clay, wool, plush or wire on a few bones, some colours, and a face where it has one. See README.md beside this.
//
//   const FROG = figure({ id: 'frog', bones: { body: [0, 0, 0], head: [0.4, 1, 0] }, paints: { skin: 0x55aa33, belly: 0xeeeeaa }, skins: [...] })
//   show(sink, FROG, { body: f, head: at(f, [0.4, 1, 0], yaw) }, { shut: 0.3 })
//
// It goes through the sink as the mouse does (hero/bones.ts): nine corners a bone, of triangles without a surface. So whatever is done to a picture of corners (kept, stamped,
// squashed, pressed flat, carried off by the arrow) is done to it as well, and the painter finds it there (draw/troupe.ts).
import { add, cross, dot, FLOATS, hex, len, mul, sub, unit, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { AT, bead, bend, creased, fold, Heap, hold, limb, melt, NUMBERS, settled, Shape, slab, sprout, sweep, turn, vanes, warp, type Coat, type Flat, type Folds, type Hair, type Vane, type Lump, type Mesh, type Sheet } from './clay'
import { COATED, leaves, plant, type Leaf, type Planted } from './plant'

/**
 * What a skin is made of. `rubber` soft, matt and a little see-through at its edges; `hard` moulded plastic, porcelain, enamel; `knit` stitches; `plush` worn velvet; `felt` cloth
 * without a thread to be seen; `yarn` a thread; `wire` metal; `eye` is drawn on a ball (`bead`); `dark` a hole; `soap` a bubble; `beech` wood off a lathe, painted, and
 * bare where `worn` is less than nothing; `blown` garden plastic, hollow and so thin that the sun comes through; `sheen` felt with a piece of changeable silk let in where its band is,
 * from its second paint to its third as one walks round it.
 * The second row came with the odd ones (draw/oddstuff.ts): `cotton` wool that light goes through, `glaze` fired clay, `jelly` out of a mould, `tinplate` what toys are printed on, `ply` a
 * painted board, `paper` that has been crumpled. From `cloth` on they came with the hats (draw/stuffs.ts), and their pattern lies on them as the figure stands.
 * The last row is grown and not made, and there only on the alp (draw/coats.ts): `hide` short hair that lies flat, `coat` long soft fur, `feather`, `down`; `flesh` bare and wet skin: a nose, a comb; `hoof` whatever
 * is of horn: hoof, beak, claw; `eyeball` an eye one can see oneself in.
 * From `pelt` on they are the skins of those who live on the alp (draw/grown.ts), and are there only in its style: a coat of hair, skin that is wet, the house of a snail, quills, feathers,
 * the wing cases of a beetle, a wing one sees the sun through, an eye that is all pupil.
 * `plumage` is that of a small bird, whose feathers one sees and does not count (draw/alp/plumage.ts).
 */
export const STUFFS = ['rubber', 'hard', 'knit', 'plush', 'felt', 'yarn', 'wire', 'eye', 'dark', 'soap', 'beech', 'blown', 'sheen',
  'cotton', 'glaze', 'jelly', 'tinplate', 'ply', 'paper',
  'cloth', 'silk', 'leather', 'card', 'foil', 'wood', 'tin', 'iron', 'straw', 'cake', 'gel', 'cheese', 'mache', 'clay', 'stone', 'mirror', 'glass', 'water',
  // The hats of the alp (draw/alp/finery.ts): only the alp's own program knows them.
  'petal', 'greens', 'nut', 'mushroom', 'berry', 'silver', 'brass', 'cork', 'scale', 'shelled', 'felted', 'hatfeather', 'rind', 'fluff',
  // The small ones who live there (draw/grown.ts).
  'pelt', 'wetskin', 'conch', 'quill', 'plume', 'chitin', 'wing', 'pearl', 'slug', 'cornea', 'plumage',
  // The great ones who live there (draw/coats.ts): from `hide` on to the end, so nothing comes after them.
  'hide', 'coat', 'feather', 'down', 'flesh', 'hoof', 'eyeball'] as const
export type Stuff = typeof STUFFS[number]

/** Half an eye of a flamingo as it stands in a garden: whoever else is `blown` has ridges and feathers as much larger as its eyes are. */
export const FLAMINGO_EYE = 0.135

type Of<T> = T | ((p: V3) => number)
/** One skin. One of `lumps`, `limb`, `line`, `lathe`, `sheet`, `bead`, `vanes` and `folds` says what shape it has. */
export interface Skin<B extends string = string, P extends string = string> {
  stuff: Stuff
  /** Its colour; where `patch` is less than nothing the second one, and where `band` is the third. */
  paint: P | readonly [P, P?, P?]
  /** The bone that holds it, or whatever of it says nothing else. */
  bone?: B
  /** Another bone holds it too, by so much of it, 0 to 1, from place to place: a lathe that bends. Lumps do that by themselves. */
  also?: { bone: B; by: (p: V3) => number }
  /** It is there twice: once more on the other side (z), on the bones whose names end in L instead of R. */
  pair?: boolean
  lumps?: readonly Lump<B>[]
  /** What grows on its lumps, one layer over the other. */
  grows?: readonly Planted[]
  /** `hide` and `coat` where nothing is planted: the way its strands run. */
  lies?: (p: V3) => V3
  /** Or leaf by leaf, set by hand: the feathers of a wing, lashes. */
  leaves?: readonly Leaf[]
  /** How far its lumps run into each other, in metres. */
  soft?: number
  /** Added to how far one is from the skin: dents and folds. */
  rough?: (p: V3) => number
  /** Of its lumps only that is left where this is less than nothing: metres to a cut, for what no lump can cut. */
  carve?: (p: V3) => number
  /** For what has no lumps and bends all the same (a board, a strip), between more than two bones: the two that hold a point of it, and how much of it the second one has. */
  hold?: (p: V3) => readonly [B, B, number]
  /** From the first bone past the second to the third, `long` when it is straight (`bow`). */
  limb?: { bones: readonly [B, B, B]; long: number; r: (t: number) => number; /** It goes on where another one ends, or it is a tube one looks into. */ flush?: boolean }
  /** `wide`: so many times as wide as high, for a line in the plane of x and y. `flat`: a strip and no wire: the way its width goes, half of it as long as that. */
  line?: Flat & { path: (t: number) => V3; r: number | ((t: number) => number); steps: number; closed?: boolean; sides?: number }
  /** `every`: its sides are a multiple of that in each net, for whatever has so many corners. `arc`: only from there to there, in radians: a gore of a cap. */
  lathe?: { at: V3; axis: V3; rows: readonly (readonly [high: number, r: number])[]; sides?: number; every?: number; arc?: readonly [from: number, to: number] }
  /** Cut out, with clean edges however coarse the net is: whatever is thin. */
  sheet?: Sheet
  /** An `eye` has lids of its first paint, and is white, or of its second. */
  bead?: { at: V3; r: V3 | number; out: V3 }
  /** Little faces with sharp edges between them, for paper: its seam is the nearest fold, and `worn` a number of its own for each face. */
  folds?: Folds
  /** Flight feathers, each a vane with a shaft. */
  vanes?: readonly Vane[]
  /** Bent after it was made: a brim turned up, a dent, folds. Its marks and its pattern go with it. */
  warp?: (p: V3) => V3
  /** Metres to a line on it: a seam, the ridge of a mould, a groove. On one side of it more than nothing, on the other less. */
  seam?: (p: V3) => number
  patch?: (p: V3) => number
  band?: (p: V3) => number
  /** How worn it is there, 0 to 1; less than nothing: `hard` does not shine, `wood` was never painted, along `rubber` tyres have been. `cotton`: how near the light in it is. */
  worn?: Of<number>
  /** What its stitches or the grain of its wood run round: a point of the axis, upright. Left out: the middle of its first lump. */
  round?: V3
  /** And which way that axis goes, when not upright. */
  up?: V3
  /** How wide a stitch of `knit` is where it is widest, or a thread of `yarn`, in metres. */
  gauge?: number
  /** `yarn` in lumps is combed along that axis; wound round it with this. */
  wound?: boolean
  /** Its net is so many times as wide as the figure's. */
  cell?: number
  /** Made by itself, in a space of its own where others would be in its way: only what was made on the same table lies in its shade. */
  table?: string
  /** What grows out of it: hair, quills, feathers. From lumps, lathes, lines and limbs alike. */
  hair?: Hair
  /** It is not always there: it throws no shade on the others. */
  aside?: boolean
  /** It does not bend with the others (`Plan.bends`): a brim that is turned up as high as the crown begins. */
  stiff?: boolean
  /** Only near by: `1` not in the coarsest, `2` only in the finest. */
  near?: 1 | 2
}
/** Where its eyes are, if they are painted on a skin of rubber or wood: on both sides of `at`, `out` the way they look (radians round), `size` metres across. */
export interface Face {
  at: V3; out: number; size: number; tall: number
  /** Its eyes are not painted on: they are there (beads, buttons), and only the rouge under them is. */
  real?: boolean
  /** They are two dots of ink, and nothing round them. */
  dots?: boolean
  /** A mouth, sewn onto a knitted skin or painted on rubber and wood: its middle, and half its width. */
  mouth?: { at: V3; wide: number }
}

export interface Plan<B extends string, P extends string> {
  id: string
  /** Where each joint is as it was made. The first bone is the one the figure stands on: by its axes the painter knows how large it is, so it is always there, and with all its length. */
  bones: Readonly<Record<B, V3>>
  /** Colours as one mixes them: at most ten, and six for a figure of one bone. */
  paints: Readonly<Record<P, number>>
  skins: readonly Skin<NoInfer<B>, NoInfer<P>>[]
  /** For whoever comes in hundreds: the same in a hundred triangles, for those far away and for the shadows. Of lines and lathes, with as many steps and sides as they say. */
  afar?: readonly Skin<NoInfer<B>, NoInfer<P>>[]
  face?: Face
  /** How wide its net is near by, in metres. */
  cell: number
  /** Half its size round its first bone, as far as anything of it can reach: what is out of sight is not drawn. */
  reach: number
  /** Its folds are dark from so many times the usual distance on (default 1, made for somebody of two metres): for whoever is as small as a bee, or all of him is a fold. */
  folds?: number
  /** One sees through it: it throws no shadow. */
  clear?: boolean
  /** Somebody wears it, or holds it: it is drawn right after him, and is out of the way when he is (draw/troupe.ts). */
  worn?: boolean
  /** So many times wider than others' its meshes may be in the picture before it gets its finer net: what is turned and cut out is round in a coarse one too. */
  easy?: number
  /** Within so many metres it is in its finest net, however small the picture is, and keeps that as long as one sees it; and it gets its nets before anybody else. For who comes so near in the first minute that one counts the feathers. */
  close?: number
  /** Its fur is there from so many times as far on as the size of its meshes asks for: the coarsest net has none, and who is first seen from forty metres was a smooth peg there. The finest net comes no sooner for it. */
  soon?: number
  /** Its folds are so many times as deep as a toy's of four metres, and so far one looks for what shades them. */
  deep?: number
  /** One rides on him, or comes to see him: he does not go out of the picture where he stands before the mouse (draw/way.ts). A cat had been gone as soon as somebody sat on her. */
  stays?: boolean
  /** He lives on the alp, and nobody makes him anywhere else. */
  alp?: boolean
  /** Whatever is on its first bone goes over to its second between those two heights: something soft that bends. */
  bends?: readonly [from: number, to: number]
}
export interface Figure<B extends string = string, P extends string = string> extends Plan<B, P> {
  n: number
  names: readonly B[]
  colours: readonly P[]
  /** Its three nets, the coarsest first, and after them the one of `afar`, each made when somebody asks; `sculpt` does it bit by bit. */
  meshes: (Mesh | undefined)[]
}

/** Every figure there is, by its number. */
export const FIGURES: Figure[] = []
export const MOST_PAINTS = 10

export function figure<const B extends string, const P extends string>(plan: Plan<B, P>): Figure<B, P> {
  const names = Object.keys(plan.bones) as B[], colours = Object.keys(plan.paints) as P[]
  const room = Math.min(MOST_PAINTS, names.length * CORNERS - SAID)
  if (colours.length > room) throw new Error(`${plan.id} has more than ${room} colours`)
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
    ...s, pair: false, bone: bone(s.bone), seam: at(s.seam), lies: s.lies && ((p: V3) => flip(s.lies!(flip(p)))), patch: at(s.patch), band: at(s.band), rough: at(s.rough), carve: at(s.carve), worn: typeof s.worn === 'function' ? at(s.worn) : s.worn, round: s.round && flip(s.round),
    hold: s.hold && ((p) => { const [a, b, w] = s.hold!(flip(p)); return [bone(a), bone(b), w] }),
    lumps: s.lumps?.map((l) => ({ ...l, at: flip(l.at), to: l.to && flip(l.to), bone: bone(l.bone), turn: l.turn && [-l.turn[0], -(l.turn[1] ?? 0), l.turn[2] ?? 0] as const })),
    limb: s.limb && { ...s.limb, bones: s.limb.bones.map(bone) as unknown as readonly [B, B, B] },
    grows: s.grows?.map((g) => ({
      ...g, way: (p: V3, n: V3) => flip(g.way(flip(p), flip(n))), where: g.where && ((p: V3, n: V3) => g.where!(flip(p), flip(n))),
      ...Object.fromEntries((['long', 'wide', 'lift', 'curl'] as const).map((k) => { const v = g[k]; return [k, typeof v === 'function' ? (p: V3) => v(flip(p)) : v] })),
    } as Planted)),
    leaves: s.leaves?.map((l) => { const { path, out } = l; return { ...l, path: (t: number) => flip(path(t)), out: typeof out === 'function' ? (t: number) => flip(out(t)) : flip(out) } }),
    line: s.line && { ...s.line, path: (t) => flip(s.line!.path(t)), flat: s.line.flat && ((t) => flip(s.line!.flat!(t))) },
    lathe: s.lathe && { ...s.lathe, at: flip(s.lathe.at), axis: flip(s.lathe.axis) },
    sheet: s.sheet && { ...s.sheet, at: flip(s.sheet.at), out: flip(s.sheet.out), up: s.sheet.up && flip(s.sheet.up), outline: s.sheet.outline.map(([x, y]) => [-x, y] as const).reverse() },
    bead: s.bead && { ...s.bead, at: flip(s.bead.at), out: flip(s.bead.out) },
    vanes: s.vanes?.map((v) => ({ ...v, at: flip(v.at), to: flip(v.to), up: flip(v.up) })),
    hair: s.hair && { ...s.hair, way: (p, n) => flip(s.hair!.way(flip(p), flip(n))), dense: at(s.hair.dense), long: typeof s.hair.long === 'function' ? at(s.hair.long)! : s.hair.long, stands: typeof s.hair.stands === 'function' ? at(s.hair.stands) : s.hair.stands },
    warp: s.warp && ((p) => flip(s.warp!(flip(p)))), also: s.also && { bone: bone(s.also.bone), by: at(s.also.by)! },
  }
}

/** Metres between two corners of a net, near by, further away and far away. */
export const COARSER = [3.4, 1.75, 1, 1] as const
/** The number of the net made of `afar`. */
export const AFAR = 3

/** Makes the net of a figure, bit by bit. `level` 0 is the coarsest, 2 the finest, `AFAR` that of its `afar`. */
export function* sculpt(it: Figure, level: number): Generator<void, Mesh> {
  if (it.meshes[level]) return it.meshes[level]!
  const heap = new Heap(), shapes = new Map<string, Shape[]>(), made: { table: string; from: number; to: number; stiff?: boolean }[] = [], hairy: { hair: Hair; from: number; till: number }[] = []
  const boneOf = (name: string): number => {
    const n = it.names.indexOf(name)
    if (n < 0) throw new Error(`${it.id} has no bone ${name}`)
    return n
  }
  const sides = (n: number): number => Math.max(level === AFAR ? 3 : 4, Math.round(n * [0.34, 0.6, 1, 1][level]!))
  for (const one of ((level === AFAR && it.afar) || it.skins).flatMap((s) => (s.pair ? [s, other(s)] : [s]))) {
    const own = one.bone ?? it.names[0]!
    const shape = one.lumps && new Shape(one.lumps, one.soft ?? 0.1, (b) => boneOf(b ?? own), one.rough, one.carve)
    // What is too small to be made still throws its shade.
    const { table = '' } = one, from = heap.n, first = heap.ix.length
    if (!shapes.has(table)) shapes.set(table, [])
    if (shape && !one.aside && one.stuff !== 'yarn') shapes.get(table)!.push(shape)
    if (one.near && level < one.near) continue
    const paints = (typeof one.paint === 'string' ? [one.paint] : one.paint).map((p) => (p ? it.colours.indexOf(p) : 0))
    const middle = one.round ?? one.lumps?.[0]?.at ?? [0, 0, 0]
    const { worn = 0, gauge = one.stuff === 'yarn' ? 0.05 : 0.075 } = one
    const y = unit(one.up ?? [0, 1, 0]), x = unit(cross(y, Math.abs(y[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1])), z = cross(x, y)
    // As many stitches as go round it where it is widest.
    const widest = one.limb ? Math.max(...[0, 0.3, 0.6, 1].map(one.limb.r)) : shape ? Math.max(...shape.room().map((p) => Math.max(Math.abs(p[0] - middle[0]), Math.abs(p[2] - middle[2])))) : 1
    const stitches = one.wound ? -gauge : Math.max(8, Math.round((Math.PI * 2 * widest) / gauge)) + gauge
    const coat: Coat = {
      stuff: STUFFS.indexOf(one.stuff), paints: paints[0]! + 16 * (paints[1] ?? paints[0]!) + 256 * (paints[2] ?? paints[0]!),
      wrap: (p) => (one.up ? [dot(sub(p, middle), x), dot(sub(p, middle), y), dot(sub(p, middle), z)] : [p[0] - middle[0], p[1], p[2] - middle[2]]),
      marks: (p) => [one.patch?.(p) ?? 9, one.seam?.(p) ?? 9, one.band?.(p) ?? 9, one.stuff === 'knit' || (one.stuff === 'yarn' && shape) ? stitches : typeof worn === 'function' ? worn(p) : worn],
    }
    const grows = shape && level !== AFAR ? one.grows?.filter((g) => !g.near || level >= g.near) ?? [] : []
    if (shape) yield* melt(heap, shape, it.cell * (one.cell ?? 1) * COARSER[level]!, grows.length ? { ...coat, marks: (p) => { const m = [...coat.marks(p)]; m[1] = COATED; return m } } : coat, one.grows?.[0]?.way)
    for (const g of grows) yield* plant(heap, shape!, g, level, coat)
    if (one.leaves) leaves(heap, one.leaves, level, boneOf(own), coat)
    if (one.limb) limb(heap, one.limb.bones.map(boneOf) as unknown as readonly [number, number, number], one.limb.long, one.limb.r, [4, 9, 18, 4][level]!, sides(18), coat, one.limb.flush)
    if (one.line) {
      const { path, r, steps, closed } = one.line
      sweep(heap, path, typeof r === 'number' ? () => r : r, level === AFAR ? steps : Math.max(2, Math.round(steps * [0.4, 0.7, 1][level]!)), sides(one.line.sides ?? 7), boneOf(own), coat, closed, one.line)
    }
    if (one.lathe) {
      const { at, axis, rows, every = 1, arc } = one.lathe
      turn(heap, at, axis, rows, Math.max(1, Math.round(sides(one.lathe.sides ?? 20) / every)) * every, boneOf(own), coat, arc)
    }
    if (one.sheet) slab(heap, level || one.sheet.outline.length < 13 ? one.sheet : { ...one.sheet, outline: one.sheet.outline.filter((_, i) => i % 2 === 0) }, boneOf(own), coat, one.sheet.bulge || one.warp || one.hold ? 0 : level < 2 ? 2 : 1)
    if (one.bead) bead(heap, one.bead.at, typeof one.bead.r === 'number' ? [one.bead.r, one.bead.r, one.bead.r] : one.bead.r, one.bead.out, sides(22), boneOf(own), coat)
    if (one.vanes) vanes(heap, one.vanes, boneOf(own), coat, level)
    if (one.folds) creased(heap, one.folds, boneOf(own), coat)
    if (one.lies) for (let i = from; i < heap.n; i += NUMBERS) heap.data.set(unit(one.lies([heap.data[i]!, heap.data[i + 1]!, heap.data[i + 2]!])), i + AT.wrap)
    const { also } = one, held = one.hold ?? (also && ((p: V3) => [own, also.bone, also.by(p)] as const))
    if (held) hold(heap, from, (p) => { const [a, b, w] = held(p); return [boneOf(a), boneOf(b), w] })
    if (one.warp) warp(heap.data, from, heap.n, one.warp)
    made.push({ table, from, to: heap.n, stiff: one.stiff })
    if (one.hair && level < AFAR && level > (one.hair.sheer ? 1 : 0)) hairy.push({ hair: one.hair, from: first, till: heap.ix.length })
    yield
  }
  for (const { table, from, to } of made) yield* fold(heap.data, from, to, shapes.get(table)!, it.deep, it.folds)
  for (const { hair, from, till } of hairy) yield* sprout(heap, from, till, hair, level)
  // Not `from`: that goes through the list one by one, and for the 300,000 of an ox it had taken 15 ms.
  const mesh: Mesh = { data: heap.data.slice(0, heap.n), ix: new Uint32Array(heap.ix) }
  if (it.deep) yield
  if (it.bends) for (const { from, to, stiff } of made) if (!stiff) bend(mesh.data, from, to, ...it.bends)
  settled(mesh.data)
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
  /** How bright the light in it is, 0 to 1 and beyond: `cotton` lets it through where it is `worn`. */
  lit?: number
  /** The same of whoever has lamps for eyes, 0 to 1 (`blown`). */
  lamp?: number
  /** Other colours than its own. */
  paints?: readonly (RGB | undefined)[]
}

/** The first corner of a figure says in its stuff which one it is; what is kept or falls through a hole adds 50 and 100 (draw/kept.ts). */
export const MARK = 1000
/** Corners a bone takes; and how many of them say what the face does, before the colours come. */
export const CORNERS = 9, SAID = 3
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
  // Every corner has a colour to say it with.
  const says: RGB[] = [[mien.shut ?? 0, mien.wide ?? 0, mien.open ?? 0], [left, up, mien.smile ?? 0], [mien.brow ?? 9, mien.seed ?? 0, mien.lamp ?? mien.lit ?? 0], ...all]
  s.room(it.names.length * CORNERS)
  const root = bones[it.names[0]!]!.o, d = s.data
  let i = s.n, said = 0
  for (const name of it.names) {
    const f = bones[name], o = f?.o ?? root
    for (let a = 0; a < 3; a++) {
      const axis = f ? (a ? (a > 1 ? f.z : f.y) : f.x) : none, x = axis[0] * k, y = axis[1] * k, z = axis[2] * k
      // One end of the axis, and twice the other: a triangle without a surface.
      for (let c = 0; c < 3; c++, i += FLOATS) {
        const w = c ? -1 : 1, say = says[said++] ?? none
        d[i] = o[0] + x * w; d[i + 1] = o[1] + y * w; d[i + 2] = o[2] + z * w
        d[i + 3] = 0; d[i + 4] = 1; d[i + 5] = 0
        d[i + 6] = say[0]; d[i + 7] = say[1]; d[i + 8] = say[2]
        d[i + 9] = 0
      }
    }
  }
  d[s.n + FLOATS - 1] = -MARK * (it.n + 1)
  s.n = i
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
