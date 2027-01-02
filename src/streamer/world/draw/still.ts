// What stands still: blocks of the map, each uploaded once, and the copies of props, of which only a short list of who
// is in the picture goes to the graphics card each frame.
import { FLOATS, Sink, type RGB, type V3 } from '../../deadwatch/ending/mesh'
import { room, ROOM } from '../ride/careye'
import { STRIDE } from '../land/blocks'
import { ALP } from '../alp/stuff'
import { STUFF, type Block, type Copies, type LooseKind, type MapDef, type Quat, type State, type World } from '../types'
import { familyOf, NO_COPY, REST, WOODS } from './alp/families'
import { misses, sees, seesBox, type Falls, type Planes } from './eye'
import type { Begin } from './goes'
import type { Hides } from './hidden'
import { bindTexture, corners, grid, openTexture, pack, PACKED, token, welded, type GL, type Pass } from './gpu'
import { lean, sparse } from './lean'
import { MOST_PLACES } from './light'
import { joined, placed, type Writing } from './reading'
import { shaped, type Shape, type Shaped, type Tips } from './shapes'
import { spare } from './spare'
import { GOING, HOUSE, whoseIs, type Goings, type Whose } from './way'

/** Metres a thing is still drawn at for each metre of its size. */
export const SEEN = 95

/** How much of everything a picture wants: its plain versions so much nearer, and things only up to such a part of the way at which they are still seen. `grain`: corners closer together
 * than so many metres are one for it, and than so many for each metre they are away. `blurs`: from so many metres on it is out of focus, and the plain ones will do from half as far.
 * `leaner`: for a weaker machine on the alp: 1 to 3. Then copies have such grains too, there is a coarser one for what is very far, and all of them are made at once and not when there is time for it. */
export interface Much { plain: number; seen: number; grain?: readonly [metres: number, each: number]; blurs?: number; leaner?: number; /** A pixel has one sample: what goes thin is there in some of the pictures and not in others (steady.ts). */ holes?: boolean; /** Each way of drawing there is once, also those nothing in this picture asks for. */ tries?: boolean }
/** Only a part of it: one of so many (turns.ts). */
export interface Part { i: number; of: number }
/** As it lies in the shadow round him; and for a shadow far away, for the light from above and what the grass asks, and for a puddle. */
export const NEARBY: Much = { plain: 0.4, seen: 1 }, FAR: Much = { plain: 0.12, seen: 0.6, grain: [0.1, 0] }, OVER: Much = { plain: 0.3, seen: 0.6, grain: [0.3, 0] }, PLAINER: Much = { plain: 0.2, seen: 0.6, grain: [0, 0.006] }
/** What stands there once lies on shelves of so many corners, many blocks on each and in the order of the list: a place is drawn with a call or two, and not with one for each of its blocks. */
const SHELF = 1 << 18
/** Such grains there are, in metres, those after the second only for a weaker machine. A block is made in each of them when somebody first looks at it from so far away, unless that would leave most of its triangles. */
const GRAINS = [0.1, 0.3, 0.1, 0.3, 0.5, 0.8, 1.6] as const, MOST = 0.8
/** So many of them are those of the best picture. In the others each corner stays on its own surface (lean.ts), and of a heap of thin things one of so many is left. */
const USUAL = 2, EVERY = [1, 1, 1, 1, 2, 4, 7] as const
/** Those of a copy, in metres of the thing as it was drawn. */
const FINER = [0.03, 0.08, 0.2, 0.5] as const, EVERY_ = [2, 3, 5, 8] as const
/** So many steps of leanness a shape of a copy has: none, and FINER. */
const LEAN = FINER.length + 1
/** So few of a kind are laid down one by one for a weaker machine, where they stand, and from so many metres on drawn from there, all of one place with one call: most things on the alp are there once, and each was a call of
 * its own. Nearer than that they may be in his way, if they are not farther than he is, and go by themselves (way.ts). */
const ONCE = 8, APART = 18
/** And so large all of a kind may be, in triangles, that are laid down there as they are, where nothing of them can be left out. */
const WHOLE = 5600
/** So many triangles of a copy's net a step of leanness has to save in a picture, or those that are at it are drawn with the finer ones: a call of its own costs more. */
const WORTH = 800
/** The same corners where a copy stands: its frame in numbers `f` on, sized, and its tint. */
function set(packed: Uint8Array, d: Float32Array, f: number): Uint8Array {
  const out = packed.slice(), at = new Float32Array(out.buffer), side = new Int8Array(out.buffer)
  const put = (to: Float32Array | Int8Array, i: number, x: number, y: number, z: number, o: number, k: number): void => { for (let a = 0; a < 3; a++) to[i + a] = k * (o * d[f + a]! + x * d[f + 3 + a]! + y * d[f + 6 + a]! + z * d[f + 9 + a]!) }
  const size = Math.hypot(d[f + 6]!, d[f + 7]!, d[f + 8]!) || 1
  for (let i = 0; i < out.length; i += PACKED) {
    put(at, i / 4, at[i / 4]!, at[i / 4 + 1]!, at[i / 4 + 2]!, 1, 1)
    put(side, i + 12, side[i + 12]!, side[i + 13]!, side[i + 14]!, 0, 1 / size)
    for (let a = 0; a < 3; a++) out[i + 16 + a] = Math.min(255, out[i + 16 + a]! * d[f + 12 + a]!)
  }
  return out
}
/** As if it were so far away: on a weaker machine nothing within three wheels of him gives up a corner, and behind that it begins by and by. The grain of the log he lies down beside had gone in steps, and its light in patches (2027-01-02). */
const OWN = [18, 40] as const
const away_ = (far: number): number => Math.min(1, Math.max(0, (far - OWN[0]) / (OWN[1] - OWN[0]))), beyond = (far: number): number => far * away_(far)
/** Milliseconds of a picture that go into them on a weaker machine, for as long as one is missed: it has no moment to spare, and needs them most of all. */
const AT_ONCE = 4
/** Such a part of its surface a thing has to keep: of wire netting whose corners become one there is soon only a fifth, and what is left is torn. */
const LEFT = 0.8
/** Whoever lies farther than so many metres from where he lay has not gone there; and smaller than so many points nobody asks. */
const LEAPS = 3, LEAST = 2.5
/** Square metres of triangles, STRIDE numbers a corner. */
function surface(at: Float32Array): number {
  let all = 0
  for (let i = 0; i < at.length; i += STRIDE * 3) {
    const j = i + STRIDE, k = j + STRIDE, ux = at[j]! - at[i]!, uy = at[j + 1]! - at[i + 1]!, uz = at[j + 2]! - at[i + 2]!, vx = at[k]! - at[i]!, vy = at[k + 1]! - at[i + 1]!, vz = at[k + 2]! - at[i + 2]!
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx
    all += Math.sqrt(x * x + y * y + z * z) / 2
  }
  return all
}
/** Whether a corner is of a skin in which no gap may open (lean.ts). */
const isSkin = (packed: Uint8Array, k: number): boolean => { const of = packed[k * PACKED + 19]!; return of === ALP.snow || of === ALP.ice }
/** What is left of corners as the card has them (PACKED bytes each, three to a triangle) when those closer together than `grain` are one, and of thin things one of `every`; `weak`: for a weaker machine, each on its own surface; null if that is most of them, or if it is not the same thing any more (`whole`). */
export function leaned(packed: Uint8Array, grain: number, every: number, weak: boolean, whole = 0): Uint8Array | null {
  const at = new Float32Array(packed.buffer, packed.byteOffset, packed.byteLength / 4), n = packed.length / PACKED
  const where = (k: number, a: number): number => at[k * STRIDE + a]!, side = new Int8Array(packed.buffer, packed.byteOffset), cloth = weak ? (k: number): boolean => isSkin(packed, k) : undefined, less = lean(n, where, Uint32Array.from({ length: n }, (_, k) => k), grain, undefined, weak ? (k, a) => side[k * PACKED + 12 + a]! / 127 : undefined, cloth), { lies, whose, thick } = less
  const broad = every > 1 ? new Float32Array((whose.length - thick) * 9) : null
  const left = broad ? sparse(less, every, where, (t, c, ...p) => broad.set(p, ((t - thick) * 3 + c) * 3)) : whose.length
  if (left * 3 > n * MOST) return null
  // What else a corner knows it keeps: which way it looks, its colour, and where on its board it is.
  const out = new Uint8Array(left * 3 * PACKED), places = new Float32Array(out.buffer)
  for (let c = 0; c < left * 3; c++) {
    const own = (whose[Math.floor(c / 3)]! * 3 + (c % 3)) * PACKED
    out.set(packed.subarray(own, own + PACKED), c * PACKED)
    for (let a = 0; a < 3; a++) places[c * STRIDE + a] = broad && c >= thick * 3 ? broad[(c - thick * 3) * 3 + a]! : at[lies[c]! * STRIDE + a]!
  }
  return whole && surface(places) < whole * LEFT ? null : out
}

export interface Counted { triangles: number; calls: number }

/** Triangles as they are packed, family by family (alp/families.ts), in each in the order they had; and from which corner on each of them lies, one number more than there are families with the rest. */
function byFamily(data: Uint8Array): readonly [data: Uint8Array, from: Uint32Array] {
  const step = PACKED * 3, from = new Uint32Array(REST + 2), of = (at: number): number => familyOf[data[at + 19]!]!
  for (let at = 0; at < data.length; at += step) from[of(at) + 1]! += 3
  for (let f = 0; f <= REST; f++) from[f + 1]! += from[f]!
  if (!data.length || from.some((c, f) => f <= REST && from[f + 1]! - c === data.length / PACKED)) return [data, from]
  const out = new Uint8Array(data.length), next = from.slice()
  for (let at = 0; at < data.length; at += step) {
    const f = of(at)
    out.set(data.subarray(at, at + step), next[f]! * PACKED)
    next[f]! += 3
  }
  return [out, from]
}

