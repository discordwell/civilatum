// Everybody but the mouse on the graphics card. Each figure (cast/craft/figure.ts) is made once in three nets; in every picture the bones of all who are there go into one small
// picture of numbers, a row for each, and those of one kind are drawn together. So a flock costs hardly more than one of it.
import '../cast/figures'
import { found, lengthOf } from '../cast/craft/flesh'
import { AT, NUMBERS } from '../cast/craft/clay'
import { AFAR, coloursOf, COARSER, FIGURES, MOST_PAINTS, SAID, sculpt, type Figure } from '../cast/craft/figure'
import type { V3 } from '../../deadwatch/ending/mesh'
import type { Herd } from '../types'
import { misses, sees, SHARP, type Falls, type Planes, type View } from './eye'
import { slackOf, type Begin } from './goes'
import { bindTexture, forNobody, openTexture, pass, token, type GL, type Pass } from './gpu'
import { lean } from './lean'
import { spare } from './spare'
import type { Counted } from './still'
import { NOTHING } from './surface'
import { BONES, EYES, GONE, LIT, PAINTS, ROW, SLOTS, STOOD, STRIDE, TOY_VERTEX } from './toys'
import { boxOfOne, HOUSE, type Goings } from './way'

/** A net is fine enough while its meshes are so many pixels wide: then one sees that he is round. For the middle one, and for the coarsest. */
const FAIR = 17, FAR = 12
/** Whoever comes in hundreds (`afar`) is content with nets so much coarser, and with the coarsest of all while half of him is so many pixels high; on a slow machine
 * (58 until 2026-12-30: then 117 birds of the beach, thirty and fifty metres off, had four times the triangles and looked the same). */
const MODEST = 0.5, TINY = 84, TINIER = 120
/** Whoever is smaller than `upto` pixels is content with a net in which corners are one that are no further apart than such a part of his size, about two pixels: a duck of a thousand
 * triangles is one of three hundred then. In the wide shadow, where two pixels are a hand's breadth, so is everybody who is no giant. */
const LEAN = 4, LEANEST = 5, GIANT = 3.6, LEANER = [{ level: LEANEST, upto: 26, part: 1 / 7 }, { level: LEAN, upto: 46, part: 1 / 12 }] as const
/** Further away than so many times his size nobody misses the shadow he throws; on a slow machine; and the same for one of hundreds. A grandstand of cones was a tenth of all
 * triangles for its shadow alone, and a beach of flamingos a quarter. */
const DARK = 70, DARKER = 35, FLOCK = { dark: 40, darker: 12 }
/** Smaller than this nobody misses him. */
const SPECK = 2.2
/** Metres from which on whoever of a herd is out of sight is not even sent to the card. */
const SHADE = 140
/** Milliseconds of a picture for the finer nets that were missed in the last one; where a picture takes long anyway, a tenth of that. The first few wait for their programs: nobody
 * sees that they wait for this as well. All the others are made when there is time (spare.ts). */
const MISSED = 7, FIRST = 90, FEW = 3
/** The slot for the picture of bones, and the wool's. */
const RIG = 9, YARN = 8
/** Whoever is farther than so many metres from where he was has not gone there. In the picture of how far everybody has gone (goes.ts) he is swollen by so much, in metres. */
const LEAPS = 3, SWOLLEN = 0.02
/** Who is in his finest net keeps it, as long as one sees him, until he is so many times as far as he got it (`Figure.close`). */
const KEEPS = 2.6
/** So many of one kind side by side are sent to the card by themselves. */
const CROWD = 24

