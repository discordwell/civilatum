// The meadow of the alp: turf, high grass and flowers round the eye, on whatever says that something grows there (alp/flora/). In place of the island's lawn (draw/tufts.ts), and only in the style `alp`.
import { CORNER, Plant } from '../../alp/flora/leafage'
import { type Kind, type Near } from '../../alp/flora/plants'
import { FLOWERS, MOST, YARD as SQUARE, type Flora } from '../../alp/flora/sown'
import { ALL, PLANT, tuftsAt, yardAt } from '../../alp/flora/stands'
import { AGAIN as REGROWS, meadowOf } from '../../alp/flora/clocks'
import { doorsteps, STEP, type Doorstep } from '../../alp/homes'
import type { State, World } from '../../types'
import type { Cover } from '../cover'
import type { V3 } from '../../../deadwatch/ending/mesh'
import { fromSun, planes, seesBox, type Planes, type View } from '../eye'
import { bindTexture, forNobody, openTexture, pass, target, token, welded, type GL, type Pass } from '../gpu'
import type { Hides } from '../hidden'
import type { Counted } from '../still'
import { NOTHING, styled } from '../surface'
import { tiles, type Field, type Reach } from '../tufts'
import { BLADE_FRAGMENT, BLADE_VERTEX, HANDS, ordered, SHARED } from './blades'
import { BLOOM_FRAGMENT, BLOOM_VERTEX } from './bloom'
import { FALLEN_SHADOW, FALLEN_VERTEX } from './fallen'
import { FLIES, FLUFF_FRAGMENT, FLUFF_VERTEX, FLUFFS, parachute } from './fluff'
import { RUNGS, TUFTS } from './glsl'
import { SLOTS } from '../slots'
import { stir } from './stir'

/** The slots of the springs, and of the shadow that what grows throws: the soil has its own things where the plants have a free one. */
const STIR = 7, STEMS = { plants: 6, soil: 9 }
/**
 * What grows near by throws a shadow with its own outline over the path and over itself (made first by Codex, 2026-12-31): metres to each side of a point so far before the eye, how deep, points across at each quality (0: none), and how far apart the tufts of it stand.
 */
const SHADE = { half: 17, ahead: 9, deep: 60, dots: [1536, 1024, 0, 0], apart: [0.66, 1.1, 1.1, 1.1] } as const

/**
 * Blades stand in rings round the eye, each wider apart and broader in the blade than the one before. `blades`: how many a tuft has; `bent`: in how many pieces each; `round`: metres they stand about its middle; `many`: how many of them there are, of all that could be.
 */
interface Ring extends Reach { blades: number; bent: number; broad: number; tall: number; round: number; many: number }
type Rings = readonly Ring[]
const ring = (apart: number, from: number, to: number, blades: number, bent: number, broad: number, round: number, many = 1, tall = 1): Ring => ({ apart, from, to, blades, bent, broad, round, many, tall })
/**
 * There is one meadow for every machine, and these are its rings. A weaker one has fewer of the very same tufts (`THINS`) in blades of fewer pieces (`BENT`). Each quality had had a meadow of its own, other tufts in other places and the fewer the weaker, also right round him: a card that got
 * hot took away the grass he rode in, and what was left was a pale painted floor with single tufts stuck in it (two art directors, 2027-01-02).
 */
const HIGH: Rings = [ring(0.38, 0, 11, 6, 6, 1.08, 0.7), ring(0.58, 9, 26, 6, 4, 1.75, 0.9), ring(1.1, 22, 66, 6, 2, 3.5, 1.6), ring(2.4, 56, 170, 7, 1, 7.5, 3.2), ring(4.2, 145, 460, 7, 1, 11, 5.4)]
const TURF: Rings = [ring(0.17, 0, 6, 6, 4, 1.18, 0.3), ring(0.25, 4.8, 11, 8, 2, 1.4, 0.42), ring(0.36, 9, 26, 9, 1, 1.9, 0.6), ring(0.7, 21, 78, 8, 1, 4.2, 1, 1, 1.1), ring(1.9, 56, 125, 8, 1, 9, 1.9, 1, 1.3), ring(3.7, 104, TUFTS, 8, 1, 12, 3.7, 1, 1.15)]
/** In no more pieces than so many a blade bends, for each quality: in the two nearest rings of each. */
const BENT = { high: [[6, 4], [4, 3], [3, 2], [3, 2]], turf: [[4, 2], [3, 2], [2, 1], [1, 1]] } as const
/** How high the joints of a blade in so many pieces lie. They lie closer together towards the tip, where it bends most: so it turns by the same from each to the next (blades.ts, `curls`). */
const jointsOf = (bent: number, high = false): number[] => Array.from({ length: bent }, (_, i) => (i / bent) ** (high ? 0.62 : 0.8))
/** How much surface a blade in so many pieces has, of one that is a whole breadth all the way up: a straight one has no belly (`slim` in blades.ts). Whoever bends in fewer pieces is broader by as much as it would lose, or the same meadow looked mown. */
const bodyOf = (bent: number, high: boolean): number => {
  const at = [...jointsOf(bent, high), 1], wide = at.map((u) => (1 - u * u) * (1 + 0.35 * u) * Math.min(1, 0.7 + 0.3 * u * 3.5))
  return at.slice(1).reduce((sum, u, i) => sum + ((u - at[i]!) * (wide[i]! + wide[i + 1]!)) / 2, 0)
}
/** From how many metres before the lens there are fewer tufts, from where on no fewer than that, how many of them are `left` there, and how much broader each blade of those is. */
export interface Thins { from: number; to: number; left: number; broad: number }
/** For each quality, the best first. Three wheels round him (`OWN`) nothing is ever missing. (Of high grass more is left, and slimmer: it stands before the sky, and broad it was maize.) */
export const THINS: readonly { turf: Thins; high: Thins }[] = [
  { turf: { from: 18, to: 36, left: 1, broad: 1 }, high: { from: 16, to: 34, left: 1, broad: 1 } },
  { turf: { from: 18, to: 36, left: 0.5, broad: 1.6 }, high: { from: 16, to: 34, left: 0.72, broad: 1.15 } },
  { turf: { from: 16, to: 30, left: 0.32, broad: 1.95 }, high: { from: 13, to: 28, left: 0.58, broad: 1.25 } },
  { turf: { from: 14, to: 26, left: 0.22, broad: 2.3 }, high: { from: 11, to: 24, left: 0.48, broad: 1.35 } },
]
/** Metres beyond him, three times the width of his wheel, to which everything is there, as long as he is no farther from the lens than that. And the lens for which all of these metres are meant: for a longer one they are more, by how large things are in the picture. */
const OWN = { round: 8, upto: 26 }, LENS = 0.514
/** Milliseconds in which one quality goes over into another. */
const GOES = 900

/** What has fallen in the high grass (fallen.ts), at the two best qualities: some ninety blades within two wheels of him, of which one sees half. */
const FALLEN: readonly (Ring | null)[] = [ring(1.9, 0, 20, 4, 8, 1, 2.4), ring(2.1, 0, 12, 3, 4, 1.2, 2.4), null, null]