/** What of a net lies together: `many` pieces, family by family, each with the corner it begins at (one more at the end) and the box round it, six numbers; and from which piece on each family is. */
interface Pieces { many: number; at: Uint32Array; box: Float32Array; of: Uint32Array }
/** So many triangles are in a piece at the most; of a net of fewer than twice that all is one. And so few are never one by themselves. */
const PIECE = 320, LITTLE = 24
/**
 * A block is 24 metres wide, and of most of them only a corner is in the picture: at the rocks the card had worked out 22,000 triangles of one block four times over for the 900 that were (2027-01-01). Whoever builds something draws one thing after the other, so what comes one after the other lies side by side: a piece is a stretch of that, and
 * ends where the next triangle is somewhere else. Nothing is put into another order: where something lies a finger's breadth over something else, as lime on a wall, the one that is drawn first is seen from far off.
 */
function inPieces(data: Uint8Array, from: Uint32Array): Pieces | null {
  const n = data.length / PACKED / 3, W = STRIDE * 3
  if (n < PIECE * 2) return null
  const p = new Float32Array(data.buffer, data.byteOffset, data.byteLength / 4), low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]
  for (let a = 0; a < 3; a++) for (let c = a; c < n * W; c += STRIDE) { const v = p[c]!; if (v < low[a]!) low[a] = v; if (v > high[a]!) high[a] = v }
  // As large as it would be if all of them were as large and lay side by side on a skin.
  const wide = (Math.max(high[0]! - low[0]!, high[1]! - low[1]!, high[2]! - low[2]!) * 1.5) / Math.sqrt(n / PIECE)
  const at: number[] = [], box: number[] = [], of = new Uint32Array(REST + 2)
  for (let f = 0; f <= REST; f++) {
    let many = PIECE, b = 0
    for (let t = from[f]! / 3; t < from[f + 1]! / 3; t++) {
      // The box with this one in it. (Number by number: there are two million of them.)
      const goes = many < PIECE
      let x0 = goes ? box[b]! : Infinity, y0 = goes ? box[b + 1]! : Infinity, z0 = goes ? box[b + 2]! : Infinity, x1 = goes ? box[b + 3]! : -Infinity, y1 = goes ? box[b + 4]! : -Infinity, z1 = goes ? box[b + 5]! : -Infinity
      const o = t * W, u0 = Math.min(p[o]!, p[o + STRIDE]!, p[o + STRIDE * 2]!), v0 = Math.min(p[o + 1]!, p[o + STRIDE + 1]!, p[o + STRIDE * 2 + 1]!), w0 = Math.min(p[o + 2]!, p[o + STRIDE + 2]!, p[o + STRIDE * 2 + 2]!), u1 = Math.max(p[o]!, p[o + STRIDE]!, p[o + STRIDE * 2]!), v1 = Math.max(p[o + 1]!, p[o + STRIDE + 1]!, p[o + STRIDE * 2 + 1]!), w1 = Math.max(p[o + 2]!, p[o + STRIDE + 2]!, p[o + STRIDE * 2 + 2]!)
      const more = Math.max(Math.max(x1, u1) - Math.min(x0, u0), Math.max(y1, v1) - Math.min(y0, v0), Math.max(z1, w1) - Math.min(z0, w0))
      if (many >= PIECE || (many >= LITTLE && more > wide && more > 1.01 * Math.max(x1 - x0, y1 - y0, z1 - z0))) {
        b = box.length
        at.push(t * 3)
        x0 = u0; y0 = v0; z0 = w0; x1 = u1; y1 = v1; z1 = w1; many = 0
      } else {
        x0 = Math.min(x0, u0); y0 = Math.min(y0, v0); z0 = Math.min(z0, w0)
        x1 = Math.max(x1, u1); y1 = Math.max(y1, v1); z1 = Math.max(z1, w1)
      }
      many++
      box[b] = x0; box[b + 1] = y0; box[b + 2] = z0; box[b + 3] = x1; box[b + 4] = y1; box[b + 5] = z1
    }
    of[f + 1] = at.length
  }
  return { many: at.length, at: Uint32Array.from([...at, n * 3]), box: Float32Array.from(box, (v, i) => v + (i % 6 < 3 ? -SWELLS : SWELLS)), of }
}
/** The same triangles with the stalks of a heap of hay square by square, behind the rest of their family: whoever throws hay does not throw it in order. Only a stalk may go elsewhere in the list: it lies on nothing so closely that it would matter which of them is drawn first. */
function heaped(data: Uint8Array, from: Uint32Array): Uint8Array {
  const step = PACKED * 3, f = familyOf[ALP.stalk]!, a = from[f]! / 3, b = from[f + 1]! / 3, stalks: number[] = []
  for (let t = a; t < b; t++) if (data[t * step + 19] === ALP.stalk) stalks.push(t)
  if (stalks.length < PIECE * 4) return data
  const p = new Float32Array(data.buffer, data.byteOffset, data.byteLength / 4), W = STRIDE * 3, low = [0, 1, 2].map((k) => stalks.reduce((m, t) => Math.min(m, p[t * W + k]!), Infinity)), high = [0, 1, 2].map((k) => stalks.reduce((m, t) => Math.max(m, p[t * W + k]!), -Infinity))
  const size = Math.max(...high.map((h, k) => h - low[k]!)) / (stalks.length / PIECE) ** 0.42 || 1, [nx, nz] = [0, 2].map((k) => Math.floor((high[k]! - low[k]!) / size) + 1) as [number, number], squares = new Map<number, number[]>()
  for (const t of stalks) {
    const [x, y, z] = [0, 1, 2].map((k) => Math.floor((p[t * W + k]! - low[k]!) / size)) as [number, number, number], key = (y * nz + z) * nx + x, own = squares.get(key)
    if (own) own.push(t)
    else squares.set(key, [t])
  }
  const out = data.slice()
  let to = a
  const put = (t: number): void => { out.set(data.subarray(t * step, t * step + step), to++ * step) }
  for (let t = a; t < b; t++) if (data[t * step + 19] !== ALP.stalk) put(t)
  for (const own of squares.values()) own.forEach(put)
  return out
}
/** Metres that what stands there once may move (surface.ts: a plant in the wind, a board that swells). */
const SWELLS = 0.3

/** Who is thin goes with the rest, for only that knows how to, but for what is of the wood (alp/families.ts): which program draws what of him, from which family to which. */
const GONE_WITH = [[REST, 0, WOODS], [WOODS, WOODS, WOODS + 1], [REST, WOODS + 1, REST + 1]] as const
/** What goes thin right before the lens (shade.ts, atLens): from so much of the way to him on. */
const LEAFY: ReadonlySet<number> = new Set<number>([STUFF.leaves, STUFF.cloth, ALP.grown]), CLEAR: ReadonlySet<number> = new Set<number>([ALP.ice]), LENS = 0.85
/** Of so many corners of triangles one is left, at the most, where each lies on the card once (welded): on the alp it is 0.3. What has more of them gets a shelf of its own. */
const ONES = 0.45
/** Corners and the triangles they make, behind those that lie on that shelf already. Its `vao` is the one that is bound. */
function put(gl: GL, on: { vbo: WebGLBuffer; used: number; named: number }, data: Uint8Array, ix: Uint32Array): void {
  gl.bindBuffer(gl.ARRAY_BUFFER, on.vbo)
  gl.bufferSubData(gl.ARRAY_BUFFER, on.used * PACKED, data)
  if (on.used) for (let i = 0; i < ix.length; i++) ix[i]! += on.used
  gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, on.named * 4, ix)
  on.used += data.length / PACKED
  on.named += ix.length
}

/** Whose ground it is on, what stands there once, as the list of a family's copies says it: one number, read where theirs are read (surface.ts, BOTH), or a card would make that program ready a second time for the other kind. */
const grounds = (gl: GL): WebGLBuffer => {
  const b = gl.createBuffer()!
  gl.bindBuffer(gl.ARRAY_BUFFER, b)
  gl.bufferData(gl.ARRAY_BUFFER, Uint32Array.from({ length: MOST_PLACES + 1 }, (_, i) => NO_COPY + i), gl.STATIC_DRAW)
  return b
}
/** That one of them, for the net that is bound. */
function onGround(gl: GL, list: WebGLBuffer, place: number): void {
  gl.bindBuffer(gl.ARRAY_BUFFER, list)
  gl.vertexAttribIPointer(4, 1, gl.UNSIGNED_INT, 4, (place + 1) * 4)
}