interface Net { vao: WebGLVertexArrayObject; n: number; drop(): void }
/** Those of one kind that are drawn together: rows `first` to `first + n`. */
interface Band { it: Figure; level: number; his: boolean; seen: boolean; near: boolean; cast: boolean; /** As large as a house. */ huge: boolean; first: number; n: number }
/** One of them as he was drawn: who he is, his row in the picture of bones, where he stands, how large he is, and how many numbers of a sink he took. */
export interface One { it: Figure; row: Float32Array; foot: V3; size: number; long: number }
/** `near`: his shadow falls where the sharp one is drawn; `cast`: one sees it where only the wide one is. */
interface Placed { one: One; level: number; his: boolean; seen: boolean; near: boolean; cast: boolean; huge: boolean; gone: number }
/** Where one looks from, and what for: `him` who is in the middle of the sharp shadow, `sun` the way to it. */
export interface Looked { /** Of his shadow near by: only if it falls into the picture. */ falls?: Falls | null; view: View; see: Planes; height: number; him: V3; sun: V3; /** The machine cannot keep up: nothing in its finest net. */ slow: boolean; /** From so many metres on the lens is so soft that the same will do (still.ts Much). */ blurs?: number; /** A film for a file: its first picture waits for the nets it needs, or everybody in it had corners for half a second. */ waits?: boolean; /** What stands before him goes (way.ts). */ goes: Goings }

/** In the fourth number of this colour of a row stands how bright the lamp in it is, or its eyes are (`Mien`); in that of the others whether it is kept or uncut (figure.ts `MARK`). */
const LAMP = LIT - PAINTS
/** Math.hypot is ten times as slow, and there are hundreds of them. */
const long = (x: number, y: number, z: number): number => Math.sqrt(x * x + y * y + z * z)
/** Where its eyes and its mouth are, and whose ground it stands on. */
function faceOf(r: Float32Array, { face, deep = 0, cell }: Figure, x: number, z: number): void {
  const at = face?.at, mouth = face?.mouth
  let i = EYES * 4
  r[i++] = at?.[0] ?? 0; r[i++] = at?.[1] ?? 0; r[i++] = at?.[2] ?? 0; r[i++] = x
  r[i++] = face?.size ?? 0; r[i++] = (face?.tall ?? 0) * (face?.dots ? -1 : 1); r[i++] = face?.out ?? 0; r[i++] = z
  // Whoever has folds of his own has no painted mouth: there stands how much coarser he throws his shadow than he is.
  r[i++] = mouth?.at[0] ?? (deep && cell * 1.1); r[i++] = mouth?.at[1] ?? 0; r[i++] = mouth?.at[2] ?? 0; r[i] = (mouth?.wide ?? 0) * (face?.real ? -1 : 1)
}

/** Whoever begins at number `at` of a sink, if somebody does. */
export function oneOf(d: Float32Array, at: number, was?: One): One | null {
  const row = was?.row ?? new Float32Array(ROW * 4)
  const f = found(d, at, row.subarray(BONES * 4))
  if (!f) return null
  const { it, says, also, bones } = f, rest = it.bones[it.names[0]!]!
  const foot = [0, 1, 2].map((a) => bones[a * 4]! * rest[0] + bones[a * 4 + 1]! * rest[1] + bones[a * 4 + 2]! * rest[2] + bones[a * 4 + 3]!) as [number, number, number]
  row.set([...says[0]!, says[1]![2], says[1]![0], says[1]![1], says[2]![0], says[2]![1]], 0)
  faceOf(row, it, foot[0], foot[2])
  for (let c = 0; c < MOST_PAINTS; c++) row.set([...(says[SAID + c] ?? [0, 0, 0]), c === LAMP ? says[2]![2] : also], (PAINTS + c) * 4)
  const size = it.reach * Math.max(long(bones[0]!, bones[4]!, bones[8]!), long(bones[1]!, bones[5]!, bones[9]!), long(bones[2]!, bones[6]!, bones[10]!))
  return { it, row, foot, size, long: lengthOf(it) }
}

/** How much of each has gone out of his way, asked in the order in which they were drawn. What somebody wears goes with him: judged by its own size the collar of an ox had stayed in the air when he was gone, for a quarter
 * of a second beside whoever was fished out of the river (2026-12-31). */
export function goers(goes: Goings): (one: One, who: unknown, may: boolean) => number {
  let last = 0
  return (one, who, may) => {
    const { it, foot, size } = one
    if (!it.worn) last = may ? goes.of(who, ...boxOfOne(foot, size), 'lives') : 0
    return last
  }
}