/** For each quality: up to how many metres the finest net of a plant is drawn (three wheels at the best, and the second six), the second and the last. */
export const BLOOM: readonly { near: readonly [number, number, number] }[] = [{ near: [7.8, 16.5, 120] }, { near: [5.5, 16.5, 120] }, { near: [0, 15, 115] }, { near: [0, 11, 110] }]
/** From so many metres on there are fewer of them, sixteen metres farther no more than that share: the same ones on every machine. */
const FEWER = { from: 16.5, left: 0.3 }
/** The far rings of high grass are kept in squares so many times as large. */
const BROAD = 4
/** Milliseconds in one picture for squares nobody has looked at yet; and those nearer than so many metres are sown all the same. */
const SOWS = { ms: 1.5, near: 34 }
/** Metres round where he begins that are sown while the page loads. */
const SOON = 120
/** Metres he goes, and how far he turns, until it is looked at anew which plants are in the picture; and by so much more than that is in it they are taken. */
/** What grows in the turf is seen from this much nearer. */
const NEARER = 0.4
const LOW = ALL.findIndex((k) => k.id === 'trefoil')
/** Of an ear the finest net is only for whoever has his nose in it. */
const EAR = 0.62
/** From how many metres to how many a net of a kind is drawn. */
export const reach = (n: number, step: 0 | 1 | 2, near: readonly number[]): [number, number] => {
  const { fine = 1, gone = 1, ends = 1 } = ALL[n]!, end = (i: number): number => near[i]! * (i === 2 ? gone * ends : fine) * (n >= LOW ? NEARER : n >= FLOWERS.length && !i ? EAR : 1)
  return [step ? end(step - 1) : 0, end(step)]
}
/** Flowers that throw the shadow of their plainest net, at every quality. */
const PLAINLY: ReadonlySet<string> = new Set(['clock', 'gentian', 'buttercup'])
const AGAIN = { goes: 1.2, turns: 0.12 }, BROADER = AGAIN.turns * 0.7
/** No two flowers at one door stand farther from each other. */
const DOOR = 12
const NETS = [0, 1, 2] as const

/** For each square of so many points of the land the most and the least of what grows there. */
const YARD = 8
/** The box round a ring of what has fallen in the high grass is cut into so many pieces to a side, and only those go to the card that are in the picture and behind nothing. */
const PIECES = 14
/** So high over the ground and so far beside its own place a blade of turf can be. */
const REACHES = { up: 1.7, side: 0.8 }
/**
 * The turf itself goes to the card as a list of tufts: only those where anything grows, at whose distance there is still a blade, and that are not beside the picture nor behind something. As whole rectangles of a ring more than half of it had been blades that are not there: 340,000 triangles at the brook for 130,000 (2027-01-01).
 * They are looked at bed by bed, `side` to a side, and where the edge of something goes through a bed one by one. A blade is in a ball `r` wide, `up` over its foot; and as parts of them, how far inside its inner end and beyond its outer one a ring still has one (blades.ts, `ringed`).
 */
const BED = { side: 8, up: 0.6, r: 1.45, inner: 0.84, outer: 1.04, kept: 6000 } as const
/** More than so much of it is a stand of high grass, and no turf is in it (blades.ts). */
const STAND = Math.ceil((4.6 / MOST) * 255)

/** Triangles on the card. */
interface Net { vao: WebGLVertexArrayObject; vbo: WebGLBuffer; ebo: WebGLBuffer; n: number }

export interface Meadow {
  /** Everything it needs of a map, a little at a time. */
  load(w: World): Generator<unknown, void, void>
  /** Whether anything of this map is known here: only an alp has a meadow. */
  has(w: World): boolean
  /** Before a picture: he has moved. */
  follow(w: World, s: State): void
  /** Before each picture: which plants are in it (`whole`: all of them, however long that takes), and the shadow they throw. */
  shade(w: World, begin: (p: Pass, vp: Float32Array) => void, view: View, sun: V3, level: number, cover: Cover, cost: Counted, whole: boolean): void
  /** What a program that asks for it has to be told: the soil too. */
  bind(p: Pass): void
  /** What stands in it, before the ground it stands on is painted (paint.ts). */
  draw(w: World, begin: (p: Pass) => void, view: View, level: number, cover: Cover, cost: Counted, was: (what: string) => void, /** Who lies behind what the last pictures showed (hidden.ts). */ hides?: Hides | null): void
  /** And what lies on the ground, after that: it is laid over its light. */
  lies(begin: (p: Pass) => void, view: View, level: number, cover: Cover, cost: Counted, was: (what: string) => void, hides?: Hides | null): void
  /** Makes every program there is of it (kit.ts `tries`). */
  tries(): void
  dispose(): void
}