/** All the triangles of the map that are there once. `apart`: each block family by family, to be drawn so. */
export function blocks(gl: GL, list: readonly Block[], apart = false) {
  const found: Writing[] = []
  let said: { n: number; all: Writing[] } = { n: 0, all: [] }
  /** `first`, `count`: what of it is drawn next, `runs` pieces: from which byte of `ibo`, how many corners. `used` of `room` corners lie in it, and `named` of `names` times one of them is named for a triangle. */
  interface Shelf { /** What lies on it: 0 is what the best picture has, else the nets of one grain for a weaker machine, so that a place has a call or two also there. */ of: number; vao: WebGLVertexArrayObject; vbo: WebGLBuffer; ibo: WebGLBuffer; used: number; room: number; named: number; names: number; first: Int32Array; count: Int32Array; runs: number }
  /** `n` corners of a shelf, from corner `first` on, and where among them each family begins. */
  interface Made { on: Shelf; first: number; n: number; from: Uint32Array | null; pieces: Pieces | null }
  const shelves: Shelf[] = [], many = gl.getExtension('WEBGL_multi_draw'), whose_ = apart ? grounds(gl) : null
  /** Corners that are still to come for the first time. */
  let due = list.reduce((sum, { n }) => sum + n, 0)
  /** Whole, and in each of the grains. */
  const made: (Made | undefined)[][] = list.map(() => [])
  const lay = (own: Uint8Array, of = 0): Made => {
    const [sorted, from] = apart ? byFamily(own) : [own, null], pieces = from && inPieces(sorted, from), { data, ix } = welded(sorted, PACKED), n = ix.length, m = data.length / PACKED
    let on = shelves.filter((s) => s.of === of).at(-1)
    if (!on || on.named + n > on.names || on.used + m > on.room) {
      const names = Math.max(n, of ? SHELF / 4 : Math.min(SHELF, due || SHELF / 4))
      shelves.push((on = { of, vao: gl.createVertexArray()!, vbo: gl.createBuffer()!, ibo: gl.createBuffer()!, used: 0, room: Math.max(m, Math.ceil(names * ONES)), named: 0, names, first: new Int32Array(list.length), count: new Int32Array(list.length), runs: 0 }))
      gl.bindVertexArray(on.vao)
      gl.bindBuffer(gl.ARRAY_BUFFER, on.vbo)
      gl.bufferData(gl.ARRAY_BUFFER, on.room * PACKED, gl.STATIC_DRAW)
      corners(gl)
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, on.ibo)
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, on.names * 4, gl.STATIC_DRAW)
      if (whose_) {
        gl.enableVertexAttribArray(4)
        gl.vertexAttribDivisor(4, 1)
        onGround(gl, whose_, -1)
      }
    } else gl.bindVertexArray(on.vao)
    put(gl, on, data, ix)
    gl.bindVertexArray(null)
    return { on, first: on.named - n, n, from, pieces }
  }
  const make = (i: number): Made => {
    const { n, packed, says } = list[i]!
    due -= n
    found.push(...says)
    return (made[i]![0] = lay(packed))
  }
  const note = (on: Shelf, from: number, n: number): void => {
    const last = on.runs - 1
    if (last >= 0 && on.first[last]! + on.count[last]! * 4 === from * 4) on.count[last]! += n
    else {
      if (on.runs === on.first.length) for (const k of ['first', 'count'] as const) { const more = new Int32Array(on.runs * 2); more.set(on[k]); on[k] = more }
      on.first[on.runs] = from * 4
      on.count[on.runs++] = n
    }
  }
  /** What is in this picture, and whose ground it is on; and which of its pieces are, from which of these numbers on (-1: all of it). */
  const seen_: Made[] = [], on_: number[] = [], first_: number[] = []
  let there_ = new Uint8Array(4096), noted = 0
  /** Draws all that has been noted. */
  const flush = (cost: Counted, place = -1): void => {
    for (const s of shelves) if (s.runs) {
      gl.bindVertexArray(s.vao)
      if (whose_) onGround(gl, whose_, place)
      if (many) many.multiDrawElementsWEBGL(gl.TRIANGLES, s.count, 0, gl.UNSIGNED_INT, s.first, 0, s.runs)
      else for (let r = 0; r < s.runs; r++) gl.drawElements(gl.TRIANGLES, s.count[r]!, gl.UNSIGNED_INT, s.first[r]!)
      cost.calls += many ? 1 : s.runs
      s.runs = 0
    }
  }
  /** Which of them have snow or ice in them, asked once. Up to so many metres, and in their shadow, they give up hardly anything: what hangs in the lip of the ice has its root in there, and came through as soon as that sank by a hand (2027-01-02). */
  const SKIN = 110
  const skins: (boolean | undefined)[] = []
  const hasSkin = (i: number): boolean => {
    let has = skins[i]
    if (has === undefined) {
      const { packed } = list[i]!
      has = false
      for (let k = 0; k < packed.length / PACKED && !has; k += 3) has = isSkin(packed, k)
      skins[i] = has
    }
    return has
  }
  /** Those somebody would have liked to have: number of the block, times the grains there are, and which. */
  const wanted = new Set<number>()
  function* coarser(which: number): Generator<void> {
    wanted.delete(which)
    const i = Math.floor(which / GRAINS.length), grain = which % GRAINS.length
    if (made[i]![grain + 1]) return
    const out = leaned(list[i]!.packed, GRAINS[grain]!, EVERY[grain]!, grain >= USUAL)
    yield
    made[i]![grain + 1] = out ? lay(out, grain < USUAL ? 0 : grain) : made[i]![0] ?? make(i)
  }
  /** The next one in turn; for a weaker machine the heaviest first, for that is worth most. */
  let weak = false
  const more = spare(() => {
    let first = -1, most = 0
    for (const which of wanted) {
      if (!weak) return coarser(which)
      const { n } = list[Math.floor(which / GRAINS.length)]!
      if (n > most) [first, most] = [which, n]
    }
    return first < 0 ? null : coarser(first)
  })
  return {
    /** All that is written on them, as far as they are on the card. A name that goes on in the next square of the map is one. */
    says: (): readonly Writing[] => (said.n === found.length ? said : (said = { n: found.length, all: joined(found, 0.35) })).all,
    *load(): Generator<void> {
      for (let i = 0; i < list.length; i++) {
        made[i]![0] ?? make(i)
        yield
      }
    },
    /** One triangle, for a program that has nothing to draw yet (gpu.ts, `forNobody`): those of copies lie as these do. */
    token(): void { token(gl, shelves[0]?.vao) },
    /** All the coarser ones, for a machine that will want them: while it waits for its programs it has time for that. */
    *leaner(): Generator<void> {
      for (let i = 0; i < list.length; i++) for (let grain = USUAL; grain < GRAINS.length; grain++) yield* coarser(i * GRAINS.length + grain)
    },
    /** `dark`: for a shadow. `gone`: who is not there. `of`: makes the program of a family ready; without it everything goes with `p`. */
    draw(p: Pass, see: Planes, eye: V3, { seen, grain: [least, each] = [0, 0], leaner = 0 }: Much, cost: Counted, { dark = false, gone, part, of, zone, starts, hides, falls }: { falls?: Falls | null; hides?: Hides | null; dark?: boolean; gone?: readonly Block[]; part?: Part; of?: (family: number) => Pass; zone?: Zone; starts?: () => void } = {}) {
      seen_.length = on_.length = first_.length = noted = 0
      const low_: [number, number, number] = [0, 0, 0], high_: [number, number, number] = [0, 0, 0]
      weak = leaner > 0
      list.forEach((b, i) => {
        if (part && i % part.of !== part.i) return
        if ((b.flat && dark) || gone?.includes(b)) return
        if (zone) {
          // Nothing of it is nearer than that, or all of it: with pieces each of them is asked.
          if (zone.nearer ? !begins_(zone, eye, b.low, b.high) : !apart && begins_(zone, eye, b.low, b.high)) return
        }
        const dx = Math.max(b.low[0] - eye[0], 0, eye[0] - b.high[0]), dz = Math.max(b.low[2] - eye[2], 0, eye[2] - b.high[2])
        const away = dx * dx + dz * dz
        if (away > (b.seen * seen) ** 2 || !seesBox(see, b.low, b.high) || hides?.box(b.low, b.high) || (falls && missesBox(falls, b.low, b.high))) return
        const far = Math.sqrt(away), own = made[i]!
        let grain = Math.max(least, each * (leaner ? beyond(far) : far))
        if (leaner && grain > GRAINS[USUAL]! && (dark || far < SKIN) && hasSkin(i)) grain = GRAINS[USUAL]!
        // From here on they are those of this kind of picture.
        const own_ = leaner ? USUAL : 0
        let q = leaner ? GRAINS.length : USUAL
        while (q > own_ && GRAINS[q - 1]! > grain) q--
        if (q === own_) q = 0
        if (q && !own[q]) wanted.add(i * GRAINS.length + q - 1)
        while (q > own_ && !own[q]) q--
        if (q === own_) q = 0
        const it = own[q] ?? make(i), { pieces } = it
        let n = it.n, from = -1
        if (!pieces) { if (zone && begins_(zone, eye, b.low, b.high) !== zone.nearer) return } else {
          from = noted
          if (there_.length < noted + pieces.many) { const more = new Uint8Array((noted + pieces.many) * 2); more.set(there_); there_ = more }
          for (let k = 0, at = 0; k < pieces.many; k++, at += 6) {
            for (const a of [0, 1, 2] as const) { low_[a] = pieces.box[at + a]!; high_[a] = pieces.box[at + 3 + a]! }
            const is = (!zone || begins_(zone, eye, low_, high_) === zone.nearer) && seesBox(see, low_, high_) && !hides?.box(low_, high_) && !(falls && missesBox(falls, low_, high_))
            there_[noted++] = +is
            if (!is) n -= pieces.at[k + 1]! - pieces.at[k]!
          }
          if (!n) { noted = from; return }
        }
        seen_.push(it)
        on_.push(b.place)
        first_.push(from)
        cost.triangles += n / 3
      })
      if (seen_.length) starts?.()
      for (let f = of ? 0 : REST; f <= REST; f++) {
        let q: Pass | null = null, place = NaN
        for (let i = 0; i < seen_.length; i++) {
          const { on, first, n, from, pieces } = seen_[i]!, at = of && from ? from[f]! : 0, many = of && from ? from[f + 1]! - at : f === REST ? n : 0
          if (!many) continue
          q ??= of ? of(f) : p
          // A shadow does not ask whose ground it is on.
          if (!dark && on_[i] !== place) {
            flush(cost, whose(place))
            place = on_[i]!
            if (q.at('place')) gl.uniform1f(q.at('place'), whose(place))
          }
          const parts = first_[i]!
          if (!pieces || parts < 0) note(on, first + at, many)
          else for (let k = of ? pieces.of[f]! : 0, end = of ? pieces.of[f + 1]! : pieces.many; k < end; k++) if (there_[parts + k]) note(on, first + pieces.at[k]!, pieces.at[k + 1]! - pieces.at[k]!)
        }
        flush(cost, whose(place))
      }
      if (wanted.size) leaner ? more.now(AT_ONCE) : more.later()
    },
    dispose() {
      wanted.clear()
      gl.deleteBuffer(whose_)
      for (const { vao, vbo, ibo } of shelves) {
        gl.deleteVertexArray(vao)
        gl.deleteBuffer(vbo)
        gl.deleteBuffer(ibo)
      }
    },
  }
}

