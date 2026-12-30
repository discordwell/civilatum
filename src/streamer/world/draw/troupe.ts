// Everybody but the mouse on the graphics card. Each figure (cast/craft/figure.ts) is made once in three nets; in every picture the bones of all who are there go into one small
// picture of numbers, a row for each, and those of one kind are drawn together. So a flock costs hardly more than one of it.
import '../cast/figures'
import { found, lengthOf } from '../cast/craft/flesh'
import { FIGURES, MOST_PAINTS, SAID, sculpt, type Figure } from '../cast/craft/figure'
import { FLOATS, type Sink } from '../../deadwatch/ending/mesh'
import { sees, type Planes, type View } from './eye'
import { bindTexture, pass, type GL, type Pass } from './gpu'
import type { Counted } from './still'
import { NOTHING } from './surface'
import { BONES, EYES, PAINTS, ROW, SLOTS, STRIDE, TOY_VERTEX } from './toys'

/** So many pixels high a figure has to be for the finest net, and for the middle one. */
const FINE = 330, FAIR = 88
/** Smaller than this nobody misses him. */
const SPECK = 2.2
/** Milliseconds of each of the first pictures for the finest nets; where a picture takes long anyway, a tenth of that. */
const SLICE = 2
/** The slot for the picture of bones, and the wool's. */
const RIG = 9, YARN = 8

interface Net { vao: WebGLVertexArrayObject; n: number; drop(): void }
/** Those of one kind that are drawn together: rows `first` to `first + n`. */
interface Band { it: Figure; level: number; his: boolean; seen: boolean; first: number; n: number }
interface One { it: Figure; level: number; his: boolean; seen: boolean; row: Float32Array }

export function troupe(gl: GL, yarn: () => WebGLTexture | null) {
  const nets: (Net | undefined)[][] = []
  const dark = pass(gl, TOY_VERTEX, NOTHING)
  let numbers = new Float32Array(ROW * 4 * 32)
  let picture: WebGLTexture | null = null, high = 0
  let bands: Band[] = []
  const all: One[] = []
  let last = performance.now()
  let finer: Generator<void> | null = (function* () { for (const it of FIGURES) yield* net(it, 2) })()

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
    const one = nets[it.n]?.[level] ?? nets[it.n]?.[1]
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
    /** Makes everybody, the coarse nets first; the finest are made while the first pictures are being drawn, a little in each. */
    *load(): Generator<void> {
      for (let level = 0; level < 2; level++) for (const it of FIGURES) yield* net(it, level)
    },
    /** Who is in this picture. `hero`: from that corner on they belong to him. */
    fill(m: Sink, hero: number, view: View, see: Planes, height: number, slow: boolean): void {
      const now_ = performance.now(), until = now_ + Math.max(SLICE, Math.min(250, (now_ - last) / 10))
      last = now_
      while (finer && performance.now() < until) if (finer.next().done) finer = null
      const d = m.data
      let n = 0
      for (let i = 0; i < m.n;) {
        const row = (all[n] ??= { it: FIGURES[0]!, level: 0, his: false, seen: true, row: new Float32Array(ROW * 4) })
        const f = d[i + FLOATS - 1]! < -500 ? found(d, i, row.row.subarray(BONES * 4)) : null
        if (!f) {
          i += 3 * FLOATS
          continue
        }
        row.his = i >= hero * FLOATS
        const { it, says, also, bones } = f, r = row.row, face = it.face, rest = it.bones[it.names[0]!]!
        const foot = [0, 1, 2].map((a) => bones[a * 4]! * rest[0] + bones[a * 4 + 1]! * rest[1] + bones[a * 4 + 2]! * rest[2] + bones[a * 4 + 3]!) as [number, number, number]
        r.set([...says[0]!, says[1]![2], says[1]![0], says[1]![1], says[2]![0], says[2]![1]], 0)
        r.set([...(face?.at ?? [0, 0, 0]), foot[0], face?.size ?? 0, face?.tall ?? 0, face?.out ?? 0, foot[2], ...(face?.mouth?.at ?? [0, 0, 0]), (face?.mouth?.wide ?? 0) * (face?.real ? -1 : 1)], EYES * 4)
        for (let c = 0; c < MOST_PAINTS; c++) r.set([...(says[SAID + c] ?? [0, 0, 0]), also], (PAINTS + c) * 4)
        const size = it.reach * Math.max(Math.hypot(bones[0]!, bones[4]!, bones[8]!), Math.hypot(bones[1]!, bones[5]!, bones[9]!), Math.hypot(bones[2]!, bones[6]!, bones[10]!))
        const far = Math.hypot(foot[0] - view.at[0], foot[1] - view.at[1], foot[2] - view.at[2])
        const px = (size * height) / (view.high * Math.max(far - size * 0.5, 0.05))
        i += lengthOf(it)
        if (px < SPECK) continue
        row.it = it
        row.level = px > FINE && !slow ? 2 : px > FAIR ? 1 : 0
        row.seen = sees(see, ...foot, size)
        n++
      }
      const now = all.slice(0, n).sort((a, b) => +a.his - +b.his || a.it.n - b.it.n || a.level - b.level || +b.seen - +a.seen)
      if (numbers.length < n * ROW * 4) numbers = new Float32Array(n * ROW * 8)
      bands = []
      for (const [k, { it, level, his, seen, row }] of now.entries()) {
        numbers.set(row.subarray(0, (BONES + it.names.length * 3) * 4), k * ROW * 4)
        const same = bands.at(-1)
        if (same && same.it === it && same.level === level && same.his === his && same.seen === seen) same.n++
        else bands.push({ it, level, his, seen, first: k, n: 1 })
      }
      if (n) send(n)
    },
    /** What throws a shadow there: `plain` with the coarsest nets. */
    shadow(vp: Float32Array, cost: Counted, plain = false): void {
      if (!bands.length) return
      dark.use()
      gl.uniformMatrix4fv(dark.at('vp'), false, vp)
      gl.uniform1i(dark.at('piece'), 0)
      gl.uniform1i(dark.at('rig'), RIG)
      bindTexture(gl, RIG, picture)
      for (const b of bands) draw(dark, b, plain ? 0 : Math.max(0, b.level - 1), cost)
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
