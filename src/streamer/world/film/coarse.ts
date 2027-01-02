import { add, box, cross, dot, FLOATS, Sink, stamp, sub, unit, WORLD } from '../../deadwatch/ending/mesh'
import { fleshed, outlineOf } from '../cast/craft/flesh'
import { hero } from '../hero'
import { framesOf } from '../hero/bones'
import { drawCarried } from '../isle/pocket'
import { cornersOf, STRIDE } from '../land/blocks'
import { lens } from '../land/lens'
import { himself } from '../land/stage'
import { frameOf } from '../ride/cars'
import { eachLoose } from '../ride/loose'
import { cheeseOf } from '../ride/skid'
import { closest } from '../solid/near'
import type { Eye, Game, Prop, State, V3, World } from '../types'

// A picture before it is painted: so many cells across and down, and in each how far away is what one sees there. What the rules call solid is not what fills a
// picture: a duck in a shopping cart, a ruler, the back of a grandstand, a sheet of paper. This looks at the triangles themselves.

const COLS = 96, ROWS = 54

/** Triangles that lie together, and a ball round them. `each`: so many numbers from one corner to the next, if not FLOATS. */
export interface Chunk { data: Float32Array; from: number; to: number; o: V3; r: number; each?: number; /** It is built, and makes way for him where the painter does that (draw/strip.ts). */ built?: boolean }

export function chunk(data: Float32Array, from: number, to: number): Chunk {
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]
  for (let i = from; i < to; i += FLOATS) for (let k = 0; k < 3; k++) {
    const x = data[i + k]!
    if (x < low[k]!) low[k] = x
    if (x > high[k]!) high[k] = x
  }
  return { data, from, to, o: [0, 1, 2].map((k) => (low[k]! + high[k]!) / 2) as unknown as V3, r: Math.hypot(...[0, 1, 2].map((k) => high[k]! - low[k]!)) / 2 }
}

const parts = new Map<string, Sink>()
export function partOf(prop: Pick<Prop, 'id' | 'draw' | 'far'>): Sink {
  let p = parts.get(prop.id)
  if (!p) {
    ;(prop.far ?? prop.draw)((p = new Sink()))
    parts.set(prop.id, (p = fleshed(p, 'outline')))
  }
  return p
}
/** What stands in a sink from there on, if there is a figure of the workshop in it: to the sink that is only a cross for each bone, without a surface (cast/craft), and here it is what it looks like. */
export function flesh(sink: Sink, from: number): Chunk | null {
  const own: Sink = Object.assign(Object.create(Sink.prototype) as Sink, { data: sink.data.subarray(from, sink.n), n: sink.n - from }), plain = fleshed(own, 'outline')
  return plain === own ? null : chunk(plain.data, 0, plain.n)
}
const frame = (f: Float32Array, i: number): { o: V3; x: V3; y: V3; z: V3 } => {
  const v = (k: number): V3 => [f[i + k]!, f[i + k + 1]!, f[i + k + 2]!]
  return { o: v(0), x: v(3), y: v(6), z: v(9) }
}

/** The houses alone, all there are. */
export const wholes = (w: World): Chunk[] => w.blocks.map(({ low, high, n, packed }) => (
  { data: cornersOf({ packed }), from: 0, to: n * STRIDE, each: STRIDE, o: [0, 1, 2].map((k) => (low[k]! + high[k]!) / 2) as unknown as V3, r: Math.hypot(high[0] - low[0], high[1] - low[1], high[2] - low[2]) / 2 }))
const one = new Sink()
/** All that stands still within so many metres of a point: the houses, and everything there are copies of. `made`: those one had before. */
export function stands(w: World, at: V3, far: number, made: Map<string, Chunk>): Chunk[] {
  const out = wholes(w).filter(({ o, r }) => Math.hypot(o[0] - at[0], o[2] - at[2]) - r < far)
  for (const [j, { prop, at: f, n }] of w.copies.entries()) for (let i = 0; i < n * 15; i += 15) {
    if (Math.hypot(f[i]! - at[0], f[i + 2]! - at[2]) > far) continue
    const key = `${j} ${i}`
    let c = made.get(key)
    if (!c) {
      one.clear()
      stamp(one, partOf(prop), frame(f, i))
      made.set(key, (c = chunk(one.data.slice(0, one.n), 0, one.n)))
    }
    if (c.r > 0.4) out.push(c)
  }
  return out
}