/** Texels a copy takes in the picture of frames, and copies in a row of it. */
const ROW = 256

/** A net of fewer corners: where it lies, and where in it each family begins. */
interface Leaner { vao: WebGLVertexArrayObject; first: number; n: number; from: Uint32Array | null }
interface Kind { prop: Copies['prop']; /** For each of its shapes, and each of FINER; null: that would leave most of it. Nothing yet: nobody has asked. */ leaner: (Leaner | null)[][] | null; /** The same for each of its copies where it stands, if there are only a few of them; before those as it is, if it is small. */ once: (Leaner | null)[][][] | null; airy: boolean; /** Wire: where it would go it only gets thinner. */ thins: boolean; hangs: boolean; whose: Whose; shapes: Shape[]; /** Where in each of its shapes each family begins; null: it is in no such order. */ each: (Uint32Array | null)[]; /** What lies together in each of its shapes, if it is a large one. */ parts: (Pieces | null)[]; /** Whether something of it goes thin before the lens. */ leafy: boolean; /** Of clear ice: always laid over the picture like glass. */ clear: boolean; from: number; n: number; r: number; middle: number; box: Shaped['box']; /** The box round all it is ever drawn with. */ bound: Shaped['box']; says: Writing[]; seen: number; stands: Stand[] }
/** Pieces of a net, each from such a byte on and so many corners long. */
interface Runs { first: number[]; count: number[] }
/** From so many triangles on a shape is cut into pieces; and where there are no more than so many of a kind, those are looked at one by one. */
const LARGE = 1200, FEW = 5
/** Whether they are, of a kind in one of its shapes: each picture and every part of one has to say the same, or a piece would be in none of them. */
const apiece = (k: Kind, q: number, leaner: number): boolean => !leaner && k.n <= FEW && !!k.parts[q]
const piece_: { mid: [number, number, number]; half: [number, number, number] } = { mid: [0, 0, 0], half: [0, 0, 0] }
/** Copies side by side, asked together whether anybody sees them: numbers `from` to `to`, the ball round all of them, and the largest one's size. */
interface Stand { from: number; to: number; x: number; y: number; z: number; r: number; largest: number }
/** Metres of a square in which they are asked together, and how many at the most. */
const YARD = 28, MANY = 24
const PLAINLY: RGB = [1, 1, 1]
/** Those with a name are numbered from there on, and no kind has more of them. */
const NAMED = 1e10, MOST_OF = 1e4
/** What several props are one thing under (Prop.one). */
const oneOf = (one: number, name: number): number => -(one * MOST_OF + name)
/** Nobody's ground is -1 to the shaders. */
const whose = (place: number) => (place < MOST_PLACES ? place : -1)

/** `dark`: for a shadow. `above`: for the light from above. `most`: only the first so many. `goes`: what stands before him goes (way.ts). `veil`: says before each kind whether it covers him or he is seen through it (paint.ts). */
/** Only what has something nearer to the eye than `upto` metres, along the way it looks (`nearer`), or only what has not: in the strips in which things make way for him (strip.ts) stands little of what there is, and the rest is
 * drawn once for all of them. */