export function troupe(gl: GL, yarn: () => WebGLTexture | null) {
  const nets: (Net | undefined)[][] = []
  const dark = pass(gl, TOY_VERTEX, NOTHING)
  let numbers = new Float32Array(ROW * 4 * 32)
  let picture: WebGLTexture | null = null, high = 0
  /** The one of the picture before, as it was sent: the two change places each time. In which row of it everybody stood, by the numbers he comes with, which are written anew in place; and where, in the how manieth. */
  let other: WebGLTexture | null = null, room = 0, sent = 0
  const stood = new WeakMap<Float32Array, { it: Figure; row: number; foot: V3; n: number; /** The net he was seen in, or -1. */ level: number }>()
  let bands: Band[] = []
  /** Those who do not come through the sink. */
  const flock: One[] = []
  let last = performance.now(), pictures = 0
  /** Which nets the last picture could have used, and the finest that anybody will want. */
  const missed = new Map<string, readonly [Figure, number]>()
  let finest = 2, left = true
  /** Whoever lives on the alp is made there and nowhere else. */
  let alp = false
  const here = (it: Figure): boolean => alp || !it.alp
  /** The next net to make: one that is missed, or else any, the coarser first. */
  function next(): Generator<void> | null {
    const lacks = (it: Figure, level: number): boolean => level <= finest && !nets[it.n]?.[level]
    for (const level of [1, 2]) for (const [it, l] of missed.values()) if (l === level && lacks(it, l)) return net(it, l)
    for (const close of [true, false]) for (const level of [1, 2]) for (const it of FIGURES) if (!!it.close === close && here(it) && lacks(it, level)) return net(it, level)
    left = false
    return null
  }
  const more = spare(next)

  function* net(it: Figure, level: number): Generator<void> {
    const own = (nets[it.n] ??= [])
    if (own[level]) return
    const { data, ix } = yield* sculpt(it, level)
    const corners = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, corners)
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
    const laid = (order: Uint32Array): Net => {
      const vao = gl.createVertexArray()!, list = gl.createBuffer()
      gl.bindVertexArray(vao)
      gl.bindBuffer(gl.ARRAY_BUFFER, corners)
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, list)
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW)
      for (const [slot, n, from] of SLOTS) {
        gl.enableVertexAttribArray(slot)
        gl.vertexAttribPointer(slot, n, gl.FLOAT, false, STRIDE, from * 4)
      }
      gl.bindVertexArray(null)
      return { vao, n: order.length, drop: () => { gl.deleteVertexArray(vao); gl.deleteBuffer(corners); gl.deleteBuffer(list) } }
    }
    own[level] = laid(ix)
    yield
    if (level !== (it.afar ? AFAR : 0)) return
    // An arm and the belly it lies against stay two, for he will lift it; and so do two colours.
    const kind = (i: number): number => {
      const o = i * NUMBERS, [a, b] = [data[o + AT.weights]!, data[o + AT.weights + 1]!], c = 1 - a - b
      return (data[o + AT.bones + (a >= b && a >= c ? 0 : b >= c ? 1 : 2)]! * 64 + data[o + AT.stuff]!) * 4096 + data[o + AT.paints]!
    }
    for (const { level: less, part } of LEANER) own[less] = laid(lean(data.length / NUMBERS, (i, a) => data[i * NUMBERS + AT.place + a]!, ix, it.reach * part, kind).lies)
    yield
  }
  function draw(p: Pass, { it, first, n }: Band, level: number, cost: Counted): void {
    // The best there is by now.
    const own = nets[it.n], one = own?.[level] ?? own?.[1] ?? own?.[0]
    if (!one) return
    p.int('first', first)
    gl.bindVertexArray(one.vao)
    gl.drawElementsInstanced(gl.TRIANGLES, one.n, gl.UNSIGNED_INT, 0, n)
    cost.triangles += (one.n / 3) * n
    cost.calls++
  }
  const someNet = (): WebGLVertexArrayObject | undefined => nets.find((own) => own?.[0])?.[0]?.vao
  /** The picture of numbers, as many rows as there are figures. */
  function send(rows: number): void {
    if (alp) [picture, other, high, room] = [other, picture, room, high]
    if (!picture || rows > high) {
      gl.deleteTexture(picture)
      picture = gl.createTexture()
      high = Math.max(32, rows * 2)
      openTexture(gl, picture)
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, ROW, high)
      // Filled at once: a browser would do it by itself before the first few rows, and says so.
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ROW, high, gl.RGBA, gl.FLOAT, new Float32Array(ROW * high * 4))
      for (const [what, how] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, what, how)
    }
    openTexture(gl, picture)
    // Only as much of each row as he has bones: half a thousand flamingos with three bones each were a megabyte in every picture. A crowd goes by itself, all the others in one piece.
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, ROW)
    let [from, to, wide] = [0, 0, 0]
    const go = (): void => {
      if (to > from) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, from, wide, to - from, gl.RGBA, gl.FLOAT, numbers, from * ROW * 4)
      from = to
      wide = 0
    }
    for (const { it, first, n } of bands) {
      if (n >= CROWD) go()
      wide = Math.max(wide, BONES + it.names.length * 3)
      to = first + n
      if (n >= CROWD) go()
    }
    go()
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0)
  }
  return {
    dark,
    /** Which world this is, before `load`. */
    lives(where: string): void { alp = where.startsWith('alp') },
    /** Makes everybody as one sees him from afar. The finer nets are made while pictures are being drawn, a little in each, and first of all those that are missed. */
    *load(): Generator<void> {
      for (const it of FIGURES) {
        if (!here(it)) continue
        yield* net(it, 0)
        if (it.afar) yield* net(it, AFAR)
      }
    },
    /** Somebody in the last picture has a coarser net than he should have there: the finer one is not made yet. */
    lacks: (): boolean => missed.size > 0,
    /** Who is in this picture. From number `others` on they belong to him. `herds` do not come through the sink. */
    fill(ones: readonly One[], others: number, { view, see, height, him, sun, slow, blurs = Infinity, waits, goes, falls }: Looked, herds: readonly Herd[] = []): void {
      const begun = performance.now()
      if (finest !== (slow ? 1 : 2)) [finest, left] = [slow ? 1 : 2, true]
      if (missed.size) more.now(Math.max(pictures++ < FEW ? FIRST : MISSED, Math.min(250, (begun - last) / 10)))
      else if (left) more.later()
      last = begun
      missed.clear()
      const now: Placed[] = [], goer = goers(goes)
      let birds = 0
      /** Is he large enough to be seen, in which net, and by whom? */
      const place = (one: One, his: boolean, who: unknown = one): void => {
        const { it, foot: [x, y, z], size } = one
        const far = long(x - view.at[0], y - view.at[1], z - view.at[2]), soft = far > blurs, easy = slow || soft
        const px = (size * height) / (view.high * Math.max(far - size * 0.5, 0.05))
        if (px < SPECK) return
        // How many pixels one mesh of a net is wide there.
        const mesh = ((it.cell * COARSER[1] * px) / it.reach / 2 / (it.easy ?? 1)) * (it.afar || soft ? MODEST : 1)
        const coarse = LEANER.find(({ upto }) => px < upto)?.level ?? (it.afar && px < (easy ? TINIER : TINY) ? AFAR : mesh > FAIR && !easy ? 2 : (mesh * COARSER[0] * (it.soon ?? 1)) / COARSER[1] > FAR ? 1 : 0)
        // Whoever sits on his head up there is small, and one looks at him: in the coarsest nets the hedgehog had no quills.
        const seen = sees(see, x, y, z, size), was = it.close ? stood.get(one.row) : undefined
        // (The jackdaw had been made of chips until she filled the picture, and changed before one's eyes: two art directors, 2027-01-02.)
        const close = it.close && !easy && far - size * 0.5 < it.close * (was?.it === it && was.n === sent && was.level === 2 ? KEEPS : 1)
        const level = close ? 2 : his && alp && (coarse === 0 || coarse >= LEAN) ? 1 : coarse
        if (seen && !nets[it.n]?.[level]) missed.set(`${it.id} ${level}`, [it, level])
        const dx = x - him[0], dy = y - him[1], dz = z - him[2], along = dx * sun[0] + dy * sun[1] + dz * sun[2]
        const near = long(dx - along * sun[0], dy - along * sun[1], dz - along * sun[2]) < SHARP.half * 1.42 + 6 + size && (his || !falls || !misses(falls, x, y, z, size, size))
        // Most are higher than they are wide.
        const gone = goer(one, who, !his && !it.stays && seen && far <= goes.far() + size)
        now.push({ one, level, his, seen, near, gone, huge: size * 0.72 > HOUSE, cast: far < size * (it.afar ? (easy ? FLOCK.darker : FLOCK.dark) : easy ? DARKER : DARK) })
      }
      // Whoever is drawn anew in each picture is somebody else in each, and began to go again and again: the jackdaw had stood before him for a second (2027-01-01). On the alp each goes by his name and the how manieth of it he is. On the island it is still as it was.
      const nth = new Map<string, number>()
      for (const [i, one] of ones.entries()) {
        const n = nth.get(one.it.id) ?? 0
        nth.set(one.it.id, n + 1)
        place(one, i >= others, alp ? `${one.it.id} ${n}` : one)
      }
      for (const [h, { it, at, own, n: many, mien = {} }] of herds.entries()) {
        const bones = it.names.length, rests = it.names.map((name) => it.bones[name]!), paints = coloursOf(it, mien.paints)
        for (let k = 0; k < many; k++) {
          const from = k * bones * 12, x = at[from]!, y = at[from + 1]!, z = at[from + 2]!
          // Out of sight and so far away not even its shadow is missed.
          if (long(x - view.at[0], y - view.at[1], z - view.at[2]) > SHADE && !sees(see, x, y, z, it.reach * 3)) continue
          const one = (flock[birds++] ??= { it, row: new Float32Array(ROW * 4), foot: [0, 0, 0], size: 0, long: 0 }), r = one.row
          r[0] = own[k * 4 + 3]!; r[1] = mien.wide ?? 0; r[2] = mien.open ?? 0; r[3] = mien.smile ?? 0
          r[4] = own[k * 4 + 1]!; r[5] = own[k * 4 + 2]!; r[6] = mien.brow ?? 9; r[7] = own[k * 4]!
          faceOf(r, it, x, z)
          for (let c = 0, i = PAINTS * 4; c < paints.length; c++, i += 4) { const p = paints[c]!; r[i] = p[0]; r[i + 1] = p[1]; r[i + 2] = p[2]; r[i + 3] = c === LAMP ? mien.lamp ?? mien.lit ?? 0 : 0 }
          for (let b = 0, f = from, m = BONES * 4; b < bones; b++, f += 12) {
            const [u, v, w] = rests[b]!
            for (let a = 0; a < 3; a++, m += 4) {
              const xa = at[f + 3 + a]!, ya = at[f + 6 + a]!, za = at[f + 9 + a]!
              r[m] = xa; r[m + 1] = ya; r[m + 2] = za
              r[m + 3] = at[f + a]! - xa * u - ya * v - za * w
            }
          }
          one.it = it
          one.foot = [x, y, z]
          one.size = it.reach * Math.max(long(at[from + 3]!, at[from + 4]!, at[from + 5]!), long(at[from + 6]!, at[from + 7]!, at[from + 8]!))
          // Below nothing: from there up the copies are counted (still.ts).
          place(one, false, -1 - h * 1e5 - k)
        }
      }
      now.sort((a, b) => +a.his - +b.his || a.one.it.n - b.one.it.n || a.level - b.level || +b.seen - +a.seen || +b.near - +a.near || +b.cast - +a.cast || +b.huge - +a.huge)
      const n = now.length
      if (numbers.length < n * ROW * 4) numbers = new Float32Array(n * ROW * 8)
      bands = []
      for (const [k, { one: { it, row, foot }, level, his, seen, near, cast, huge, gone }] of now.entries()) {
        numbers.set(row.subarray(0, (BONES + it.names.length * 3) * 4), k * ROW * 4)
        numbers[(k * ROW + GONE) * 4 + 3] = gone
        const same = bands.at(-1)
        if (same && same.it === it && same.level === level && same.his === his && same.seen === seen && same.near === near && same.cast === cast && same.huge === huge) same.n++
        else bands.push({ it, level, his, seen, near, cast, huge, first: k, n: 1 })
        if (!alp) continue
        const was = stood.get(row), goes_ = !!was && was.it === it && was.n === sent && long(was.foot[0] - foot[0], was.foot[1] - foot[1], was.foot[2] - foot[2]) < LEAPS
        numbers[(k * ROW + STOOD) * 4 + 3] = goes_ ? was.row + 1 : 0
        if (was) [was.it, was.row, was.foot, was.n, was.level] = [it, k, foot, sent + 1, seen ? level : -1]
        else stood.set(row, { it, row: k, foot, n: sent + 1, level: seen ? level : -1 })
      }
      if (waits) for (const [it, level] of missed.values()) for (const making = net(it, level); !making.next().done;);
      if (n) send(n)
      sent++
    },
    /** What throws a shadow there. `wide`: the one that reaches far, with the coarsest nets; `plain`: with those also near him and of whoever is a giant, but for who is his. */
    shadow(vp: Float32Array, cost: Counted, wide = false, plain = false): void {
      if (!bands.length) return
      dark.use()
      gl.uniformMatrix4fv(dark.at('vp'), false, vp)
      dark.int('piece', 0)
      dark.int('rig', RIG)
      bindTexture(gl, RIG, picture)
      for (const b of bands) if (!b.it.clear && (wide ? b.cast : b.near)) {
        const { it, level } = b
        draw(dark, b, (wide || (plain && !b.his)) && (plain || it.reach < GIANT) ? Math.max(LEAN, plain && wide ? LEANEST : 0) : level >= LEAN ? level : it.afar ? (wide || level !== 2 ? AFAR : 0) : wide ? 0 : Math.max(0, level - 1), cost)
      }
    },
    /** `begin` dresses the pass as everything of that picture is dressed. `all`: also who is out of sight, for a mirror or for a piece the arrow carries.
     * `plain`: with the coarsest nets, for a small picture. `veil`: says before each kind whether it covers him or he is seen through it (paint.ts). */
    show(p: Pass, begin: (p: Pass) => void, his: boolean, cost: Counted, { ghost = 0, behind = 0, everybody = false, plain = false, veil }: { ghost?: number; behind?: number; everybody?: boolean; plain?: boolean; veil?: (covers: boolean) => void } = {}): void {
      const mine = bands.filter((b) => b.his === his && (b.seen || everybody))
      if (!mine.length && !forNobody(gl)) return
      begin(p)
      bindTexture(gl, RIG, picture)
      bindTexture(gl, YARN, yarn())
      p.int('rig', RIG)
      p.int('yarn', YARN)
      gl.uniform1f(p.at('ghost'), ghost)
      gl.uniform1f(p.at('behind'), behind)
      gl.uniform1f(p.at('his'), his ? 1 : 0)
      // Whoever is as large as a house keeps his stripes even in a puddle.
      for (const b of mine) {
        veil?.(!b.huge)
        draw(p, b, !plain || b.level === LEANEST || b.it.reach >= GIANT ? b.level : LEAN, cost)
      }
      if (!mine.length) token(gl, someNet())
    },
    /** Whoever one sees, as he is, with how he was (goes.ts). */
    went(p: Pass, begin: Begin, cost: Counted): void {
      const those = bands.filter((b) => b.seen)
      if ((!those.length || !other) && !forNobody(gl)) return
      begin(p, slackOf(SWOLLEN, 1))
      gl.uniform1f(p.at('swells_'), SWOLLEN)
      bindTexture(gl, RIG, picture)
      bindTexture(gl, RIG + 1, other)
      p.int('rig', RIG)
      p.int('rig0', RIG + 1)
      for (const b of those) {
        gl.uniform2f(p.at('slack'), ...slackOf(SWOLLEN, b.it.reach * 0.4))
        draw(p, b, b.level >= LEAN ? b.level : b.it.afar ? AFAR : 0, cost)
      }
      if (!those.length) token(gl, someNet())
    },
    dispose(): void {
      for (const own of nets) own?.forEach((n) => n?.drop())
      gl.deleteTexture(picture)
      gl.deleteTexture(other)
      dark.dispose()
    },
  }
}