/** Metres from him within which a thing of which there are very many counts. */
const NEAR = 32
/** And who else: nobody farther away stands before the lens. */
const FAR = 75
/** And all that moves or lies about, as it is in this state. The triangles are the sink's: they are there until it is written into again. `away`: who was so far from him a moment
 * ago that he need not be asked again; whoever is found to be so far is added. */
export function moves(w: World, game: Game<any> | null, s: State, eye: Eye, sink: Sink, away: Set<string>): Chunk[] {
  sink.clear()
  const others: Chunk[] = []
  const shot = lens(eye, 1920, 1080), ends = [0], done = (): void => void (sink.n > ends.at(-1)! && ends.push(sink.n))
  const him = s.fall?.him.at ?? s.ride.at, gap = ({ o, r }: Chunk): number => Math.hypot(o[0] - him[0], o[2] - him[2]) - r
  for (const a of w.actors) {
    const me = s.cast[a.id]
    // As the painter asks it (land/stage.ts). `at` is only his home: a beetle and his ball go right round the mountain.
    if (me === undefined || away.has(a.id) || Math.hypot(a.at[0] - him[0], a.at[2] - him[2]) > (a.seen ?? a.wakes ?? 120) + 60) continue
    const from = sink.n
    a.draw(me, sink, s, shot, w)
    if (sink.n > from) {
      const far = gap(chunk(sink.data, from, sink.n))
      const figure = far > FAR ? null : flesh(sink, from)
      if (figure) others.push(figure)
      if (figure || far > FAR) sink.n = from
      if (far > FAR * 2) away.add(a.id)
    }
    done()
    for (const herd of a.herds?.(me) ?? []) for (let k = 0, long = herd.it.names.length * 12; k < herd.n; k++) {
      if (Math.hypot(herd.at[k * long]! - him[0], herd.at[k * long + 1]! - him[1], herd.at[k * long + 2]! - him[2]) > NEAR) continue
      outlineOf(sink, herd, k)
      done()
    }
    for (const { prop, at, n } of a.copies?.(me) ?? []) for (let i = 0; i < n * 12; i += 12) {
      if (Math.hypot(at[i]! - him[0], at[i + 1]! - him[1], at[i + 2]! - him[2]) > NEAR) continue
      stamp(sink, partOf(prop), frame(at, i))
      done()
    }
  }
  eachLoose(w, s, (kind, f) => {
    if (Math.max(...kind.half) < 0.3 || Math.hypot(f.o[0] - him[0], f.o[1] - him[1], f.o[2] - him[2]) > NEAR) return
    stamp(sink, partOf(kind), f)
    done()
  })
  game?.draw?.(s.game, sink, s, w, shot)
  done()
  // Whoever runs after him because of a hat: an ox is wider than he is.
  drawCarried(sink, s, shot)
  const run = flesh(sink, ends.at(-1)!)
  if (run) others.push(run), (sink.n = ends.at(-1)!)
  done()
  return [...others, ...ends.slice(1).map((to, i) => chunk(sink.data, ends[i]!, to))]
}
/** His cheese, while it goes its own way: it too can lie before him. */
export function wheelOf(s: State): Chunk | null {
  if (!s.fall) return null
  const own = new Sink()
  box(own, { ...WORLD, o: cheeseOf(s, s.fall).at }, [0.75, 0.75, 0.75], [1, 1, 1])
  return chunk(own.data, 0, own.n)
}
/** How far his face is turned to whoever looks from there: 1 he looks right at him, 0 one sees it from the side, and below that the back of his head. He himself turns round to an eye, so each has to be asked.
 * 1 too where he sits in something and is not drawn by his bones. */
