// Everybody but the mouse on the graphics card. Each figure (cast/craft/figure.ts) is made once in three nets; in every picture the bones of all who are there go into one small
// picture of numbers, a row for each, and those of one kind are drawn together. So a flock costs hardly more than one of it.
import '../cast/figures'
import { found, lengthOf } from '../cast/craft/flesh'
import { AFAR, coloursOf, COARSER, FIGURES, MOST_PAINTS, SAID, sculpt, type Figure } from '../cast/craft/figure'
import { FLOATS, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import type { Herd } from '../types'
import { sees, SHARP, type Planes, type View } from './eye'
import { bindTexture, pass, type GL, type Pass } from './gpu'
import type { Counted } from './still'
import { NOTHING } from './surface'
import { BONES, EYES, PAINTS, ROW, SLOTS, STRIDE, TOY_VERTEX } from './toys'

/** A net is fine enough while its meshes are so many pixels wide: then one sees that he is round. For the middle one, and for the coarsest. */
const FAIR = 17, FAR = 12
/** Whoever comes in hundreds (`afar`) is content with nets so much coarser, and with the coarsest of all while half of him is so many pixels high. */
const MODEST = 0.5, TINY = 58
/** Smaller than this nobody misses him. */
const SPECK = 2.2
/** Metres from which on whoever of a herd is out of sight is not even sent to the card. */
const SHADE = 140
/** Milliseconds of a picture for the finer nets, and for those that were missed in the last one; where a picture takes long anyway, a tenth of that. The first few wait for their
 * programs: nobody sees that they wait for this as well. */
const SLICE = 2, MISSED = 7, FIRST = 90, FEW = 3
/** The slot for the picture of bones, and the wool's. */
const RIG = 9, YARN = 8

interface Net { vao: WebGLVertexArrayObject; n: number; drop(): void }
/** Those of one kind that are drawn together: rows `first` to `first + n`. */
interface Band { it: Figure; level: number; his: boolean; seen: boolean; near: boolean; first: number; n: number }
/** `near`: his shadow falls where the sharp one is drawn. */
interface One { it: Figure; level: number; his: boolean; seen: boolean; near: boolean; row: Float32Array }
/** Where one looks from, and what for: `him` who is in the middle of the sharp shadow, `sun` the way to it. */
export interface Looked { view: View; see: Planes; height: number; him: V3; sun: V3; /** The machine cannot keep up: nothing in its finest net. */ slow: boolean }

/** In the fourth number of this colour of a row stands how much its eyes are lamps; in that of the others whether it is kept or uncut (figure.ts `MARK`). */
const LAMP = 1
/** Math.hypot is ten times as slow, and there are hundreds of them. */
const long = (x: number, y: number, z: number): number => Math.sqrt(x * x + y * y + z * z)
/** Where its eyes and its mouth are, and whose ground it stands on. */
function faceOf(r: Float32Array, { face }: Figure, x: number, z: number): void {
  const at = face?.at, mouth = face?.mouth
  let i = EYES * 4
  r[i++] = at?.[0] ?? 0; r[i++] = at?.[1] ?? 0; r[i++] = at?.[2] ?? 0; r[i++] = x
  r[i++] = face?.size ?? 0; r[i++] = (face?.tall ?? 0) * (face?.dots ? -1 : 1); r[i++] = face?.out ?? 0; r[i++] = z
  r[i++] = mouth?.at[0] ?? 0; r[i++] = mouth?.at[1] ?? 0; r[i++] = mouth?.at[2] ?? 0; r[i] = (mouth?.wide ?? 0) * (face?.real ? -1 : 1)
}

export function troupe(gl: GL, yarn: () => WebGLTexture | null) {
  const nets: (Net | undefined)[][] = []
  const dark = pass(gl, TOY_VERTEX, NOTHING)
  let numbers = new Float32Array(ROW * 4 * 32)
  let picture: WebGLTexture | null = null, high = 0
  let bands: Band[] = []
  const all: One[] = []
  let last = performance.now(), pictures = 0
  /** What is being made, and which nets the last picture could have used. */
  let work: Generator<void> | null = null
  const missed = new Map<string, readonly [Figure, number]>()
  /** The next net to make: one that is missed, or else any, the coarser first. */
  function next(): Generator<void> | null {
    const lacks = (it: Figure, level: number): boolean => !nets[it.n]?.[level]
    for (const level of [1, 2]) for (const [it, l] of missed.values()) if (l === level && lacks(it, l)) return net(it, l)
    for (const level of [1, 2]) for (const it of FIGURES) if (lacks(it, level)) return net(it, level)
    return null
  }

  function* net(it: Figure, level: number): Generator<void> {
    const own = (nets[it.n] ??= [])
    if (own[level]) return
    const { data, ix } = yield* sculpt(it, level)
    const vao = gl.createVertexArray()!, corners = gl.createBuffer(), order = gl.createBuffer()
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, corners)
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, order)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW)
    for (const [slot, n, from] of SLOTS) {
      gl.enableVertexAttribArray(slot)
      gl.vertexAttribPointer(slot, n, gl.FLOAT, false, STRIDE, from * 4)
    }
    gl.bindVertexArray(null)
    own[level] = { vao, n: ix.length, drop: () => { gl.deleteVertexArray(vao); gl.deleteBuffer(corners); gl.deleteBuffer(order) } }
    yield
  }
  function draw(p: Pass, { it, first, n }: Band, level: number, cost: Counted): void {
    // The best there is by now.
    const own = nets[it.n], one = own?.[level] ?? own?.[1] ?? own?.[0]
    if (!one) return
    gl.uniform1i(p.at('first'), first)
    gl.bindVertexArray(one.vao)
    gl.drawElementsInstanced(gl.TRIANGLES, one.n, gl.UNSIGNED_INT, 0, n)
    cost.triangles += (one.n / 3) * n
    cost.calls++
  }
  /** The picture of numbers, as many rows as there are figures. */
  function send(rows: number): void {
    if (!picture || rows > high) {
      gl.deleteTexture(picture)
      picture = gl.createTexture()
      high = Math.max(32, rows * 2)
      bindTexture(gl, RIG, picture)
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, ROW, high)
      for (const [what, how] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, what, how)
    }
    bindTexture(gl, RIG, picture)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ROW, rows, gl.RGBA, gl.FLOAT, numbers.subarray(0, rows * ROW * 4))
  }
  return {
    /** Makes everybody as one sees him from afar. The finer nets are made while pictures are being drawn, a little in each, and first of all those that are missed. */
    *load(): Generator<void> {
      for (const it of FIGURES) {
        yield* net(it, 0)
        if (it.afar) yield* net(it, AFAR)
      }
    },
    /** Who is in this picture. `hero`: from that corner on they belong to him. `herds` do not come through the sink. */
    fill(m: Sink, hero: number, { view, see, height, him, sun, slow }: Looked, herds: readonly Herd[] = []): void {
      const begun = performance.now(), lacks = missed.size > 0
      const until = begun + Math.max(lacks ? (pictures++ < FEW ? FIRST : MISSED) : SLICE, Math.min(250, (begun - last) / 10))
      last = begun
      while (performance.now() < until && (work ??= next())) if (work.next().done) work = null
      missed.clear()
      const d = m.data
      let n = 0
      const next_ = (): One => (all[n] ??= { it: FIGURES[0]!, level: 0, his: false, seen: true, near: true, row: new Float32Array(ROW * 4) })
      /** Its bones and its face are in the row: is it large enough to be seen, in which net, and by whom? */
      const takes = (row: One, it: Figure, fx: number, fy: number, fz: number, larger: number): void => {
        const size = it.reach * larger
        const far = long(fx - view.at[0], fy - view.at[1], fz - view.at[2])
        const px = (size * height) / (view.high * Math.max(far - size * 0.5, 0.05))
        if (px < SPECK) return
        row.it = it
        // How many pixels one mesh of a net is wide there.
        const mesh = ((it.cell * COARSER[1] * px) / it.reach / 2 / (it.easy ?? 1)) * (it.afar ? MODEST : 1)
        row.level = it.afar && px < TINY ? AFAR : mesh > FAIR && !slow ? 2 : (mesh * COARSER[0]) / COARSER[1] > FAR ? 1 : 0
        row.seen = sees(see, fx, fy, fz, size)
        if (row.seen && !nets[it.n]?.[row.level]) missed.set(`${it.id} ${row.level}`, [it, row.level])
        const dx = fx - him[0], dy = fy - him[1], dz = fz - him[2], along = dx * sun[0] + dy * sun[1] + dz * sun[2]
        row.near = long(dx - along * sun[0], dy - along * sun[1], dz - along * sun[2]) < SHARP.half * 1.42 + 6 + size
        n++
      }
      for (let i = 0; i < m.n;) {
        const row = next_()
        const f = d[i + FLOATS - 1]! < -500 ? found(d, i, row.row.subarray(BONES * 4)) : null
        if (!f) {
          i += 3 * FLOATS
          continue
        }
        row.his = i >= hero * FLOATS
        const { it, says, also, bones } = f, r = row.row, face = it.face, rest = it.bones[it.names[0]!]!
        const foot = [0, 1, 2].map((a) => bones[a * 4]! * rest[0] + bones[a * 4 + 1]! * rest[1] + bones[a * 4 + 2]! * rest[2] + bones[a * 4 + 3]!) as [number, number, number]
        r.set([...says[0]!, says[1]![2], says[1]![0], says[1]![1], says[2]![0], says[2]![1]], 0)
<<<<<<< HEAD
        faceOf(r, it, foot[0], foot[2])
        for (let c = 0; c < MOST_PAINTS; c++) r.set([...(says[SAID + c] ?? [0, 0, 0]), c === LAMP ? says[2]![2] : also], (PAINTS + c) * 4)
=======
        r.set([...(face?.at ?? [0, 0, 0]), foot[0], face?.size ?? 0, face?.tall ?? 0, face?.out ?? 0, foot[2], ...(face?.mouth?.at ?? [0, 0, 0]), (face?.mouth?.wide ?? 0) * (face?.real ? -1 : 1)], EYES * 4)
        for (let c = 0; c < MOST_PAINTS; c++) r.set([...(says[SAID + c] ?? [0, 0, 0]), c === 1 ? says[2]![2] : also], (PAINTS + c) * 4)
        const size = it.reach * Math.max(Math.hypot(bones[0]!, bones[4]!, bones[8]!), Math.hypot(bones[1]!, bones[5]!, bones[9]!), Math.hypot(bones[2]!, bones[6]!, bones[10]!))
        const far = Math.hypot(foot[0] - view.at[0], foot[1] - view.at[1], foot[2] - view.at[2])
        const px = (size * height) / (view.high * Math.max(far - size * 0.5, 0.05))
>>>>>>> boat/beat-odd~1
        i += lengthOf(it)
        takes(row, it, ...foot, Math.max(Math.hypot(bones[0]!, bones[4]!, bones[8]!), Math.hypot(bones[1]!, bones[5]!, bones[9]!), Math.hypot(bones[2]!, bones[6]!, bones[10]!)))
      }
      for (const { it, at, own, n: many, mien = {} } of herds) {
        const bones = it.names.length, rests = it.names.map((name) => it.bones[name]!), paints = coloursOf(it, mien.paints)
        for (let k = 0; k < many; k++) {
          const from = k * bones * 12, x = at[from]!, y = at[from + 1]!, z = at[from + 2]!
          // Out of sight and so far away not even its shadow is missed.
          if (long(x - view.at[0], y - view.at[1], z - view.at[2]) > SHADE && !sees(see, x, y, z, it.reach * 3)) continue
          const one = next_(), r = one.row
          one.his = false
          r[0] = own[k * 4 + 3]!; r[1] = mien.wide ?? 0; r[2] = mien.open ?? 0; r[3] = mien.smile ?? 0
          r[4] = own[k * 4 + 1]!; r[5] = own[k * 4 + 2]!; r[6] = mien.brow ?? 9; r[7] = own[k * 4]!
          faceOf(r, it, x, z)
          for (let c = 0, i = PAINTS * 4; c < paints.length; c++, i += 4) { const p = paints[c]!; r[i] = p[0]; r[i + 1] = p[1]; r[i + 2] = p[2]; r[i + 3] = c === LAMP ? mien.lamp ?? 0 : 0 }
          for (let b = 0, f = from, m = BONES * 4; b < bones; b++, f += 12) {
            const [u, v, w] = rests[b]!
            for (let a = 0; a < 3; a++, m += 4) {
              const xa = at[f + 3 + a]!, ya = at[f + 6 + a]!, za = at[f + 9 + a]!
              r[m] = xa; r[m + 1] = ya; r[m + 2] = za
              r[m + 3] = at[f + a]! - xa * u - ya * v - za * w
            }
          }
          takes(one, it, x, y, z, Math.max(long(at[from + 3]!, at[from + 4]!, at[from + 5]!), long(at[from + 6]!, at[from + 7]!, at[from + 8]!)))
        }
      }
      const now = all.slice(0, n).sort((a, b) => +a.his - +b.his || a.it.n - b.it.n || a.level - b.level || +b.seen - +a.seen || +b.near - +a.near)
      if (numbers.length < n * ROW * 4) numbers = new Float32Array(n * ROW * 8)
      bands = []
      for (const [k, { it, level, his, seen, near, row }] of now.entries()) {
        numbers.set(row.subarray(0, (BONES + it.names.length * 3) * 4), k * ROW * 4)
        const same = bands.at(-1)
        if (same && same.it === it && same.level === level && same.his === his && same.seen === seen && same.near === near) same.n++
        else bands.push({ it, level, his, seen, near, first: k, n: 1 })
      }
      if (n) send(n)
    },
    /** What throws a shadow there. `wide`: the one that reaches far, with the coarsest nets. */
    shadow(vp: Float32Array, cost: Counted, wide = false): void {
      if (!bands.length) return
      dark.use()
      gl.uniformMatrix4fv(dark.at('vp'), false, vp)
      gl.uniform1i(dark.at('piece'), 0)
      gl.uniform1i(dark.at('rig'), RIG)
      bindTexture(gl, RIG, picture)
      for (const b of bands) if (!b.it.clear && (wide || b.near)) draw(dark, b, b.it.afar ? (wide || b.level !== 2 ? AFAR : 0) : wide ? 0 : Math.max(0, b.level - 1), cost)
    },
    /** `begin` dresses the pass as everything of that picture is dressed. `all`: also who is out of sight, for a mirror or for a piece the arrow carries. */
    show(p: Pass, begin: (p: Pass) => void, his: boolean, cost: Counted, { ghost = 0, behind = 0, everybody = false } = {}): void {
      const mine = bands.filter((b) => b.his === his && (b.seen || everybody))
      if (!mine.length) return
      begin(p)
      bindTexture(gl, RIG, picture)
      bindTexture(gl, YARN, yarn())
      gl.uniform1i(p.at('rig'), RIG)
      gl.uniform1i(p.at('yarn'), YARN)
      gl.uniform1f(p.at('ghost'), ghost)
      gl.uniform1f(p.at('behind'), behind)
      gl.uniform1f(p.at('his'), his ? 1 : 0)
      for (const b of mine) draw(p, b, b.level, cost)
    },
    dispose(): void {
      for (const own of nets) own?.forEach((n) => n?.drop())
      gl.deleteTexture(picture)
      dark.dispose()
    },
  }
}