export interface Zone { ahead: V3; upto: number; nearer: boolean }
const inZone = (z: Zone | undefined, dx: number, dy: number, dz: number, r: number): boolean => !z || (dx * z.ahead[0] + dy * z.ahead[1] + dz * z.ahead[2] - r < z.upto) === z.nearer
/** What is larger than so many metres is asked for with the box round it, turned as it is: in the ball round a roof lies all the house, and the far half of it had been drawn six times over as something that stands before him (2027-01-01). */
const BOXED = 2
/** So many times as far as its ball the corners of that box may lie from its middle, and a metre more. */
const CORNERS = 1.75
/** So much room is left round that for what the wind stirs: metres, and a part of its size. */
const STIRS = { metres: 0.3, part: 0.04 } as const
/** The box round all the corners in `mesh`, of something of size `r`. */
function boundOf({ data, n }: Sink, r: number): Shaped['box'] {
  const low: [number, number, number] = [Infinity, Infinity, Infinity], high: [number, number, number] = [-Infinity, -Infinity, -Infinity], room = STIRS.metres + STIRS.part * r
  for (let i = 0; i < n; i += FLOATS) for (const a of [0, 1, 2] as const) {
    low[a] = Math.min(low[a], data[i + a]!)
    high[a] = Math.max(high[a], data[i + a]!)
  }
  return { mid: [(low[0] + high[0]) / 2, (low[1] + high[1]) / 2, (low[2] + high[2]) / 2], half: [(high[0] - low[0]) / 2 + room, (high[1] - low[1]) / 2 + room, (high[2] - low[2]) / 2 + room] }
}
/** Such a box where a copy stands, whose frame is numbers `f` on: its middle, and its three halves as ways in the world. */
const turned = new Float64Array(12)
function turnedAt(frames: Float32Array, f: number, { mid, half }: Shaped['box']): void {
  for (let a = 0; a < 3; a++) {
    turned[a] = frames[f + a]! + frames[f + 3 + a]! * mid[0] + frames[f + 6 + a]! * mid[1] + frames[f + 9 + a]! * mid[2]
    for (let k = 0; k < 3; k++) turned[3 + k * 3 + a] = frames[f + 3 + k * 3 + a]! * half[k]!
  }
}
/** How far it goes from its middle along a way. */
const reaches = (x: number, y: number, z: number): number => Math.abs(x * turned[3]! + y * turned[4]! + z * turned[5]!) + Math.abs(x * turned[6]! + y * turned[7]! + z * turned[8]!) + Math.abs(x * turned[9]! + y * turned[10]! + z * turned[11]!)
function seesTurned(p: Planes): boolean {
  for (let i = 0; i < p.length; i += 4) if (p[i]! * turned[0]! + p[i + 1]! * turned[1]! + p[i + 2]! * turned[2]! + p[i + 3]! < -reaches(p[i]!, p[i + 1]!, p[i + 2]!)) return false
  return true
}
/** The box that lies straight round that one. */
const low_: [number, number, number] = [0, 0, 0], high_: [number, number, number] = [0, 0, 0]
function hidesTurned(hides: Hides): boolean {
  for (const a of [0, 1, 2] as const) {
    const r = Math.abs(turned[3 + a]!) + Math.abs(turned[6 + a]!) + Math.abs(turned[9 + a]!)
    low_[a] = turned[a]! - r
    high_[a] = turned[a]! + r
  }
  return hides.box(low_, high_)
}
/** Whether the shadow of such a box falls beside the picture. */
function missesBox(falls: Falls, low: V3, high: V3): boolean {
  const x = (high[0] - low[0]) / 2, y = (high[1] - low[1]) / 2, z = (high[2] - low[2]) / 2
  return misses(falls, low[0] + x, low[1] + y, low[2] + z, y, (a, b, c) => Math.abs(a) * x + Math.abs(b) * y + Math.abs(c) * z)
}
/** Whether the corner of a box that lies nearest along the way one looks is nearer than a zone goes. */
function begins_({ ahead, upto }: Zone, eye: V3, low: V3, high: V3): boolean {
  let least = 0
  for (const a of [0, 1, 2] as const) least += ahead[a] * ((ahead[a] > 0 ? low[a] : high[a]) - eye[a])
  return least < upto
}
/** The same of a ball, for whoever draws it himself. */
export const zoned = (z: Zone | undefined, eye: V3, mid: V3, r: number): boolean => inZone(z, mid[0] - eye[0], mid[1] - eye[1], mid[2] - eye[2], r)
export interface Drawing { /** Of a shadow: only what throws it into the picture. */ falls?: Falls | null; /** Who lies behind what the last pictures showed is left out (hidden.ts). */ hides?: Hides | null; zone?: Zone; /** Told before the first of it is drawn, if there is any. */ starts?: () => void; dark?: boolean; above?: boolean; most?: number; goes?: Goings; veil?: (covers: boolean) => void; part?: Part; /** Makes the program ready that draws what stands there once: with it go all those at once of which there are only a few. */ once?: () => Pass; /** And this one the one for copies, after that. */ begun?: () => void; /** Makes the program of a family ready that draws copies, or what stands there once; without it all go with `p`. Whoever goes from before him goes with the rest. */ of?: (family: number, once: boolean) => Pass; /** What fades is kept for the end and laid over the picture (`glass`): the how manieth part of it this is (strip.ts), and 0 is all of it. */ panes?: number }
/** So many copies of others there have been: each has a number of its own among all of them. */
let known = 0
/** Every prop once, and where its copies stand. `stays`: nobody ever moves one of them. */
export function copies(gl: GL, list: readonly Copies[], stays = false, axes?: MapDef['lays'], apart = false) {
  const all = list.reduce((sum, c) => sum + c.n, 0), own = known, away = new Float32Array(GOING * 2)
  known += all
  const rows = Math.max(1, Math.ceil(all / ROW))
  const frames = new Float32Array(ROW * rows * 16)
  // The middle and the size of each, for the question who is seen.
  const round = new Float32Array(all * 4)
  const kinds: Kind[] = []
  const vao = gl.createVertexArray()!, vbo = gl.createBuffer()!, ibo = gl.createBuffer()!, list_ = gl.createBuffer()!
  let texture: WebGLTexture | null = null
  const mesh = new Sink()
  const chosen = new Uint32Array(Math.max(1, all * 2))
  /** Of whoever is in the picture: who, and in which of his shapes. */
  const who = new Uint32Array(Math.max(1, all)), which = new Uint8Array(Math.max(1, all))
  /** And whether he is thin in this picture: he is just going from before him, or he is a leaf right before the lens. */
  const fades = new Uint8Array(Math.max(1, all))
  /** All the stands there are, kind after kind, as plain numbers side by side: the ball round each and how far off it is seen; whose it is and from which copy to which; and room for those that are found. Ten times in a picture somebody asks who of six hundred kinds is there, and to look each of them up had been a third of all our own
   * time in the painter (2027-01-01). */
  let stands = { n: 0, balls: new Float64Array(0), spans: new Uint32Array(0), seen: new Uint32Array(0) }
  let room = 0
  const encircle = ({ r, middle }: Kind, i: number) => {
    const f = i * 16
    for (let k = 0; k < 3; k++) round[i * 4 + k] = frames[f + k]! + frames[f + 6 + k]! * middle
    round[i * 4 + 3] = r * Math.hypot(frames[f + 6]!, frames[f + 7]!, frames[f + 8]!)
  }

  /** Neighbours of a kind one after the other, square by square. */
  const sideBySide = (at: Float32Array, n: number): number[] => {
    const yard = (i: number): number => Math.floor(at[i * 15]! / YARD) * 4096 + Math.floor(at[i * 15 + 2]! / YARD)
    const order = Array.from({ length: n }, (_, i) => i)
    return stays ? order.sort((a, b) => yard(a) - yard(b)) : order
  }
  const stand = (from: number, to: number): Stand => {
    const middle = [0, 1, 2].map((a) => {
      let [low, high] = [Infinity, -Infinity]
      for (let i = from; i < to; i++) [low, high] = [Math.min(low, round[i * 4 + a]!), Math.max(high, round[i * 4 + a]!)]
      return (low + high) / 2
    }) as [number, number, number]
    let [r, largest] = [0, 0]
    for (let i = from; i < to; i++) {
      largest = Math.max(largest, round[i * 4 + 3]!)
      r = Math.max(r, round[i * 4 + 3]! + Math.hypot(...middle.map((v, a) => round[i * 4 + a]! - v)))
    }
    return { from, to, x: middle[0], y: middle[1], z: middle[2], r, largest }
  }

  /** What lies in `mesh`, a kind in all its shapes, as the card wants it and each corner once, piece by piece: what number `i` of `mesh` was is then what number `i` of `ibo` names, after those of the kinds before it. Out comes
   * where in each shape each family begins. */
  function* packs(shapes: readonly Shape[], tips: Tips, pieces: ReturnType<typeof welded>[]): Generator<void, Pick<Kind, 'each' | 'parts'>> {
    const some = 6000 * FLOATS, along = new Float32Array(mesh.n / FLOATS).fill(-1)
    for (const [at, tip] of tips) along.set(tip, at)
    const lays = axes && (yield* axes(mesh.data, mesh.n))
    /** The corners `from` to `to` as the card wants them. */
    const packed = (from: number, to: number): Uint8Array => pack(mesh.data.subarray(from, to), to - from, along.subarray(from / FLOATS), lays?.subarray((from / FLOATS) * 5))
    // A shape that is drawn family by family is one piece, or it would not be in order.
    const whole = new Map<number, number>(), order = new Map<number, Uint32Array>(), parts = new Map<number, Pieces>()
    if (apart) for (const { first, n, solid, and } of shapes) if (!and && solid === n) whole.set(first * FLOATS, n * FLOATS)
    const starts = [...whole.keys()].sort((a, b) => a - b)
    for (let i = 0, next = 0; i < mesh.n; ) {
      while (next < starts.length && starts[next]! < i) next++
      const n = starts[next] === i ? whole.get(i)! : 0
      if (!n) {
        const to = Math.min(i + some, starts[next] ?? mesh.n, mesh.n)
        pieces.push(welded(packed(i, to), PACKED))
        i = to
        yield
        continue
      }
      const all = new Uint8Array((n / FLOATS) * PACKED)
      for (let at = 0; at < n; at += some) {
        all.set(packed(i + at, i + Math.min(at + some, n)), (at / FLOATS) * PACKED)
        if (at + some < n) yield
      }
      const [sorted, from] = byFamily(all), large = n / FLOATS / 3 >= LARGE, data = large ? heaped(sorted, from) : sorted, own = large ? inPieces(data, from) : null
      pieces.push(welded(data, PACKED))
      order.set(i / FLOATS, from)
      if (own) parts.set(i / FLOATS, own)
      i += n
      yield
    }
    return { each: shapes.map(({ first, and }) => (and ? null : order.get(first) ?? null)), parts: shapes.map(({ first, and }) => (and ? null : parts.get(first) ?? null)) }
  }
  function* load(): Generator<void> {
    // One kind after the other, and `mesh` holds only the one that is at it: of the alp all of them together were 250 MB, and for a moment half as much again (2027-01-01).
    let from = 0, before = 0
    const pieces: ReturnType<typeof welded>[] = []
    for (const { prop, at, n, place } of list) {
      const tips: Tips = []
      mesh.n = 0
      const { shapes: own, r, middle, box, says } = yield* shaped(mesh, prop, tips)
      const order = sideBySide(at, n)
      order.forEach((old, i) => {
        const f = (from + i) * 16
        frames.set(at.subarray(old * 15, old * 15 + 15), f)
        frames[f + 15] = whose(place[old]!)
      })
      const some = (of: ReadonlySet<number>): boolean => own.some(({ first, n, and }) => [[first, n], ...(and ? [and] : [])].some(([at, many]) => { for (let i = at!; i < at! + many!; i += 3) if (of.has(mesh.data[i * FLOATS + 9]!)) return true; return false }))
      const leafy = some(LEAFY), clear = some(CLEAR)
      const { each, parts } = yield* packs(own, tips, pieces), after = before
      const shapes = own.map((s): Shape => ({ ...s, first: s.first + after, and: s.and && [s.and[0] + after, s.and[1]] })), bound = boundOf(mesh, r)
      before += mesh.n / FLOATS
      const kind: Kind = { prop, leaner: null, once: null, airy: !prop.solid, thins: !!prop.thins, hangs: !!prop.hangs, whose: whoseIs(prop), shapes, each, parts, leafy, clear, from, n, r, middle, box: prop.within ?? box, bound, says, seen: prop.seen ?? 0, stands: [] }
      kinds.push(kind)
      for (let i = from; i < from + n; i++) encircle(kind, i)
      if (stays) for (let i = from, begun = from; i < from + n; i++) {
        const last = i + 1 === from + n
        const far = !last && Math.max(Math.abs(frames[(i + 1) * 16]! - frames[begun * 16]!), Math.abs(frames[(i + 1) * 16 + 2]! - frames[begun * 16 + 2]!)) > YARD * 1.5
        if (!last && !far && i + 1 - begun < MANY) continue
        kind.stands.push(stand(begun, i + 1))
        begun = i + 1
      }
      else kind.stands.push({ from, to: from + n, x: 0, y: 0, z: 0, r: Infinity, largest: 0 })
      from += n
      yield
    }
    const all_ = kinds.flatMap((k, nth) => k.stands.map((t) => [nth, k, t] as const))
    stands = { n: all_.length, balls: new Float64Array(all_.length * 5), spans: new Uint32Array(all_.length * 3), seen: new Uint32Array(all_.length) }
    for (const [i, [nth, k, t]] of all_.entries()) {
      stands.balls.set([t.x, t.y, t.z, t.r, k.seen || (k.r ? SEEN * t.largest : 0)], i * 5)
      stands.spans.set([nth, t.from, t.to], i * 3)
    }
    mesh.data = new Float32Array(0)
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
    gl.bufferData(gl.ARRAY_BUFFER, pieces.reduce((n, p) => n + p.data.length, 0), gl.STATIC_DRAW)
    corners(gl)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, before * 4, gl.STATIC_DRAW)
    const on = { vbo, used: 0, named: 0 }
    for (const { data, ix } of pieces) {
      gl.bindVertexArray(vao)
      put(gl, on, data, ix)
      gl.bindVertexArray(null)
      yield
    }
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, list_)
    gl.enableVertexAttribArray(4)
    gl.vertexAttribIPointer(4, 1, gl.UNSIGNED_INT, 4, 0)
    gl.vertexAttribDivisor(4, 1)
    gl.bindVertexArray(null)
    texture = grid(gl, 'rgba32f', ROW * 4, rows, frames)
  }
  let loading: Generator<void> | null = load()
  const finish = () => {
    if (loading) while (!loading.next().done);
    loading = null
  }
  /** Where the leaner nets lie, and the kinds that somebody would have liked to have them of. */
  const shelves: { /** The place whose things are laid down on it where they stand; null: nets for copies, of anybody. */ of: number | null; vao: WebGLVertexArrayObject; vbo: WebGLBuffer; ibo: WebGLBuffer; used: number; room: number; named: number; names: number }[] = [], wanted = new Map<Kind, number>()
  const lay = (own: Uint8Array, of: number | null = null): Leaner => {
    const [all, from] = apart ? byFamily(own) : [own, null], { data, ix } = welded(all, PACKED), n = ix.length, m = data.length / PACKED
    let on = shelves.filter((s) => s.of === of).at(-1)
    if (!on || on.named + n > on.names || on.used + m > on.room) {
      const names = Math.max(n, SHELF / 2)
      shelves.push((on = { of, vao: gl.createVertexArray()!, vbo: gl.createBuffer()!, ibo: gl.createBuffer()!, used: 0, room: Math.max(m, Math.ceil(names * ONES)), named: 0, names }))
      gl.bindVertexArray(on.vao)
      gl.bindBuffer(gl.ARRAY_BUFFER, on.vbo)
      gl.bufferData(gl.ARRAY_BUFFER, on.room * PACKED, gl.STATIC_DRAW)
      corners(gl)
      gl.bindBuffer(gl.ARRAY_BUFFER, list_)
      gl.enableVertexAttribArray(4)
      gl.vertexAttribIPointer(4, 1, gl.UNSIGNED_INT, 4, 0)
      gl.vertexAttribDivisor(4, 1)
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, on.ibo)
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, on.names * 4, gl.STATIC_DRAW)
    } else gl.bindVertexArray(on.vao)
    put(gl, on, data, ix)
    gl.bindVertexArray(null)
    return { vao: on.vao, first: on.named - n, n, from }
  }
  /** It is drawn once more for that: nobody has kept its corners. */
  function* leaner(k: Kind): Generator<void> {
    wanted.delete(k)
    if (k.leaner) return
    const net = new Sink(), tips: Tips = [], { shapes } = yield* shaped(net, k.prop, tips)
    yield
    const lays = axes && (yield* axes(net.data, net.n)), made: (Leaner | null)[][] = [], few = stays && k.n <= ONCE ? Array.from({ length: k.n }, (): (Leaner | null)[][] => []) : null
    for (const { first, n } of shapes) {
      const own: (Leaner | null)[] = []
      // What has leaves of its own has plainer shapes enough.
      if (n && !tips.length) {
        const whole = pack(net.data.subarray(first * FLOATS, (first + n) * FLOATS), n * FLOATS, undefined, lays?.subarray(first * 5, (first + n) * 5))
        const much = surface(new Float32Array(whole.buffer))
        yield
        for (const [i, grain] of FINER.entries()) {
          const out = leaned(whole, grain, EVERY_[i]!, true, much)
          own.push(out && !few ? lay(out) : null)
          if (!few) continue
          const at = (data: Uint8Array | null): void => few.forEach((c, j) => (c[made.length] ??= []).push(data && lay(set(data, frames, (k.from + j) * 16), frames[(k.from + j) * 16 + 15])))
          if (!i) at(n * k.n <= WHOLE * 3 ? whole : null)
          at(out)
          yield
        }
      }
      few?.forEach((c) => (c[made.length] ??= []))
      made.push(own)
    }
    k.leaner = made
    k.once = few
  }
  /** The heaviest in the picture first. */
  const more = spare(() => {
    let first: Kind | null = null, most = -1
    for (const [k, much] of wanted) if (much > most) [first, most] = [k, much]
    return first && leaner(first)
  })
  /** All that is written on the copies where they stand at first; `gap`: how far apart what belongs together may be (joined). */
  let said: Writing[] | null = null
  const says = (gap = 0.35): readonly Writing[] => {
    if (loading) return []
    return (said ??= joined(kinds.flatMap((k) => k.says.flatMap((o) => Array.from({ length: k.n }, (_, i) => placed(o, frames, (k.from + i) * 16)))), gap))
  }
  /** The same where they stand now, for those that are somewhere else in every picture; the first `n` of them. */
  function* saysNow(n: number): Generator<Writing> {
    if (!loading) for (const k of kinds) for (const o of k.says) for (let i = 0; i < Math.min(n, k.n); i++) yield placed(o, frames, (k.from + i) * 16)
  }
  /** How many of a kind are in each of its shapes at each step of leanness, and at which one they are drawn. */
  const steps = new Uint32Array(256), to = new Uint8Array(256)
  /** Who is at a step that saves next to nothing in this picture is drawn with the finer ones before it. */
  const join = ({ shapes, leaner }: Kind, some: number): void => {
    steps.fill(0)
    for (let i = 0; i < some; i++) steps[which[i]!]!++
    for (const [q, { n }] of shapes.entries()) for (let g = 0, last = -1, before = 0, now = n; g < LEAN; g++) {
      // The coarsest net there is up to that.
      now = (g && leaner![q]?.[g - 1]?.n) || now
      const at = q * LEAN + g, many = steps[at]!
      if (!many) continue
      if (last < 0 || ((before - now) / 3) * many >= WORTH) [last, before] = [g, now]
      to[at] = q * LEAN + last
    }
    for (let i = 0; i < some; i++) which[i] = to[which[i]!]!
  }
  let whose_: WebGLBuffer | null = null
  /** Those that are drawn where they were laid down. */
  const flat: (Leaner & { place: number })[] = [], many = gl.getExtension('WEBGL_multi_draw'), several = many
  /** Of one family, or all there is of each. */
  const laid = (ready: () => Pass, family: number | null, cost: Counted): void => {
    flat.sort((a, b) => a.place - b.place || shelves.findIndex((s) => s.vao === a.vao) - shelves.findIndex((s) => s.vao === b.vao))
    let p: Pass | null = null
    for (let i = 0; i < flat.length; ) {
      const { place, vao } = flat[i]!, first: number[] = [], count: number[] = []
      for (; i < flat.length && flat[i]!.place === place && flat[i]!.vao === vao; i++) {
        const l = flat[i]!, at = family === null || !l.from ? 0 : l.from[family]!, n = family === null ? l.n : l.from ? l.from[family + 1]! - at : family === REST ? l.n : 0
        if (!n) continue
        first.push((l.first + at) * 4)
        count.push(n)
      }
      if (!first.length) continue
      p ??= ready()
      gl.bindVertexArray(vao)
      if (p.at('place')) gl.uniform1f(p.at('place'), place)
      else onGround(gl, (whose_ ??= grounds(gl)), place)
      if (many) many.multiDrawElementsWEBGL(gl.TRIANGLES, Int32Array.from(count), 0, gl.UNSIGNED_INT, Int32Array.from(first), 0, first.length)
      else for (const [i, at] of first.entries()) gl.drawElements(gl.TRIANGLES, count[i]!, gl.UNSIGNED_INT, at)
      cost.calls += many ? 1 : first.length
      cost.triangles += count.reduce((n, c) => n + c, 0) / 3
    }
  }
  /** What is drawn next, a list for each family and the last one for the rest: four numbers each (from which corner of its net, how many; from which copy of the list, how many), whose it is, and in which net. */
  const turns = Array.from({ length: REST + 1 }, (): { at: number[]; kinds: Kind[]; nets: WebGLVertexArrayObject[]; /** Of one copy only so much: from which byte on, and how many corners. */ runs: (Runs | null)[] } => ({ at: [], kinds: [], nets: [], runs: [] }))
  /** What fades in this picture and is laid over it at the end like glass, with a list of its own for each part of the picture that is drawn by itself (strip.ts): in points that are left out one had seen a sieve (two strangers,
   * 2027-01-01). */
  const late = new Map<number, (typeof turns)[number] & { list: WebGLBuffer }>()
  const lateIn = (part: number) => {
    let l = late.get(part)
    if (!l) late.set(part, (l = { at: [], kinds: [], nets: [], runs: [], list: gl.createBuffer()! }))
    return l
  }
  /** Draws what stands in such a list; `list`: where the numbers of the copies lie. */
  const lays = (q: Pass, { at, kinds, nets, runs }: (typeof turns)[number], list: WebGLBuffer, cost: Counted, veil?: (covers: boolean) => void): void => {
    const airy = q.at('airy'), out = q.at('goes')
    if (out) gl.uniform2fv(out, away)
    let was: Kind | null = null, on: WebGLVertexArrayObject | null = null
    for (let i = 0; i < at.length; i += 4) {
      const k = kinds[i / 4]!, net = nets[i / 4]!
      if (net !== on) {
        gl.bindVertexArray((on = net))
        // (Where the list is said anew below it has to be the one that is bound.)
        gl.bindBuffer(gl.ARRAY_BUFFER, list)
      }
      if (airy && was?.airy !== k.airy) gl.uniform1f(airy, +k.airy)
      if (was !== k) veil?.(k.r < HOUSE * 1.7)
      was = k
      const [first, count, from, many] = [at[i]!, at[i + 1]!, at[i + 2]!, at[i + 3]!]
      gl.vertexAttribIPointer(4, 1, gl.UNSIGNED_INT, 4, from * 4)
      const only = runs[i / 4]
      if (!only) {
        gl.drawElementsInstanced(gl.TRIANGLES, count, gl.UNSIGNED_INT, first * 4, many)
        cost.triangles += (count / 3) * many
        cost.calls++
        continue
      }
      const n = only.first.length
      if (several) several.multiDrawElementsInstancedWEBGL(gl.TRIANGLES, Int32Array.from(only.count), 0, gl.UNSIGNED_INT, Int32Array.from(only.first), 0, new Int32Array(n).fill(1), 0, n)
      else for (let r = 0; r < n; r++) gl.drawElementsInstanced(gl.TRIANGLES, only.count[r]!, gl.UNSIGNED_INT, only.first[r]!, 1)
      cost.triangles += count / 3
      cost.calls += several ? 1 : n
    }
  }
  /** Of those that may lie elsewhere in every picture: how they lay in the one before, here and on the card; and which of them have gone from there to where they are (goes.ts). */
  let lay0: Float32Array | null = null, then: WebGLTexture | null = null
  const went = new Uint32Array(stays ? 1 : Math.max(1, all))
  /** Which one each of them is (Many.who); without, it is known by its number. */
  let named: Int32Array | null = null
  return {
    /** From number `first` on they are these. */
    names(first: number, who: Int32Array, n: number) { (named ??= new Int32Array(all)).set(who.subarray(0, n), first) },
    says, saysNow,
    *load(): Generator<void> {
      while (loading && !loading.next().done) yield
      loading = null
    },
    frames() {
      finish()
      return texture
    },
    /** The leaner nets of all of them, for a machine that will want them. */
    *leaner(): Generator<void> { for (const k of kinds) yield* leaner(k) },
    /** From number `first` on so many copies of the only kind lie elsewhere now, for each 12 numbers. */
    lay(first: number, at: Float32Array, n: number) {
      finish()
      for (let i = 0; i < n; i++) {
        const f = (first + i) * 16
        for (let k = 0; k < 12; k++) frames[f + k] = at[i * 12 + k]!
        encircle(kinds[0]!, first + i)
      }
    },
    /** Copy number `i` lies elsewhere now, and is so much darker or of another colour; `sent` when all of them have been said. False if all of that is so already. */
    move(i: number, at: ArrayLike<number>, tint: RGB = PLAINLY): boolean {
      finish()
      const f = i * 16
      let other = false
      for (let k = 0; k < 15; k++) {
        const v = Math.fround(k < 12 ? at[k]! : tint[k - 12]!)
        if (frames[f + k] === v) continue
        frames[f + k] = v
        other = true
      }
      if (other) encircle(kinds.find((k) => i < k.from + k.n)!, i)
      return other
    },
    /** Sends the rows of copies `from` to `upto`. */
    sent(upto = all, from = 0) {
      const first = Math.floor(from / ROW), end = Math.max(first + 1, Math.ceil(upto / ROW))
      openTexture(gl, texture)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, first, ROW * 4, end - first, gl.RGBA, gl.FLOAT, frames, first * ROW * 16)
    },
    /** Whoever is in the picture. */
    draw(p: Pass, see: Planes, eye: V3, { plain, seen, blurs = Infinity, grain: [least, each] = [0, 0], leaner = 0, tries = false }: Much, cost: Counted, { dark = false, above = false, most = Infinity, goes, veil, part, once, begun, of, zone, panes, starts, hides, falls }: Drawing = {}) {
      if (!all) return
      finish()
      flat.length = 0
      const pane = panes === undefined ? null : lateIn(panes)
      const cleared = (t: (typeof turns)[number]): void => { if (t.at.length) t.at.length = t.kinds.length = t.nets.length = t.runs.length = 0 }
      turns.forEach(cleared)
      if (panes) cleared(pane!)
      else if (pane) late.forEach(cleared)
      away.fill(0)
      let gone = 0
      const near = goes?.far() ?? 0
      let n = 0
      const { balls, spans, seen: found } = stands, [ex, ey, ez] = eye
      let many_ = 0
      for (let i = 0, b = 0; i < stands.n; i++, b += 5) {
        const x = balls[b]!, y = balls[b + 1]!, z = balls[b + 2]!, r = balls[b + 3]!
        if (r < Infinity) {
          const dx = x - ex, dy = y - ey, dz = z - ez, reach = balls[b + 4]! * seen + r
          // What stands before him is asked for up to eight times in a picture, and next to nothing does. (With as much room as the box round each of them may have beyond its ball, which says so in the end: a row of hay had been near for the one and not for the other, and in neither picture.)
          if (dx * dx + dy * dy + dz * dz > reach * reach || (zone?.nearer && dx * zone.ahead[0] + dy * zone.ahead[1] + dz * zone.ahead[2] - r * CORNERS - 1 >= zone.upto) || !sees(see, x, y, z, r) || hides?.ball(x, y, z, r) || (falls && misses(falls, x, y, z, r, r))) continue
        }
        found[many_++] = i
      }
      for (let at = 0; at < many_; ) {
        const nth = spans[found[at]! * 3]!, k = kinds[nth]!, begun = at
        while (at < many_ && spans[found[at]! * 3] === nth) at++
        if ((above && k.hangs) || (part && nth % part.of !== part.i)) continue
        const { shapes } = k, reach = (k.seen || k.r * SEEN) * seen, end = k.from + Math.min(k.n, most)
        let some = 0, faint = false
        for (let t = begun; t < at; t++) {
          const to = Math.min(spans[found[t]! * 3 + 2]!, end)
          for (let i = spans[found[t]! * 3 + 1]!; i < to; i++) {
            const j = i * 4, x = round[j]!, y = round[j + 1]!, z = round[j + 2]!, r = round[j + 3]!
            const dx = x - eye[0], dy = y - eye[1], dz = z - eye[2]
            const far = Math.sqrt(dx * dx + dy * dy + dz * dz)
            if (far > (k.seen || !k.r ? reach : (reach * r) / k.r) + r || !sees(see, x, y, z, r)) continue
            // (Nor is it drawn in a plainer shape there than in the best picture. By its near end: a root thirty metres long lies beside him with its middle far off.)
            const eased = leaner && !dark ? 1 - (1 - plain) * away_(far - r) : plain, soon = (far > blurs ? eased / 2 : eased) * r
            let q = 0
            while (far > shapes[q]!.upto * soon) q++
            // Whether it is on this side of where things begin. What is looked at piece by piece may be on both.
            let mine = true
            if (r > BOXED) {
              turnedAt(frames, i * 16, k.bound)
              mine = inZone(zone, turned[0]! - eye[0], turned[1]! - eye[1], turned[2]! - eye[2], zone ? reaches(...zone.ahead) : 0)
              if (!mine && !(zone && !zone.nearer && apiece(k, q, leaner))) continue
              if (!seesTurned(see) || (hides && hidesTurned(hides)) || (falls && misses(falls, turned[0]!, turned[1]!, turned[2]!, reaches(0, 1, 0), reaches))) continue
            } else if (!inZone(zone, dx, dy, dz, r) || hides?.ball(x, y, z, r) || (falls && misses(falls, x, y, z, r, r))) continue
            fades[some] = +(k.clear || (k.leafy && far - r < near * LENS))
            if (goes && (k.prop.one || far - r < near) && gone < GOING) {
              const f = i * 16, { mid, half } = k.box, axis = (a: number, by: number): V3 => [frames[f + 3 + a * 3]! * by, frames[f + 4 + a * 3]! * by, frames[f + 5 + a * 3]! * by]
              const [mx, my, mz] = [axis(0, mid[0]!), axis(1, mid[1]!), axis(2, mid[2]!)]
              const who_ = k.prop.one && named ? oneOf(k.prop.one, named[i]!) : named ? NAMED + own * MOST_OF + named[i]! : own + i, at = [[frames[f]! + mx[0] + my[0] + mz[0], frames[f + 1]! + mx[1] + my[1] + mz[1], frames[f + 2]! + mx[2] + my[2] + mz[2]], axis(0, half[0]!), axis(1, half[1]!), axis(2, half[2]!)] as const, u = k.thins ? goes.thin(who_, ...at) : goes.of(who_, ...at, k.whose, !!k.prop.one)
              if (u) {
                away[gone * 2] = i + 1
                away[gone++ * 2 + 1] = k.thins ? -u : u
                fades[some] = 1
              }
            }
            if (!mine && fades[some]) continue
            faint ||= fades[some] === 1
            who[some] = i
            // Which of its shapes; and how lean it may be there, in the metres in which it was drawn.
            let g = 0
            if (leaner && k.r) for (const grain = (Math.max(least, each * far * away_(far - r)) * k.r) / r; g < FINER.length && FINER[g]! <= grain;) g++
            if (once && k.once && !fades[some] && (far > APART || far - r >= near)) {
              let less: Leaner | null = null
              for (let h = g; h >= 0 && !less; h--) less = k.once[i - k.from]![q]?.[h] ?? null
              if (less) {
                flat.push({ ...less, place: frames[i * 16 + 15]! })
                continue
              }
            }
            which[some++] = q * LEAN + g
          }
        }
        if (some && leaner && k.leaner) join(k, some)
        for (let q = 0; some && q < shapes.length; q++) for (let g = 0; g < (leaner ? LEAN : 1); g++) {
          const { first, n: whole, solid, and } = shapes[q]!, many = dark ? solid : whole
          for (const fading of of && faint ? [0, 1] : [0]) {
            const begun = n
            for (let i = 0; i < some; i++) if (which[i] === q * LEAN + g && (!of || fades[i] === fading)) chosen[n++] = who[i]!
            if (n === begun) continue
            let less: Leaner | null | undefined = null
            if (g) {
              if (!k.leaner) wanted.set(k, Math.max(wanted.get(k) ?? 0, whole * (n - begun)))
              // The coarsest one there is up to that.
              for (let h = g; h && !less; h--) less = k.leaner?.[q]?.[h - 1]
            }
            const put = (family: number, from: number, count: number, net: WebGLVertexArrayObject): void => {
              const t = fading && pane && family === REST ? pane : turns[family]!
              t.runs.push(null)
              t.at.push(from, count, begun, n - begun)
              t.kinds.push(k)
              t.nets.push(net)
            }
            const from = less ? less.first : first, net = less ? less.vao : vao, each = of ? (less ? less.from : k.each[q]) : null
            const parts = !fading && apiece(k, q, leaner) ? k.parts[q] : null
            if (parts) {
              // Each of them by itself, and of it only what is in the picture: the chute on the hut is one thing of 30,000 triangles, and because one end of it is beside him all of it had been drawn twelve times as what stands before him (2027-01-01).
              for (let c = begun; c < n; c++) for (let f = of ? 0 : REST; f <= REST; f++) {
                const run: Runs = { first: [], count: [] }
                let sum = 0
                for (let p = of ? parts.of[f]! : 0; p < parts.of[f + 1]!; p++) {
                  const b = p * 6, box = parts.box
                  for (let a = 0; a < 3; a++) { piece_.mid[a] = (box[b + a]! + box[b + 3 + a]!) / 2; piece_.half[a] = (box[b + 3 + a]! - box[b + a]!) / 2 }
                  turnedAt(frames, chosen[c]! * 16, piece_)
                  if (!inZone(zone, turned[0]! - eye[0], turned[1]! - eye[1], turned[2]! - eye[2], zone ? reaches(...zone.ahead) : 0) || !seesTurned(see) || (hides && hidesTurned(hides)) || (falls && misses(falls, turned[0]!, turned[1]!, turned[2]!, reaches(0, 1, 0), reaches))) continue
                  const from = (first + parts.at[p]!) * 4, many = parts.at[p + 1]! - parts.at[p]!, last = run.first.length - 1
                  sum += many
                  if (last >= 0 && run.first[last]! + run.count[last]! * 4 === from) run.count[last]! += many
                  else { run.first.push(from); run.count.push(many) }
                }
                if (!sum) continue
                const t = turns[f]!
                t.at.push(first, sum, c, 1)
                t.kinds.push(k)
                t.nets.push(vao)
                t.runs.push(run)
              }
              continue
            }
            if (each && fading) for (const [f, a, b] of GONE_WITH) { const count = each[b]! - each[a]!; if (count) put(f, from + each[a]!, count, net) }
            else if (each) for (let f = 0; f <= REST; f++) { const count = each[f + 1]! - each[f]!; if (count) put(f, from + each[f]!, count, net) }
            else put(REST, from, less ? less.n : many, net)
            if (and && !less) put(REST, ...and, vao)
          }
        }
      }
      if (wanted.size) more.now(AT_ONCE)
      if (n || flat.length) starts?.()
      if (flat.length) for (let f = of ? 0 : REST; f <= REST; f++) laid(of ? () => of(f, true) : once!, of ? f : null, cost)
      if (!n) return
      if (flat.length && !of) begun?.()
      gl.bindVertexArray(vao)
      gl.bindBuffer(gl.ARRAY_BUFFER, list_)
      if (room < n) gl.bufferData(gl.ARRAY_BUFFER, (room = Math.ceil(n * 1.5)) * 4, gl.STREAM_DRAW)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, chosen, 0, n)
      for (let f = 0; f <= REST; f++) if (turns[f]!.at.length) lays(of ? of(f, false) : p, turns[f]!, list_, cost, veil)
      // For nobody, and only so that the card has drawn like that as well (paint.ts, `ahead`): one that is whole.
      const any = tries && pane && !pane.at.length ? turns.find((t) => t.at.length) : null
      if (any) {
        pane!.at.push(...any.at.slice(0, 4))
        pane!.kinds.push(any.kinds[0]!)
        pane!.nets.push(any.nets[0]!)
      }
      if (!pane?.at.length) return
      gl.bindBuffer(gl.ARRAY_BUFFER, pane.list)
      gl.bufferData(gl.ARRAY_BUFFER, chosen, gl.STREAM_DRAW, 0, n)
      const q = of!(REST, false), glass = q.at('glass')
      gl.uniform1f(glass, 1)
      lays(q, pane, pane.list, cost, veil)
      gl.uniform1f(glass, 0)
    },
    /** What was not whole in that part of the picture, with the same program: over all that is there by then. */
    glass(p: Pass, part: number, cost: Counted): void { const l = late.get(part); if (l?.at.length) lays(p, l, l.list, cost) },
    /** Whether there is any in that part. */
    fades: (part: number): boolean => !!late.get(part)?.at.length,
    /** Those of the first `most` that lie elsewhere than in the picture before, as they are, with how they were. `px`: points of the picture that a metre a metre away is wide. */
    went(p: Pass, begin: Begin, see: Planes, eye: V3, px: number, cost: Counted, most = all): void {
      if (!lay0 || loading) return
      let begun = false
      for (const k of kinds) {
        let n = 0
        for (let i = k.from; i < k.from + Math.min(k.n, most); i++) {
          const f = i * 16
          let same = true
          for (let a = 0; a < 12 && same; a++) same = frames[f + a] === lay0[f + a]
          if (same || Math.abs(frames[f]! - lay0[f]!) + Math.abs(frames[f + 1]! - lay0[f + 1]!) + Math.abs(frames[f + 2]! - lay0[f + 2]!) > LEAPS) continue
          const x = round[i * 4]!, y = round[i * 4 + 1]!, z = round[i * 4 + 2]!, r = round[i * 4 + 3]!
          if (r * px < LEAST * Math.hypot(x - eye[0], y - eye[1], z - eye[2]) || !sees(see, x, y, z, r)) continue
          // In the shape it has in the picture.
          let q = 0
          while (Math.hypot(x - eye[0], y - eye[1], z - eye[2]) > k.shapes[q]!.upto * r) q++
          which[n] = q
          went[n++] = i
        }
        if (!n) continue
        if (!begun) {
          begin(p, [0.06, 0.06])
          if (!then) then = grid(gl, 'rgba32f', ROW * 4, rows, lay0)
          else {
            openTexture(gl, then)
            gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ROW * 4, rows, gl.RGBA, gl.FLOAT, lay0)
          }
          bindTexture(gl, 3, texture)
          bindTexture(gl, 4, then)
          p.int('frames', 3)
          p.int('frames0', 4)
          begun = true
        }
        gl.bindVertexArray(vao)
        gl.bindBuffer(gl.ARRAY_BUFFER, list_)
        if (room < n) gl.bufferData(gl.ARRAY_BUFFER, (room = Math.ceil(n * 1.5)) * 4, gl.STREAM_DRAW)
        let sent = 0
        for (const [q, { first, n: many, and }] of k.shapes.entries()) {
          const begun = sent
          for (let i = 0; i < n; i++) if (which[i] === q) chosen[sent++] = went[i]!
          if (sent === begun) continue
          gl.bufferSubData(gl.ARRAY_BUFFER, begun * 4, chosen, begun, sent - begun)
          gl.vertexAttribIPointer(4, 1, gl.UNSIGNED_INT, 4, begun * 4)
          for (const [from, count] of and ? [[first, many], and] as const : [[first, many]] as const) {
            gl.drawElementsInstanced(gl.TRIANGLES, count, gl.UNSIGNED_INT, from * 4, sent - begun)
            cost.triangles += (count / 3) * (sent - begun)
            cost.calls++
          }
        }
      }
    },
    /** This picture is drawn: the next one will ask how the first `most` of them lay in it. */
    remembers(most = all): void {
      if (stays) return
      if (!lay0) lay0 = frames.slice()
      else lay0.set(frames.subarray(0, Math.min(all, most) * 16))
    },
    dispose() {
      wanted.clear()
      for (const { list } of late.values()) gl.deleteBuffer(list)
      gl.deleteTexture(then)
      for (const s of shelves) {
        gl.deleteVertexArray(s.vao)
        gl.deleteBuffer(s.vbo)
        gl.deleteBuffer(s.ibo)
      }
      gl.deleteVertexArray(vao)
      gl.deleteBuffer(vbo)
      gl.deleteBuffer(ibo)
      gl.deleteBuffer(whose_)
      gl.deleteBuffer(list_)
      gl.deleteTexture(texture)
    },
  }
}