export function faces(w: World, s: State, eye: Eye, sink: Sink): number {
  sink.clear()
  // As a copy: his head turns no faster than a head does (hero/springs.ts), and he has not looked at the one before this one.
  hero(sink, { ...s }, w, lens(eye, 1920, 1080))
  const head = framesOf(sink)?.[0]
  return head ? dot(unit(head.x), unit(sub(eye.at, head.o))) : 1
}
/** He, for the time being: as high as from his soles to the top of his last hat, and so wide; `under` metres of it, what he rides, are wider. */
export interface Slab { foot: V3; top: V3; half: number; under: number }
const board = new Float32Array(FLOATS * 12)
function slab(eye: Eye, { foot, top, half, under }: Slab): Chunk {
  const y = sub(top, foot), long = Math.hypot(...y) || 1, to = unit(sub(eye.at, foot))
  const side = unit(cross(long > 0.01 ? y : [0, 1, 0], to))
  const at = (h: number, x: number): V3 => [0, 1, 2].map((k) => foot[k]! + (y[k]! / long) * h + side[k]! * x) as unknown as V3
  let n = 0
  for (const [a, b, r] of [[0, Math.min(long, under), Math.max(half, under / 2)], [0, long, half]] as const) for (const [h, x] of [[a, -r], [a, r], [b, r], [a, -r], [b, r], [b, -r]] as const) board.set(at(h, x), n), (n += FLOATS)
  return chunk(board, 0, n)
}

/** How high he reaches over the road with all that is on his car: suitcases, books, an ox. He himself is bones (hero/rig.ts) and not in the sink; where there is no roof he sits
 * on top of it. */
export function highOf(w: World, game: Game<any> | null, s: State, sink: Sink): number {
  const { ride } = s
  if (ride.kind !== 'car') return 0
  sink.clear()
  const f = frameOf(ride), shot = lens({ at: add(f.o, [8, 4, 8]), aim: f.o, up: [0, 1, 0], wide: 0.8 }, 1920, 1080)
  if (game?.hero) game.hero(s.game, sink, s, w, shot)
  else himself(sink, w, s, shot)
  let high = 0
  for (let i = 0; i < sink.n; i += FLOATS) {
    const d: V3 = [sink.data[i]! - f.o[0], sink.data[i + 1]! - f.o[1], sink.data[i + 2]! - f.o[2]]
    high = Math.max(high, dot(d, f.y))
  }
  return high + (ride.model === 'family' ? 0.2 : 1.5)
}

// ---- the picture

/** One over how far away it is, for each cell; 0 is nothing. */
type Cells = Float32Array
const world: Cells = new Float32Array(COLS * ROWS), him: Cells = new Float32Array(COLS * ROWS)
const p = new Float64Array(12)