export function meadow(gl: GL): Meadow {
  let made: { turf: Pass; high: Pass; bloom: Pass; fluff: Pass; fallen: Pass; casts: Pass; darkHigh: Pass; darkBloom: Pass } | null = null
  const programs = () => made ??= {
    turf: pass(gl, BLADE_VERTEX, BLADE_FRAGMENT, [...styled('alp'), 'TURF']), high: pass(gl, BLADE_VERTEX, BLADE_FRAGMENT, [...styled('alp'), 'HIGH']), bloom: pass(gl, BLOOM_VERTEX, BLOOM_FRAGMENT, [...styled('alp'), 'BLOOM']),
    darkHigh: pass(gl, BLADE_VERTEX, NOTHING, [...styled('alp'), 'HIGH', 'DARK']), darkBloom: pass(gl, BLOOM_VERTEX, NOTHING, [...styled('alp'), 'BLOOM', 'DARK']),
    fluff: pass(gl, FLUFF_VERTEX, FLUFF_FRAGMENT, [...styled('alp'), 'FLUFF']),
    fallen: pass(gl, FALLEN_VERTEX, BLADE_FRAGMENT, [...styled('alp'), 'FALLEN']), casts: pass(gl, FALLEN_VERTEX, FALLEN_SHADOW, [...styled('alp'), 'FALLEN', 'CASTS']),
  }
  const springs = stir(gl)
  // What comes up at no door is open.
  const open = (): void => gl.vertexAttrib1f(5, 1)
  let land: World['land'] | null = null, flora: Flora | null = null, tex: WebGLTexture | null = null, most = new Uint8Array(0), least = most, heights = new Float32Array(0), yards = 0
  const shapes = new Map<string, Net>()
  /** Triangles for the card, each corner there only once: what stands in a meadow has three to four triangles to a corner, and each corner asks for wind, light and ground. */
  const card = (data: AllowSharedBufferSource, order: Uint32Array, reads: readonly (readonly [at: number, many: number, from: number])[], each: number): Net => {
    const one = { vao: gl.createVertexArray()!, vbo: gl.createBuffer()!, ebo: gl.createBuffer()!, n: order.length }
    gl.bindVertexArray(one.vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, one.vbo)
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, one.ebo)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW)
    for (const [i, many, from] of reads) {
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, many, gl.FLOAT, false, each * 4, from * 4)
    }
    gl.bindVertexArray(null)
    return one
  }
  /** What one quality has less of than another, all as numbers, so that one can go over into the other: the turf's and the high grass's `Thins`, and how far off the nets of a plant change. */
  const lessOf = (level: number): number[] => {
    const { turf, high } = THINS[level]!
    return [turf.from, turf.to, turf.left, turf.broad, high.from, high.to, high.left, high.broad, ...BLOOM[level]!.near]
  }
  /** What it has now, what it had when it was last told to change, and since when it has been changing to which. */
  const less = { now: lessOf(0), was: lessOf(0), level: -1, since: 0, goes: false }
  let turfs: Thins = THINS[0]!.turf, highs: Thins = THINS[0]!.high, him: V3 | null = null
  /**
   * A machine that gets slower loses what is far off blade by blade, and those that stay get broader meanwhile: nobody sees it go. `whole`: this picture is the first of its kind, or one that waits.
   * How near something is counts from the lens, and by how wide that is open.
   */
  const eases = (view: View, level: number, whole: boolean): void => {
    const to = lessOf(level), time = performance.now()
    if (whole || less.level < 0) Object.assign(less, { now: to, was: to, level, goes: false })
    else {
      if (level !== less.level) Object.assign(less, { was: less.now, level, since: time, goes: true })
      if (less.goes) {
        const u = Math.min(1, (time - less.since) / GOES), k = u * u * (3 - 2 * u)
        less.now = to.map((v, i) => less.was[i]! + (v - less.was[i]!) * k)
        less.goes = u < 1
        if (!less.goes) less.was = less.now
      }
    }
    const own = him ? Math.min(OWN.upto, Math.hypot(him[0] - view.at[0], him[2] - view.at[2])) + OWN.round : 0, zoom = Math.min(3, Math.max(0.7, LENS / view.high))
    const [a, b] = [0, 4].map((i) => {
      const [from, to, left, broad] = less.now.slice(i, i + 4) as [number, number, number, number], near = Math.max(own, from * zoom)
      return { from: near, to: Math.max(near + 8, to * zoom), left, broad }
    }) as [Thins, Thins]
    turfs = a
    highs = b
  }
  /** The nets of a plant now; and while that changes the nearest and the farthest at which one goes over into the next. */
  const nearNow = (): number[] => less.now.slice(8)
  /** How many of the tufts there are so far from the lens: each has a number of its own from 0 to 1, and those with the highest go first (blades.ts). */
  const shareAt = ({ from, to, left }: Thins, d: number): number => {
    const u = Math.min(1, Math.max(0, (d - from) / (to - from)))
    return (1 - (1 - left) * u * u * (3 - 2 * u)) * SHARED
  }
  const thin = (p: Pass, { from, to, left, broad }: Thins): void => gl.uniform4f(p.at('thins'), from, to, left, broad)
  /** So many blades of so many pieces, as triangles. */
  const tuft = (blades: number, bent: number, high = false) => {
    const name = `${blades} ${bent} ${high}`, had = shapes.get(name)
    if (had) return had
    const out: number[] = [], order: number[] = []
    for (let b = 0; b < blades; b++) {
      const first = out.length / 4
      for (const up of jointsOf(bent, high)) out.push(-1, up, b, 0, 1, up, b, 0)
      out.push(0, 1, b, 0)
      for (let i = 0; i < bent; i++) { const o = first + i * 2; if (i < bent - 1) order.push(o, o + 1, o + 3, o, o + 3, o + 2); else order.push(o, o + 1, o + 2) }
    }
    const one = card(new Float32Array(out), Uint32Array.from(order), [[0, 4, 0]], 4)
    shapes.set(name, one)
    return one
  }
  const nets = new Map<string, Net>()
  /** A plant as the card has it, made when it is first asked for. */
  const net = ({ id, draw }: Kind, near: Near, soon = false): Net => {
    const name = `${id} ${near}${soon ? ' soon' : ''}`, had = nets.get(name)
    if (had) return had
    const p = new Plant()
    draw(p, near, soon)
    const { data, ix } = welded(new Uint8Array(Float32Array.from(p.data).buffer), CORNER * 4), one = card(data, ix, [[0, 4, 0], [1, 4, 4], [2, 4, 8], [3, 2, 12]], CORNER)
    nets.set(name, one)
    return one
  }
  /** For each kind and each of its nets the plants that are in the picture. */
  const list_ = () => ({ n: 0, list: new Float32Array(PLANT * 64) })
  const picked = Array.from({ length: ALL.length * 3 }, list_)
  /** The same for each ring of high grass. */
  const sheaves = Array.from({ length: 5 }, list_)
  /** And those that throw a shadow, by kind, and of the high grass. */
  const darks = Array.from({ length: ALL.length + 1 }, () => ({ ...list_(), buffer: gl.createBuffer()! }))
  const stems = target(gl, 'shadow')
  let from: Float32Array | null = null
  const take = (p: ReturnType<typeof list_>, plants: Float32Array, q: number): void => {
    const o = p.n++ * PLANT
    if (o + PLANT > p.list.length) {
      const more = new Float32Array(p.list.length * 2)
      more.set(p.list)
      p.list = more
    }
    p.list[o] = plants[q]!
    p.list[o + 1] = plants[q + 1]!
    p.list[o + 2] = plants[q + 2]!
    p.list[o + 3] = plants[q + 3]!
  }
  /** One shape as often as there are plants in a list, from plant number `first` on. */
  const many = (what: Net, { n, buffer, first = 0 }: { n: number; buffer: WebGLBuffer; first?: number }, cost: Counted): void => {
    gl.bindVertexArray(what.vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.enableVertexAttribArray(4)
    gl.vertexAttribPointer(4, PLANT, gl.FLOAT, false, 0, first * PLANT * 4)
    gl.vertexAttribDivisor(4, 1)
    gl.drawElementsInstanced(gl.TRIANGLES, what.n, gl.UNSIGNED_INT, 0, n)
    cost.triangles += (what.n / 3) * n
    cost.calls++
  }
  /** What of those lists goes to the card: all in one piece, anew in each picture. */
  const sifted = { n: 0, list: new Float32Array(PLANT * 8192), buffer: gl.createBuffer()! }
  /**
   * Of a list that was gathered a metre ago and for a picture a little broader what is in this one: between so many metres from the eye, and no farther beside the picture than it can lean (`reach`; 0: as high as the grass is there). All that could have come into it since had gone to the card until then, and half of the flowers and the
   * grass right before the lens were not in the picture, or there twice, in two nets (2027-01-01). `whole`: all of it, where a tuft is so little that asking is dearer.
   */
  const sift = ({ n, list }: ReturnType<typeof list_>, [ex, , ez]: V3, out: ReturnType<typeof wedge>['out'], from: number, to: number, reach: number, most: number, whole = false, thins: Thins | null = null): { n: number; buffer: WebGLBuffer; first: number } => {
    const first = sifted.n, near = Math.max(0, from) ** 2, far = to * to, plants = list, { layers } = flora!, { side, cell, half } = land!
    if ((first + n) * PLANT > sifted.list.length) {
      const more = new Float32Array(Math.max(sifted.list.length * 2, (first + n) * PLANT))
      more.set(sifted.list)
      sifted.list = more
    }
    const all = sifted.list, sure = thins ? thins.left * SHARED : Infinity, begins = thins ? thins.from * thins.from : 0
    if (whole) {
      all.set(plants.subarray(0, n * PLANT), first * PLANT)
      sifted.n += n
      return { n, buffer: sifted.buffer, first }
    }
    let o = first * PLANT
    for (let q = 0; q < n * PLANT; q += PLANT) {
      const px = plants[q]!, pz = plants[q + 1]!, x = px - ex, z = pz - ez, d = x * x + z * z
      if (d < near || d > far || (plants[q + 2]! >= sure && d > begins && plants[q + 2]! >= shareAt(thins!, Math.sqrt(d)))) continue
      // So far beside it they had been gathered.
      const beside = most + AGAIN.goes + Math.sqrt(d) * BROADER
      if (out(x, z, 0) && out(x, z, Math.min(beside, reach || 1 + (1.15 * MOST * layers[(Math.round((pz + half) / cell) * side + Math.round((px + half) / cell)) * 4]!) / 255))) continue
      all[o] = px
      all[o + 1] = pz
      all[o + 2] = plants[q + 2]!
      all[o + 3] = plants[q + 3]!
      o += PLANT
    }
    sifted.n = o / PLANT
    return { n: sifted.n - first, buffer: sifted.buffer, first }
  }
  /** The first `n` numbers of a list, all of them at once. */
  const lay = (p: ReturnType<typeof list_>, plants: Float32Array, n = plants.length): void => {
    const o = p.n * PLANT
    if (!n) return
    if (o + n > p.list.length) {
      const more = new Float32Array(Math.max(p.list.length * 2, o + n))
      more.set(p.list)
      p.list = more
    }
    p.list.set(n === plants.length ? plants : plants.subarray(0, n), o)
    p.n += n / PLANT
  }
  /** How many numbers of a list belong to plants whose first die is below `share`: they come first. */
  const below = (plants: Float32Array, share: number): number => {
    let [a, b] = [0, plants.length / PLANT]
    while (a < b) {
      const m = (a + b) >> 1
      if (plants[m * PLANT + 2]! < share) a = m + 1
      else b = m
    }
    return a * PLANT
  }
  /** What of the picture is gathered on its own: the plants, the high grass, and whatever throws a shadow. From where each was looked at last. */
  interface Look { x: number; y: number; z: number; ax: number; ay: number; az: number; wide: number; level: number }
  const looks: (Look | null)[] = [null, null, null]
  let turn = 0
  /** Squares that each of them has asked for and that are not sown yet, the nearest last. */
  const waits: { away: number; sow: () => void }[][] = [[], [], []]
  /**
   * Looks which of them are in the picture, if he has gone or turned far enough since the last time; one part of it in a picture, so that none takes long: he is not so fast that the others could not wait for the next two. What is near is asked one by one, what is farther a square at a time: the
   * painter leaves out what is too far or too near (blades.ts, `ringed`). `whole`: this picture has to have all of it, however long that takes; else squares nobody has seen yet come a few in each picture, the farthest a moment later.
   */
  const gather = (w: World, view: View, level_: number, whole: boolean, sun: V3): void => {
    // (While one quality goes over into another all that either of them has is there.)
    const [x, y, z] = view.at, [ax, ay, az] = view.ahead, level = level_ + (less.goes ? 0.5 : 0)
    const until = performance.now() + SOWS.ms
    for (const [part, those] of waits.entries()) if (those.length) {
      while (those.length && (whole || performance.now() < until)) those.pop()!.sow()
      // All of them are there now: look again.
      if (!those.length) looks[part] = null
    }
    for (let i = 0, first = turn; i < looks.length; i++) {
      const part = (first + i) % looks.length, was = looks[part]
      if (was && was.level === level && was.wide === view.wide && Math.hypot(x - was.x, y - was.y, z - was.z) < AGAIN.goes && Math.hypot(ax - was.ax, ay - was.ay, az - was.az) < AGAIN.turns) continue
      looks[part] = { x, y, z, ax, ay, az, wide: view.wide, level }
      const lists = [picked, sheaves, darks][part]!
      for (const p of lists) p.n = 0
      waits[part] = []
      ;[plants, stands, shades][part]!(w, view, level_, whole, sun)
      waits[part]!.sort((a, b) => b.away - a.away)
      if (lists === darks) for (const { n, list, buffer } of darks) if (n) {
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
        gl.bufferData(gl.ARRAY_BUFFER, list.subarray(0, n * PLANT), gl.DYNAMIC_DRAW)
      }
      turn = part + 1
      if (!whole) return
    }
  }
  /** What of the map is in the picture, seen from above: a wedge from the eye on, a little broader than the picture. */
  const wedge = ({ at, ahead, wide, high }: View, broader = BROADER) => {
    const l = Math.hypot(ahead[0], ahead[2]) || 1, [ax, az] = [ahead[0] / l, ahead[2] / l]
    // Half the picture's angle as it lies on the ground, through its lower or its upper corners; looking straight down there are no sides.
    const across = l - high * Math.abs(ahead[1]), open = Math.atan2(wide, Math.max(across, 0.01)) + broader, [c, s] = [Math.cos(open), Math.sin(open)], all = across < 0.25 || open > 1.45
    /** Whether a point, from the eye, lies more than so many metres outside of it. */
    const out = (x: number, z: number, more: number): boolean => !all && (x * ax + z * az) * s - Math.abs(x * az - z * ax) * c < -more
    /** Whether all of a line from there, so far on, lies more than so many metres outside of it, and on one side. */
    const beside = (x: number, z: number, dx: number, dz: number, more: number): boolean => {
      if (all) return false
      const off = (x: number, z: number, side: number): boolean => (x * ax + z * az) * s - side * (x * az - z * ax) * c < -more
      return [1, -1].some((side) => off(x, z, side) && off(x + dx, z + dz, side))
    }
    /** Each square of a size round a point that has something nearer than `to`, and is in the picture. */
    const squares = (size: number, to: number, each: (i: number, j: number, away: number, r: number) => void, ox = at[0], oz = at[2], beside = false): void => {
      const on = (v: number): number => Math.floor(v / size), r = size * 0.71
      for (let j = on(oz - to); j <= on(oz + to); j++) for (let i = on(ox - to); i <= on(ox + to); i++) {
        const mx = (i + 0.5) * size - ox, mz = (j + 0.5) * size - oz, away = Math.hypot(mx, mz)
        if (away - r < to && (beside || !out(mx, mz, r + AGAIN.goes))) each(i, j, away, r)
      }
    }
    return { ax, az, out, beside, squares }
  }
  const plants = (w: World, view: View, level: number, whole: boolean): void => {
    const ends = [BLOOM[level]!.near, ...(less.goes ? [less.was.slice(8)] : [])], [least, near] = [Math.min, Math.max].map((f) => NETS.map((i) => f(...ends.map((e) => e[i]!)))) as [number[], number[]]
    const last = near[2]!, { out, squares } = wedge(view), [ex, , ez] = view.at, { from, left: far } = FEWER
    squares(SQUARE, last, (i, j, away, r) => {
      const yard = yardAt(w, i, j, whole || away < SOWS.near)
      if (!yard) return void waits[0]!.push({ away, sow: () => { yardAt(w, i, j) } })
      // So far off all of it is in the last net, and only the first few of each kind.
      const plain = away - r > Math.max(from, near[1]!) + 16
      for (let n = 0; n < yard.length; n++) {
        const list = yard[n]!, { gone = 1, ends = 1 } = ALL[n]!, k = (n >= LOW ? NEARER : 1) * gone, most = last * k * ends
        if (!list.length || away - r > most) continue
        if (plain) {
          lay(picked[n * 3 + 2]!, list, below(list, far))
          continue
        }
        const nets = NETS.map((step) => [reach(n, step, least)[0], reach(n, step, near)[1]] as const)
        for (let q = 0; q < list.length; q += PLANT) {
          const x = list[q]! - ex, z = list[q + 1]! - ez, d = Math.sqrt(x * x + z * z)
          if (d > most || out(x, z, 1 + AGAIN.goes)) continue
          for (const step of NETS) {
            // Each plant changes its net at a distance of its own, and he rolls on before this is asked again: where it may be either, both are there.
            const net = nets[step]!
            if (d > net[1] * 1.04 + AGAIN.goes || (step && d < net[0] * HANDS - AGAIN.goes) || !net[1]) continue
            // Far off there are fewer, and each is larger, so that a drift keeps its colour.
            if (step === 2 && list[q + 2]! > far + (1 - far) * Math.max(0, 1 - (d / k - from) / 16)) continue
            take(picked[n * 3 + step]!, list, q)
          }
        }
      }
    })
  }
  const stands = (w: World, view: View, level: number, whole: boolean): void => {
    const { out, squares } = wedge(view), [ex, , ez] = view.at, most = { ...highs, left: Math.max(THINS[level]!.high.left, less.was[6]!, less.now[6]!) }
    HIGH.forEach(({ apart, from, to }, n) => {
      const size = n > 2 ? SQUARE * BROAD : SQUARE, first = Math.max(0, from * 0.84 - AGAIN.goes) ** 2, last = (to * 1.04 + AGAIN.goes) ** 2
      squares(size, to, (i, j, away, r) => {
        if (away + r < from * 0.8 - AGAIN.goes) return
        const tufts = tuftsAt(w, i, j, apart, size, whole || away - r < SOWS.near)
        if (!tufts) return void waits[1]!.push({ away, sow: () => { tuftsAt(w, i, j, apart, size) } })
        // Of a whole square so far off the first ones; which of them exactly each blade knows.
        if (n > 1) return lay(sheaves[n]!, tufts, most.left < 1 ? below(tufts, shareAt(most, Math.max(0, away - r - AGAIN.goes))) : tufts.length)
        for (let q = 0; q < tufts.length; q += PLANT) {
          const x = tufts[q]! - ex, z = tufts[q + 1]! - ez, d = x * x + z * z
          if (d < last && d > first && !out(x, z, 2 + AGAIN.goes)) take(sheaves[n]!, tufts, q)
        }
      })
    })
  }
  /** Whoever throws a shadow may stand beside the picture, as long as that falls into it: what grows behind the eye and throws it backwards had been a third of all of it (2027-01-01). */
  const shades = (w: World, view: View, level: number, _whole: boolean, sun: V3): void => {
    if (!SHADE.dots[level]) return
    const { ax, az, squares, beside } = wedge(view), fx = view.at[0] + ax * SHADE.ahead, fz = view.at[2] + az * SHADE.ahead, to = SHADE.half + AGAIN.goes, last = to * to
    const flat = Math.hypot(sun[0], sun[2]) || 1, [dx, dz] = [-sun[0] / flat, -sun[2] / flat], falls = Math.max(sun[1], 0.02) / flat
    /** How far the shadow of whatever stands in a square, so high at the most, comes at the most: to where a ray over its tips is lower than all the ground on the way. */
    const long = (x: number, z: number, size: number, tall: number): number => {
      const top = lies(x, z, x + size, z + size)[1] + tall
      let l = SHADE.half * 3
      for (let i = 0; i < 3; i++) l = Math.min(l, (top - lies(Math.min(x, x + dx * l), Math.min(z, z + dz * l), Math.max(x, x + dx * l) + size, Math.max(z, z + dz * l) + size)[0]) / falls)
      return l
    }
    const those = (list: Float32Array, p: number, inner: boolean, l: number): void => {
      for (let q = 0; q < list.length; q += PLANT) {
        const [x, z] = [list[q]!, list[q + 1]!]
        if ((inner || (x - fx) ** 2 + (z - fz) ** 2 < last) && !beside(x - view.at[0], z - view.at[2], dx * l, dz * l, 1.5 + AGAIN.goes)) take(darks[p]!, list, q)
      }
    }
    squares(SQUARE, to, (i, j, away, r) => {
      const inner = away + r < to, yard = yardAt(w, i, j), long_ = (tall: number): number => long(i * SQUARE, j * SQUARE, SQUARE, tall)
      those(tuftsAt(w, i, j, SHADE.apart[level]!)!, ALL.length, inner, long_(MOST * 1.2))
      for (let n = 0; n < (level ? FLOWERS.length : LOW); n++) if (yard[n]!.length) those(yard[n]!, n, inner, long_(ALL[n]!.tall[1] * 1.35 + 1.2))
    }, fx, fz, true)
  }
  const keep = (w: World, grows: Flora): void => {
    const { side } = w.land, { layers, afar } = grows
    flora = grows
    beds.clear()
    if (tex) gl.deleteTexture(tex)
    land = w.land
    tex = gl.createTexture()
    openTexture(gl, tex)
    const both = new Uint8Array(layers.length * 2)
    both.set(layers)
    both.set(afar, layers.length)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, side, side * 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, both)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k!, v!)
    yards = Math.ceil(side / YARD)
    most = new Uint8Array(yards * yards * 4)
    least = most.slice().fill(255)
    heights = new Float32Array(yards * yards * 2)
    for (let k = 0; k < heights.length; k++) heights[k] = k & 1 ? -Infinity : Infinity
    // Each square with the first points of the next one, or what lies between them would be in neither.
    for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) {
      const y = w.land.y[j * side + i] || 0
      for (const b of j % YARD || !j ? [(j / YARD) | 0] : [j / YARD - 1, j / YARD]) for (const a of i % YARD || !i ? [(i / YARD) | 0] : [i / YARD - 1, i / YARD]) {
        const k = (b * yards + a) * 2
        if (y < heights[k]!) heights[k] = y
        if (y > heights[k + 1]!) heights[k + 1] = y
      }
    }
    for (let k = 0; k < layers.length; k++) {
      const c = k >> 2, i = c % side, j = (c - i) / side, o = (((j / YARD) | 0) * yards + ((i / YARD) | 0)) * 4 + (k & 3), v = layers[k]!
      if (v > most[o]!) most[o] = v
      if (v < least[o]!) least[o] = v
    }
  }
  /** In which row or column of those squares something lies. */
  const square = (v: number): number => Math.min(yards - 1, Math.max(0, Math.floor((v + land!.half) / land!.cell / YARD)))
  /** The most (or the least) there is of a number anywhere in that piece of the map. */
  const inside = (of: Uint8Array, n: number, x0: number, z0: number, x1: number, z1: number, over: (a: number, b: number) => number, from: number): number => {
    const i0 = square(x0), i1 = square(x1), j1 = square(z1)
    let out = from
    for (let j = square(z0); j <= j1; j++) for (let i = i0; i <= i1; i++) out = over(out, of[(j * yards + i) * 4 + n]!)
    return out
  }
  const rung = new Float32Array(RUNGS * 4)
  /** What flowers at the doors of those who are home. */
  let doors: readonly Doorstep[] = []
  const door = gl.createBuffer()!
  /** The clocks that have burst, by where they stand: which way he went, and how many seconds ago. */
  let bald = new Map<string, { x: number; z: number; v: readonly [number, number]; age: number }>()
  const chutes = [parachute(13, 0.007), parachute(9, 0.014, true), parachute(6, 0.024, true), parachute(7, 0.016)].map((data) => {
    const one = { vao: gl.createVertexArray()!, vbo: gl.createBuffer()!, n: data.length / 4 }
    gl.bindVertexArray(one.vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, one.vbo)
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0)
    gl.bindVertexArray(null)
    return one
  })
  const clocks = gl.createBuffer()!
  /** The lowest and the highest ground in that piece of the map: of a small one its corners say it, of a large one the squares it touches, worked out once: asked point by point it had taken three milliseconds of each picture. */
  const lies = (x0: number, z0: number, x1: number, z1: number): readonly [number, number] => {
    if (x1 - x0 < 6 && z1 - z0 < 6) {
      const [a, b, c, d] = [ground(x0, z0), ground(x1, z0), ground(x0, z1), ground(x1, z1)]
      return [Math.min(a, b, c, d) - 0.7, Math.max(a, b, c, d) + 0.7]
    }
    const i0 = square(x0), i1 = square(x1), j1 = square(z1)
    let [low, high] = [Infinity, -Infinity]
    for (let j = square(z0); j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = (j * yards + i) * 2
      if (heights[k]! < low) low = heights[k]!
      if (heights[k + 1]! > high) high = heights[k + 1]!
    }
    return [low - 0.5, high + 0.5]
  }
  /** Rows and columns of something, all that can be in the picture and may have it. */
  function rows(p: Pass, view: View, see: Planes, hides: Hides | null, r: Reach, n: number, cost: Counted, grows: (x0: number, z0: number, x1: number, z1: number) => boolean): void {
    let row: Field | null = null
    const flush = (): void => {
      if (!row) return
      const { x0, z0, wide, deep } = row
      gl.uniform2f(p.at('corner'), x0, z0)
      p.int('across', wide)
      gl.drawElementsInstanced(gl.TRIANGLES, n, gl.UNSIGNED_INT, 0, wide * deep)
      cost.triangles += (n / 3) * wide * deep
      cost.calls++
      row = null
    }
    for (const { x0, z0, wide, deep } of tiles(view, r, PIECES)) {
      const [ax, az, bx, bz] = [x0 * r.apart - REACHES.side, z0 * r.apart - REACHES.side, (x0 + wide) * r.apart + REACHES.side, (z0 + deep) * r.apart + REACHES.side]
      if (!grows(ax, az, bx, bz)) continue
      const [low, high] = lies(ax, az, bx, bz), a: V3 = [ax, low, az], b: V3 = [bx, high + REACHES.up, bz]
      if (!seesBox(see, a, b) || hides?.box(a, b)) continue
      const was = row as Field | null
      if (was && was.z0 === z0 && was.deep === deep && was.x0 + was.wide === x0) was.wide += wide
      else {
        flush()
        row = { x0, z0, wide, deep }
      }
    }
    flush()
  }
  /** Squares of a ring in which a tuft stands, two numbers each, and how high the ground is there; and the box round all of its blades. */
  interface Bed { cells: Int16Array; /** The number of each (`shareAt`), the lowest first. */ own: Float32Array; y: Float32Array; low: V3; high: V3 }
  const PLACES = BED.side * BED.side, order_ = new Uint32Array(PLACES)
  /** Null: nothing grows in it. */
  const beds = new Map<number, Bed | null>()
  /** Bed (i, j) of a ring: no two of them, of whatever quality, stand equally far apart. */
  const bedAt = ({ apart, round }: Ring, nth: number, i: number, j: number): Bed | null => {
    const key = (Math.round(apart * 100) * 8192 + i + 4096) * 8192 + j + 4096, had = beds.get(key)
    if (had !== undefined) return had
    const { side, cell, half } = land!, { layers } = flora!, [x0, z0] = [i * BED.side * apart, j * BED.side * apart], more = round / 2
    // (The card mixes two points of the map for what lies between them: one more all round.)
    const size = BED.side * apart, off = more + cell, all = [x0 - off, z0 - off, x0 + size + off, z0 + size + off] as const
    if (!inside(most, 1, ...all, Math.max, 0) || inside(least, 0, ...all, Math.min, 255) >= STAND) {
      beds.set(key, null)
      return null
    }
    /** Something grows at each point of it, and nowhere is that a stand. */
    const full = inside(least, 1, ...all, Math.min, 255) > 0 && inside(most, 0, ...all, Math.max, 0) < STAND
    /** Which points of the map the card mixes what grows there from. */
    const from = (v: number): number => Math.max(0, Math.floor((v + half) / cell)), to = (v: number): number => Math.min(side - 1, Math.floor((v + half) / cell) + 1)
    let many = 0
    for (let b = 0; b < BED.side; b++) for (let a = 0; a < BED.side; a++) {
      const [x, z] = [x0 + a * apart, z0 + b * apart], [a0, a1, b0, b1] = [from(x - more), to(x + apart + more), from(z - more), to(z + apart + more)]
      let [grows, low] = full ? [1, 0] : [0, 255]
      if (!full) for (let v = b0; v <= b1; v++) for (let u = a0; u <= a1; u++) {
        const k = (v * side + u) * 4
        grows = Math.max(grows, layers[k + 1]!)
        low = Math.min(low, layers[k]!)
      }
      if (!grows || low >= STAND) continue
      // (Its number and its place in the bed in one, so that they can be put in order as plain numbers: there are thousands of beds.)
      order_[many++] = ordered(i * BED.side + a, j * BED.side + b, nth) * 1024 * PLACES + b * BED.side + a
    }
    const list = order_.subarray(0, many).sort(), cells = new Int16Array(many * 2), own = new Float32Array(many), y = new Float32Array(many)
    let [least_, most_] = [Infinity, -Infinity]
    for (let k = 0; k < many; k++) {
      const at = list[k]! % PLACES, a = i * BED.side + (at % BED.side), b = j * BED.side + Math.floor(at / BED.side), high = (y[k] = between((a + 0.5) * apart, (b + 0.5) * apart))
      cells[k * 2] = a
      cells[k * 2 + 1] = b
      own[k] = Math.floor(list[k]! / PLACES) / 1024
      if (high < least_) least_ = high
      if (high > most_) most_ = high
    }
    const reach = more + BED.r, bed = many ? { cells, own, y, low: [x0 - reach, least_ + BED.up - BED.r, z0 - reach] as V3, high: [x0 + size + reach, most_ + BED.up + BED.r, z0 + size + reach] as V3 } : null
    // He goes round all of it, and nobody wants to keep every place he has been at.
    if (beds.size > BED.kept) beds.clear()
    beds.set(key, bed)
    return bed
  }
  const lawns = Array.from({ length: 6 }, () => ({ list: new Int16Array(4096), buffer: gl.createBuffer()! }))
  /** The edges of the picture that go through the bed one is at, four numbers each. */
  const cuts = new Float64Array(20)
  /** A ring of turf: what of it can be in the picture, all with one call. `wedged`: where that is, seen from above. */
  const lawn = (one: Net, nth: number, r: Ring, thins: Thins, view: View, { squares }: ReturnType<typeof wedge>, see: Planes, hides: Hides | null, cost: Counted): void => {
    const own = lawns[nth]!, { apart, round } = r, [ex, , ez] = view.at, ball = BED.r + round / 2 + apart / 2, size = BED.side * apart
    // How near the middle of a tuft's square can be and how far, for one of its blades to be there.
    const off = round * 0.71 + apart * 0.69, from = Math.max(0, r.from * BED.inner - 0.02 - off), to = r.to * BED.outer + off, near = from * from, far = to * to
    let n = 0, { list } = own
    squares(size, to, (i, j, away, half) => {
      if (away + half < from) return
      const bed = bedAt(r, nth, i, j)
      if (!bed) return
      const { cells, own: order, y, low, high } = bed, mx = (low[0] + high[0]) / 2, my = (low[1] + high[1]) / 2, mz = (low[2] + high[2]) / 2, hx = high[0] - mx, hy = high[1] - my, hz = high[2] - mz
      let many = 0
      for (let i = 0; i < see.length; i += 4) {
        const a = see[i]!, b = see[i + 1]!, c = see[i + 2]!, d = a * mx + b * my + c * mz + see[i + 3]!, e = Math.abs(a) * hx + Math.abs(b) * hy + Math.abs(c) * hz
        if (d < -e) return
        if (d > e) continue
        cuts[many] = a; cuts[many + 1] = b; cuts[many + 2] = c; cuts[many + 3] = see[i + 3]! + b * BED.up + ball
        many += 4
      }
      if (hides?.box(low, high)) return
      // Of a bed so far off only the first few; which of them exactly, each blade knows by its own distance.
      const share = shareAt(thins, Math.max(0, away - half))
      let all = y.length
      while (all && order[all - 1]! >= share) all--
      if (n + cells.length > list.length) {
        const more = new Int16Array(list.length * 2)
        more.set(list)
        own.list = list = more
      }
      const rounds = away - half < from || away + half > to
      if (!many && !rounds) {
        list.set(all < y.length ? cells.subarray(0, all * 2) : cells, n)
        n += all * 2
        return
      }
      for (let k = 0; k < all; k++) {
        const a = cells[k * 2]!, b = cells[k * 2 + 1]!, x = (a + 0.5) * apart, z = (b + 0.5) * apart
        if (rounds) {
          const d = (x - ex) * (x - ex) + (z - ez) * (z - ez)
          if (d < near || d > far) continue
        }
        let out = false
        for (let c = 0; c < many && !out; c += 4) out = cuts[c]! * x + cuts[c + 1]! * y[k]! + cuts[c + 2]! * z + cuts[c + 3]! < 0
        if (out) continue
        list[n++] = a
        list[n++] = b
      }
    })
    if (!n) return
    gl.bindVertexArray(one.vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, own.buffer)
    gl.bufferData(gl.ARRAY_BUFFER, list, gl.STREAM_DRAW, 0, n)
    gl.enableVertexAttribArray(4)
    gl.vertexAttribPointer(4, 2, gl.SHORT, false, 0, 0)
    gl.vertexAttribDivisor(4, 1)
    gl.drawElementsInstanced(gl.TRIANGLES, one.n, gl.UNSIGNED_INT, 0, n / 2)
    cost.triangles += (one.n / 3) * (n / 2)
    cost.calls++
  }
  /** How a kind stands, for either of its programs. */
  const stood = (p: Pass, { tall, limp, looks, ages, folds = [0, 0] }: Kind, i: number, larger: number): void => {
    gl.uniform4f(p.at('whose'), i < FLOWERS.length ? (ages ? 0.25 : 0) : i >= LOW ? 2 : 1, limp, ...folds)
    gl.uniform3f(p.at('looks'), ...looks)
    gl.uniform3f(p.at('stands'), tall[0], tall[1], larger)
  }
  /** The ground between its points. */
  const between = (x: number, z: number): number => {
    const { side, cell, half, y } = land!, on = (v: number): number => Math.min(side - 1.001, Math.max(0, (v + half) / cell)), [a, b] = [on(x), on(z)], [i, j] = [Math.floor(a), Math.floor(b)], [u, v] = [a - i, b - j], at = (i: number, j: number): number => y[j * side + i] || 0
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v
  }
  const ground = (x: number, z: number): number => {
    const { side, cell, half, y } = land!
    return y[Math.min(side - 1, Math.max(0, Math.round((z + half) / cell))) * side + Math.min(side - 1, Math.max(0, Math.round((x + half) / cell)))] || 0
  }
  /** Makes a program of it ready, and a ring of blades. */
  const readies = (begin: (p: Pass) => void, cover: Cover) => (p: Pass): void => {
    begin(p)
    me.bind(p)
    bindTexture(gl, 9, cover.depth)
    p.int('cover', 9)
    gl.uniform4f(p.at('covered'), ...cover.at)
  }
  const shaped = (p: Pass, r: Ring, i: number, most = r.bent, high = false): Net => {
    const bent = Math.min(most, r.bent)
    gl.uniform4f(p.at('ring'), r.apart, r.from, r.to, i)
    gl.uniform4f(p.at('shape'), (r.broad * bodyOf(r.bent, high)) / bodyOf(bent, high), r.tall, r.many, r.round)
    return tuft(r.blades, bent, high)
  }
  const me: Meadow = {
    *load(w) {
      if (!w.map.flora || land === w.land) return
      const work = w.map.flora(w)
      for (;;) {
        const step = work.next()
        if (step.done) {
          keep(w, step.value)
          break
        }
        yield
      }
      // What one sees first is sown before one sees it.
      const { at } = w.map.start, on = (v: number): number => Math.floor(v / SQUARE)
      for (let j = on(at[2] - SOON); j <= on(at[2] + SOON); j++) for (let i = on(at[0] - SOON); i <= on(at[0] + SOON); i++) {
        yardAt(w, i, j)
        if (i % 2) yield
      }
      for (const [nth, r] of TURF.entries()) {
        const size = BED.side * r.apart, on = (v: number): number => Math.floor(v / size), to = Math.min(r.to, SOON)
        for (let j = on(at[2] - to); j <= on(at[2] + to); j++) {
          for (let i = on(at[0] - to); i <= on(at[0] + to); i++) bedAt(r, nth, i, j)
          yield
        }
      }
      // And what it is made of: asked for by the first picture, all of it at once, it had taken that forty milliseconds.
      for (const kind of ALL) for (const step of NETS) for (const soon of [false, true]) {
        net(kind, step, soon)
        yield
      }
    },
    has: (w) => land === w.land,
    follow(w, s) {
      if (land !== w.land) for (const _ of me.load(w));
      if (!stems.w) stems.begin(1, 1)
      from = null
      him = s.ride.at
      springs.follow(w, s)
      doors = doorsteps(w, s)
      rung.fill(0)
      const me_ = meadowOf(s)
      me_?.rung.slice(-RUNGS).forEach(({ at, tick }, i) => rung.set([at[0], at[2], (s.tick - tick) / 60, 1], i * 4))
      bald = new Map((me_?.bursts ?? []).filter((b) => s.tick - b.tick < REGROWS).map((b) => [`${b.x} ${b.z}`, { ...b, age: (s.tick - b.tick) / 60 }]))
    },
    bind(p) {
      if (!tex) return
      if (p.at('flora')) {
        bindTexture(gl, SLOTS.flora, tex)
        p.int('flora', SLOTS.flora)
      }
      springs.bind(p, STIR)
      if (p.at('stems')) {
        const slot = p.at('cover') ? STEMS.plants : STEMS.soil
        bindTexture(gl, slot, stems.depth)
        p.int('stems', slot)
        gl.uniform1f(p.at('stemsOn'), +!!from)
        if (from) gl.uniformMatrix4fv(p.at('stemsFrom'), false, from)
      }
      if (p.at('thins')) thin(p, turfs)
      if (p.at('rungs[0]')) gl.uniform4fv(p.at('rungs[0]'), rung)
    },
    shade(w, begin, view, sun, level, cover, cost, whole) {
      const dots = SHADE.dots[level]!
      if (!tex) return
      eases(view, level, whole)
      gather(w, view, level, whole, sun)
      if (!dots) return
      const { darkHigh, darkBloom } = programs(), nobody = forNobody(gl), l = Math.hypot(view.ahead[0], view.ahead[2]) || 1, k = SHADE.ahead / l
      const vp = fromSun(sun, [view.at[0] + view.ahead[0] * k, ground(view.at[0] + view.ahead[0] * k, view.at[2] + view.ahead[2] * k), view.at[2] + view.ahead[2] * k], SHADE.half, SHADE.deep, dots)
      stems.begin(dots, dots)
      gl.clear(gl.DEPTH_BUFFER_BIT)
      gl.enable(gl.DEPTH_TEST)
      gl.enable(gl.POLYGON_OFFSET_FILL)
      gl.polygonOffset(1, 2)
      const ready = (p: Pass): void => {
        begin(p, vp)
        me.bind(p)
        bindTexture(gl, 9, cover.depth)
        p.int('cover', 9)
        gl.uniform4f(p.at('covered'), ...cover.at)
      }
      if (darks[ALL.length]!.n || nobody) {
        ready(darkHigh)
        gl.uniform4f(darkHigh.at('ring'), 1, 0, 1e4, 0)
        gl.uniform4f(darkHigh.at('shape'), 1.7, 1, 1, 0.9)
        thin(darkHigh, THINS[0]!.high)
        if (darks[ALL.length]!.n) many(tuft(6, 2, true), darks[ALL.length]!, cost)
        else token(gl, tuft(6, 2, true).vao)
      }
      ready(darkBloom)
      open()
      gl.uniform4f(darkBloom.at('ring'), 1, 0, 1e4, 0)
      for (const [i, kind] of ALL.entries()) if (darks[i]!.n) {
        stood(darkBloom, kind, i, 1)
        // The plain one of two is enough for that, as on a weaker machine. An ear throws a line and a few specks, whatever it is made of; a clock has its ball only in the last of its nets; a gentian is no higher than the turf, and of a buttercup each has all its heads.
        many(net(kind, PLAINLY.has(kind.id) || level || i >= FLOWERS.length ? 2 : 1, true), darks[i]!, cost)
      }
      if (nobody) token(gl, net(ALL[0]!, 2, true).vao)
      gl.disable(gl.POLYGON_OFFSET_FILL)
      from = vp
    },
    lies(begin, view, level, cover, cost, was, hides = null) {
      if (!tex) return
      const { fallen, casts } = programs(), ready = readies(begin, cover), see = planes(view.vp)
      // The shadows take from the ground's light, and leave alone what the picture knows of it.
      const lies = FALLEN[level]
      if (lies) {
        const old = (x0: number, z0: number, x1: number, z1: number): boolean => inside(most, 0, x0, z0, x1, z1, Math.max, 0) > (1.2 / MOST) * 255 || inside(most, 2, x0, z0, x1, z1, Math.max, 0) > 0.84 * 255
        for (const p of [casts, fallen]) {
          ready(p)
          if (p === casts) {
            gl.enable(gl.BLEND)
            gl.blendFunc(gl.ZERO, gl.SRC_COLOR)
            gl.colorMask(true, true, true, false)
            gl.depthMask(false)
            gl.enable(gl.POLYGON_OFFSET_FILL)
            gl.polygonOffset(-1, -2)
          }
          const one = shaped(p, lies, 0)
          gl.bindVertexArray(one.vao)
          rows(p, view, see, hides, lies, one.n, cost, old)
          if (forNobody(gl)) token(gl, one.vao)
          if (p === casts) {
            gl.disable(gl.POLYGON_OFFSET_FILL)
            gl.depthMask(true)
            gl.colorMask(true, true, true, true)
            gl.disable(gl.BLEND)
          }
        }
        was('what has fallen')
      }
    },
    draw(w, begin, view, level, cover, cost, was, hides = null) {
      if (!tex) return
      const { turf, high, bloom, fluff } = programs(), ready = readies(begin, cover), see = planes(view.vp)
      const { out } = wedge(view, 0), near = nearNow()
      sifted.n = 0
      const fewer = highs.left < 1 ? highs : null
      const grass = HIGH.map(({ from, to, round }, i) => sift(sheaves[i]!, view.at, out, from * BED.inner - 0.02 - round * 0.71, to * BED.outer + round * 0.71, 0, 2, i > 2, i > 2 ? null : fewer)), flowers = picked.map((p, i) => {
        const [from, to] = reach(Math.floor(i / 3), (i % 3) as 0 | 1 | 2, near)
        return sift(p, view.at, out, from * HANDS - 0.05, to * (i % 3 === 2 ? BED.outer : 1) + 0.05, ALL[Math.floor(i / 3)]!.tall[1] * 1.6 + 1, 1)
      })
      gl.bindBuffer(gl.ARRAY_BUFFER, sifted.buffer)
      if (sifted.n) gl.bufferData(gl.ARRAY_BUFFER, sifted.list, gl.STREAM_DRAW, 0, sifted.n * PLANT)
      ready(high)
      thin(high, highs)
      for (const [i, r] of HIGH.entries()) if (grass[i]!.n) many(shaped(high, r, i, BENT.high[level]![i], true), grass[i]!, cost)
      was('high grass')
      ready(turf)
      const wedged = wedge(view)
      thin(turf, turfs)
      for (const [i, r] of TURF.entries()) lawn(shaped(turf, r, i, BENT.turf[level]![i]), i, r, turfs, view, wedged, see, hides, cost)
      was('turf')
      ready(bloom)
      open()
      for (const [i, k] of ALL.entries()) for (const step of [0, 1, 2] as const) {
        const those = flowers[i * 3 + step]!
        if (!those.n) continue
        const one = net(k, step, level > 0)
        stood(bloom, k, i, step === 2 ? 1.7 : 1)
        gl.uniform4f(bloom.at('ring'), 1, ...reach(i, step, near), +(step === 2))
        many(one, those, cost)
      }
      // And at the doors of those who are home: few, and while they come up each picture is another.
      for (const { flower, plants } of doors) {
        const i = FLOWERS.indexOf(flower), n = plants.length / STEP, away = n ? Math.hypot(plants[0]! - view.at[0], plants[1]! - view.at[2]) : Infinity
        for (const step of NETS) {
          const [from, to] = reach(i, step, near)
          if (away > to + DOOR || away < from * HANDS - DOOR || !to) continue
          const one = net(ALL[i]!, step, level > 0)
          stood(bloom, ALL[i]!, i, step === 2 ? 1.7 : 1)
          gl.uniform4f(bloom.at('ring'), 1, from, to, +(step === 2))
          gl.bindVertexArray(one.vao)
          gl.bindBuffer(gl.ARRAY_BUFFER, door)
          gl.bufferData(gl.ARRAY_BUFFER, plants, gl.STREAM_DRAW)
          for (const [at, size, skip] of [[4, PLANT, 0], [5, 1, PLANT * 4]] as const) {
            gl.enableVertexAttribArray(at)
            gl.vertexAttribPointer(at, size, gl.FLOAT, false, STEP * 4, skip)
            gl.vertexAttribDivisor(at, 1)
          }
          gl.drawElementsInstanced(gl.TRIANGLES, one.n, gl.UNSIGNED_INT, 0, n)
          gl.disableVertexAttribArray(5)
          cost.triangles += (one.n / 3) * n
          cost.calls++
        }
      }
      was('flowers and ears')
      // The clocks have their parachutes one by one, unless they have burst (on a weaker machine only those in the two nearer nets); and those fly wherever that was.
      const c = ALL.findIndex((k) => k.id === 'clock'), { tall, limp } = ALL[c]!, stand = (n: Near): number[] => {
        const { n: many, first } = flowers[c * 3 + n]!, { list: all } = sifted, out: number[] = []
        for (let q = first * PLANT; q < (first + many) * PLANT; q += PLANT) if (!bald.has(`${all[q]} ${all[q + 1]}`)) out.push(all[q]!, all[q + 1]!, all[q + 2]!, all[q + 3]!, 0, 0, -1, 0)
        return out
      }
      // They are in the air long after he has left their stalk behind him: so they are looked for where that stands, and not among what is in the picture.
      const flying: number[] = [], storm = +([...bald.values()].filter(({ age }) => age < FLIES).length > 3)
      for (const { x, z, v, age } of bald.values()) if (age < FLIES) {
        const all = yardAt(w, Math.floor(x / SQUARE), Math.floor(z / SQUARE))[c]!
        for (let q = 0; q < all.length; q += PLANT) if (all[q] === x && all[q + 1] === z) flying.push(x, z, all[q + 2]!, all[q + 3]!, v[0], v[1], age, storm)
      }
      let begun = false
      for (const [what, all, from, to] of [[0, stand(0), 0, near[0]!], [1, stand(1), near[0]!, near[1]!], [2, level ? [] : stand(2), near[1]!, near[2]!], [level ? 3 : 0, flying, 0, 1e4]] as const) if (all.length) {
        if (!begun) ready(fluff)
        begun = true
        const { vao, n } = chutes[what]!, each = FLUFFS[what]!
        gl.uniform4f(fluff.at('ring'), 1, from, to, +(what === 2))
        gl.uniform4f(fluff.at('stands'), tall[0], tall[1], limp, each)
        gl.bindVertexArray(vao)
        gl.bindBuffer(gl.ARRAY_BUFFER, clocks)
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(all), gl.STREAM_DRAW)
        for (const i of [0, 1]) {
          gl.enableVertexAttribArray(4 + i)
          gl.vertexAttribPointer(4 + i, 4, gl.FLOAT, false, 32, i * 16)
          gl.vertexAttribDivisor(4 + i, each)
        }
        gl.drawArraysInstanced(gl.TRIANGLES, 0, n, (all.length / 8) * each)
        cost.triangles += (n / 3) * (all.length / 8) * each
        cost.calls++
      }
      if (!begun && forNobody(gl)) {
        ready(fluff)
        token(gl, chutes[0]!.vao)
      }
      was('clocks')
    },
    tries() { programs() },
    dispose() {
      springs.dispose()
      if (tex) gl.deleteTexture(tex)
      tex = land = null
      for (const p of Object.values(made ?? {})) p.dispose()
      made = null
      for (const { vao, vbo, ebo } of [...shapes.values(), ...nets.values()]) {
        gl.deleteVertexArray(vao)
        gl.deleteBuffer(vbo)
        gl.deleteBuffer(ebo)
      }
      for (const { vao, vbo } of chutes) {
        gl.deleteVertexArray(vao)
        gl.deleteBuffer(vbo)
      }
      gl.deleteBuffer(clocks)
      gl.deleteBuffer(door)
      shapes.clear()
      nets.clear()
      for (const { buffer } of [sifted, ...darks, ...lawns]) gl.deleteBuffer(buffer)
      stems.dispose()
    },
  }
  return me
}