/** Things that can be knocked over are copies too: they stand where the map has them, or lie where the state says. */
export function loose(gl: GL, w: World) {
  // Whatever looks the same is one kind to the painter, however heavy it is.
  const kinds: { kind: LooseKind; who: number[] }[] = []
  w.loose.forEach(({ kind }, i) => {
    const same = kinds.find(({ kind: k }) => k === kind || (k.draw === kind.draw && k.hangs === kind.hangs && k.far === kind.far && k.seen === kind.seen && k.plain === kind.plain))
    if (same) same.who.push(i)
    else kinds.push({ kind, who: [i] })
  })
  const order = kinds.flatMap(({ who }) => who)
  const slot = new Int32Array(w.loose.length)
  order.forEach((i, k) => (slot[i] = k))
  const all = copies(gl, kinds.map(({ kind: { id, draw, far, seen, plain, hangs }, who }) => ({
    prop: { id, draw, far, seen, plain, hangs }, n: who.length, place: new Uint8Array(who.length).fill(255),
    at: Float32Array.from(who.flatMap((i) => [...standing(w.loose[i]!.at, w.loose[i]!.q), 1, 1, 1])),
  })), false, w.map.lays, w.map.id === 'alp')
  let moved = new Set<number>()
  /** Whoever lies as he lay in the last picture, and as large: nearly all of them. */
  const lay = new Map<number, { at: V3; q: Quat; k: number; tint?: RGB }>()
  return {
    ...all,
    /**
     * Who has been knocked about since the last picture, and who stands again. What is between the eye and him makes itself
     * small (ride/careye.ts), whether it flies there or has always stood there.
     */
    follow(s: State, eye: V3) {
      const lies = new Set<number>(), now = new Set<number>()
      let [first, last] = [Infinity, -1]
      const move = (i: number, at: number[], tint?: RGB) => {
        const k = slot[i]!
        if (!all.move(k, at, tint)) return
        first = Math.min(first, k)
        last = Math.max(last, k)
      }
      const put = (i: number, at: V3, q: Quat, k: number, tint?: RGB) => {
        now.add(i)
        const was = lay.get(i)
        if (was && was.at === at && was.q === q && was.k === k && was.tint === tint) return
        lay.set(i, { at, q, k, tint })
        move(i, small(standing(at, q), k), tint)
      }
      for (const { i, at, q, size = 1, tint } of s.loose) {
        lies.add(i)
        put(i, at, q, size * room(eye, s, at, w.loose[i]!.kind.half), tint)
      }
      w.loose.forEach(({ kind, at, q }, i) => {
        if (Math.abs(at[0] - eye[0]) > ROOM || Math.abs(at[2] - eye[2]) > ROOM || lies.has(i)) return
        const k = room(eye, s, at, kind.half)
        if (k < 1) put(i, at, q, k)
      })
      for (const i of moved) if (!now.has(i)) {
        lay.delete(i)
        move(i, standing(w.loose[i]!.at, w.loose[i]!.q))
      }
      if (last >= 0) all.sent(last + 1, first)
      moved = now
    },
  }
}
/** The same frame, `k` times its size. */
const small = (f: number[], k: number): number[] => (k === 1 ? f : f.map((v, i) => (i < 3 ? v : v * k)))
/** The twelve numbers of a frame turned by `q`. */
function standing(o: V3, [x, y, z, w]: Quat): number[] {
  return [...o,
    1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y),
    2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x),
    2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)]
}