/** `whose`: and which of them that is, by its number. `gone`: a point of what is built that is left out. */
function fill(cells: Cells, eye: Eye, shape: number, chunks: readonly Chunk[], whose?: Int32Array, gone?: (p: V3) => boolean): void {
  cells.fill(0)
  let number = -1, asks = false
  const back = unit(sub(eye.at, eye.aim)), right = unit(cross(eye.up, back)), up = cross(back, right)
  const ty = Math.tan(eye.wide / 2), tx = ty * shape, [ox, oy, oz] = eye.at
  const kx = COLS / 2 / tx, ky = ROWS / 2 / ty
  const three = (i: number, j: number, k: number): void => {
    // Each a cell across, a cell down, and one over how far.
    const ax = COLS / 2 + (p[i]! / p[i + 2]!) * kx, ay = ROWS / 2 - (p[i + 1]! / p[i + 2]!) * ky, az = 1 / p[i + 2]!
    const bx = COLS / 2 + (p[j]! / p[j + 2]!) * kx, by = ROWS / 2 - (p[j + 1]! / p[j + 2]!) * ky, bz = 1 / p[j + 2]!
    const cx = COLS / 2 + (p[k]! / p[k + 2]!) * kx, cy = ROWS / 2 - (p[k + 1]! / p[k + 2]!) * ky, cz = 1 / p[k + 2]!
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), x1 = Math.min(COLS - 1, Math.floor(Math.max(ax, bx, cx) - 0.5))
    const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), y1 = Math.min(ROWS - 1, Math.floor(Math.max(ay, by, cy) - 0.5))
    if (x0 > x1 || y0 > y1) return
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
    if (Math.abs(area) < 1e-9) return
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const [u, v] = [x + 0.5, y + 0.5]
      const b = ((u - ax) * (cy - ay) - (v - ay) * (cx - ax)) / area, c = ((bx - ax) * (v - ay) - (by - ay) * (u - ax)) / area
      if (b < 0 || c < 0 || b + c > 1) continue
      const z = az + (bz - az) * b + (cz - az) * c, at = y * COLS + x
      if (z <= cells[at]!) continue
      if (asks) {
        const f = 1 / z, r = ((u - COLS / 2) / kx) * f, h = ((ROWS / 2 - v) / ky) * f
        if (gone!([0, 1, 2].map((k) => eye.at[k]! + right[k]! * r + up[k]! * h - back[k]! * f) as unknown as V3)) continue
      }
      cells[at] = z
      if (whose) whose[at] = number
    }
  }
  for (const { data: d, from, to, o, r, each = FLOATS, built } of chunks) {
    number++
    asks = !!gone && !!built
    const [cx, cy, cz] = [o[0] - ox, o[1] - oy, o[2] - oz]
    const deep = -(cx * back[0] + cy * back[1] + cz * back[2])
    if (deep + r < NEAREST) continue
    if (Math.abs(cx * right[0] + cy * right[1] + cz * right[2]) - r * Math.hypot(1, tx) > deep * tx || Math.abs(cx * up[0] + cy * up[1] + cz * up[2]) - r * Math.hypot(1, ty) > deep * ty) continue
    for (let i = from; i < to; i += each * 3) {
      let behind = 0
      for (let k = 0; k < 3; k++) {
        const j = i + k * each, x = d[j]! - ox, y = d[j + 1]! - oy, z = d[j + 2]! - oz
        p[k * 3] = x * right[0] + y * right[1] + z * right[2]
        p[k * 3 + 1] = x * up[0] + y * up[1] + z * up[2]
        p[k * 3 + 2] = -(x * back[0] + y * back[1] + z * back[2])
        if (p[k * 3 + 2]! < NEAREST) behind++
      }
      if (behind === 3) continue
      if (behind) cut(three)
      else three(0, 3, 6)
    }
  }
}
const NEAREST = 0.3
const q = new Float64Array(9)
/** Of a triangle that reaches past the eye only what is before it. */
function cut(three: (i: number, j: number, k: number) => void): void {
  q.set(p.subarray(0, 9))
  let n = 0
  for (let a = 0; a < 9; a += 3) {
    const b = (a + 3) % 9, [za, zb] = [q[a + 2]!, q[b + 2]!]
    if (za >= NEAREST) p.set(q.subarray(a, a + 3), n), (n += 3)
    if (za >= NEAREST !== zb >= NEAREST) {
      const u = (NEAREST - za) / (zb - za)
      for (let k = 0; k < 3; k++) p[n + k] = q[a + k]! + (q[b + k]! - q[a + k]!) * u
      n += 3
    }
  }
  three(0, 3, 6)
  if (n === 12) three(0, 6, 9)
}

/** He is so thick, to the lens: what is nearer than that is before him. */
const THICK = 1.1
export interface Seen {
  /** How much of him one does not see, 0 to 1; 1 if he is not in it at all. */
  hid: number
  /** How much of the picture is right before the lens: nearer than two thirds of the way to him. */
  near: number
  /** How much of what is higher than his feet is no farther than he is by half: a wall beside him, a crowd. */
  full: number
  /** How much of the picture he is. */
  large: number
}
/** What he is like in a picture of these. */
export function seen(eye: Eye, chunks: readonly Chunk[], him_: Slab, shape = 16 / 9): Seen {
  const his = slab(eye, him_)
  fill(world, eye, shape, chunks)
  fill(him, eye, shape, [his])
  const far = Math.max(NEAREST, dot(sub(his.o, eye.at), unit(sub(eye.aim, eye.at))))
  let [all, hid, near, over, full, feet] = [0, 0, 0, 0, 0, -1]
  for (let i = 0; i < him.length; i++) if (him[i]) (all++), (feet = Math.max(feet, Math.floor(i / COLS)))
  for (let i = 0; i < world.length; i++) {
    const z = world[i] ? 1 / world[i]! : Infinity
    if (him[i] && z < 1 / him[i]! - THICK) hid++
    if (z < far * 0.66) near++
    if (i >= feet * COLS) continue
    over++
    if (z < far * 1.5 && !him[i]) full++
  }
  return { hid: all ? hid / all : 1, near: near / world.length, full: over ? full / over : 0, large: all / him.length }
}
const whose = new Int32Array(COLS * ROWS)
/** Of each of these, by its number: what part of him it hides, and what part of the picture it takes, nearer than two thirds of the way to him, on his `left` and on his `right`. What is no higher there
 * than his foot hides nothing: that is the floor he rolls on. `circle`: and what part of a circle of `r` metres round his head; and `cut`, what part of the picture is missing of something of which there is still something to be seen. */
export function whoCovers(eye: Eye, chunks: readonly Chunk[], him_: Slab, shape: number, gone?: (p: V3) => boolean, circle?: { o: V3; r: number }): { hid: Map<number, number>; near: Map<number, { left: number; right: number }>; round: Map<number, number>; cut: Map<number, number> } {
  const his = slab(eye, him_), hid = new Map<number, number>(), near = new Map<number, { left: number; right: number }>(), round = new Map<number, number>(), cut = new Map<number, number>()
  const back = unit(sub(eye.at, eye.aim)), right = unit(cross(eye.up, back)), up = cross(back, right), ty = Math.tan(eye.wide / 2), tx = ty * shape, to = sub(his.o, eye.at)
  const far = Math.max(NEAREST, -dot(to, back)), floor = him_.foot[1] + 0.6, middle = dot(to, right) / far / tx
  /** One looks there at a point that is higher than his foot. */
  const over = (i: number, z: number): boolean => eye.at[1] + z * (right[1] * (((i % COLS) + 0.5) / (COLS / 2) - 1) * tx + up[1] * (1 - (Math.floor(i / COLS) + 0.5) / (ROWS / 2)) * ty - back[1]) >= floor
  if (circle && gone) {
    fill(world, eye, shape, chunks, whose)
    for (let i = 0; i < world.length; i++) if (world[i] && over(i, 1 / world[i]!)) cut.set(whose[i]!, (cut.get(whose[i]!) ?? 0) + 1 / world.length)
  }
  fill(world, eye, shape, chunks, whose, gone)
  fill(him, eye, shape, [his])
  let all = 0
  for (let i = 0; i < world.length; i++) {
    if (him[i]) all++
    if (!world[i]) continue
    const z = 1 / world[i]!, a = ((i % COLS) + 0.5) / (COLS / 2) - 1, who = whose[i]!
    if (him[i] && z < 1 / him[i]! - THICK) hid.set(who, (hid.get(who) ?? 0) + 1)
    if (z > far * 0.66 || !over(i, z)) continue
    let n = near.get(who)
    if (!n) near.set(who, (n = { left: 0, right: 0 }))
    n[a < middle ? 'left' : 'right'] += 1 / world.length
  }
  for (const [i, n] of hid) hid.set(i, n / all)
  if (circle) {
    const left = new Map<number, number>(), d = sub(circle.o, eye.at), deep = -dot(d, back), x = dot(d, right) / deep / tx, y = dot(d, up) / deep / ty, [rx, ry] = [circle.r / deep / tx, circle.r / deep / ty]
    let of = 0
    for (let i = 0; i < world.length; i++) {
      if (world[i] && cut.has(whose[i]!)) left.set(whose[i]!, (left.get(whose[i]!) ?? 0) + 1 / world.length)
      const a = ((i % COLS) + 0.5) / (COLS / 2) - 1, b = 1 - (Math.floor(i / COLS) + 0.5) / (ROWS / 2)
      if (deep < NEAREST || Math.hypot((a - x) / rx, (b - y) / ry) > 1) continue
      of++
      if (world[i] && 1 / world[i]! < deep - THICK) round.set(whose[i]!, (round.get(whose[i]!) ?? 0) + 1)
    }
    for (const [i, n] of round) round.set(i, n / of)
    for (const [i, n] of cut) { const rest = left.get(i) ?? 0; if (rest > 0.002 && n - rest > 0.002) cut.set(i, n - rest); else cut.delete(i) }
  }
  return { hid, near, round, cut }
}
/** So much farther away than what is beside it, in metres and as a part of how far off that is, and there is an edge between the two; and what is so many metres beyond him is soft in every picture, and no bar behind his head. */
const EDGE = { more: 0.7, part: 0.1, deep: 17 } as const
/** What has a hard edge in a small picture round his head (`eye` looks at that and is no wider): how long those edges are, 1 from side to side or from top to bottom, and which of these has most of them, by its number. `far`: how far off he is. */
export function edges(eye: Eye, shape: number, chunks: readonly Chunk[], far: number, gone?: (p: V3) => boolean): { long: number; i: number } {
  fill(world, eye, shape, chunks, whose, gone)
  const by = new Map<number, number>()
  const between = (a: number, b: number, much: number): void => {
    const [za, zb] = [world[a] ? 1 / world[a]! : Infinity, world[b] ? 1 / world[b]! : Infinity], near = Math.min(za, zb)
    if (near < far + EDGE.deep && Math.max(za, zb) - near > EDGE.more + EDGE.part * near) { const i = whose[za < zb ? a : b]!; by.set(i, (by.get(i) ?? 0) + much) }
  }
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const i = y * COLS + x; if (x + 1 < COLS) between(i, i + 1, 1 / ROWS); if (y + 1 < ROWS) between(i, i + COLS, 1 / COLS) }
  const [i, most] = [...by].sort((a, b) => b[1] - a[1])[0] ?? [-1, 0]
  return { long: most ? [...by.values()].reduce((a, b) => a + b, 0) : 0, i }
}
/** How near to a point the nearest triangle of these comes, and which of them it is. Not what lies under it, as the floor does: steeper down than that one does not look. `ahead`: and only what is not beside that way or behind it. */
export function nearest(p: V3, chunks: readonly Chunk[], reach: number, ahead?: V3): { far: number; i: number } {
  let [best, which] = [reach, -1]
  const t = new Float32Array(9)
  for (const [i, { data: d, from, to, o, r, each = FLOATS }] of chunks.entries()) {
    if (Math.hypot(...sub(o, p)) - r > best) continue
    for (let j = from; j < to; j += each * 3) {
      for (let k = 0; k < 9; k++) t[k] = d[j + Math.floor(k / 3) * each + (k % 3)]!
      const hit = closest(t, 0, p, best, 0)
      if (hit && Math.asin(Math.max(-1, Math.min(1, (p[1] - hit.at[1]) / (Math.hypot(...sub(p, hit.at)) || 1)))) < 0.9 && (!ahead || dot(ahead, sub(hit.at, p)) > 0.3 * Math.hypot(...sub(hit.at, p)))) [best, which] = [Math.hypot(...sub(p, hit.at)), i]
    }
  }
  return { far: best, i: which }
}
/** Who of those who move is in a picture, in so much of it from the top down: with any corner of his, for a car up in the sky is no larger than that, and one looks at it all the same. */
export function whoIn(w: World, s: State, eye: Eye, shape: number, rows: number): string[] {
  const sink = new Sink(), shot = lens(eye, 1080 * shape, 1080)
  return w.actors.filter((a) => {
    const me = s.cast[a.id]
    if (me === undefined) return false
    sink.clear()
    a.draw(me, sink, s, shot, w)
    const { data, from, to } = flesh(sink, 0) ?? { data: sink.data, from: 0, to: sink.n }
    for (let i = from; i < to; i += FLOATS * 3) {
      const p = shot.see([data[i]!, data[i + 1]!, data[i + 2]!])
      if (p && p.x > 0 && p.x < shot.w && p.y > 0 && p.y < rows * shot.h) return true
    }
    return false
  }).map((a) => a.id)
}
/** How much of so much of a picture, from the top down, is filled with these. */
export function filled(eye: Eye, chunks: readonly Chunk[], shape: number, rows = 1): number {
  fill(world, eye, shape, chunks)
  const to = Math.round(rows * ROWS) * COLS
  let n = 0
  for (let i = 0; i < to; i++) if (world[i]) n++
  return n / to
}
