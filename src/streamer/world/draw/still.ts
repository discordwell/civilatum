// What stands still: blocks of the map, each uploaded once, and the copies of props, of which only a short list of who
// is in the picture goes to the graphics card each frame.
import { FLOATS, Sink, type RGB, type V3 } from '../../deadwatch/ending/mesh'
import { Distant } from '../../roll/props/kit'
import { BEVEL } from '../land/blocks'
import { room, ROOM } from '../ride/careye'
import { STUFF, type Block, type Copies, type Quat, type State, type World } from '../types'
import { fleshed } from '../cast/craft/flesh'
import { sees, seesBox, type Planes } from './eye'
import { corners, grid, pack, PACKED, type GL, type Pass } from './gpu'
import { MOST_PLACES } from './light'

/** Metres a thing is still drawn at for each metre of its size, and from where on its plain version will do. */
export const SEEN = 95, PLAIN = 13
/** In a shadow far away, and under the grass, so much less far. */
export const SHADE = 0.6

export interface Counted { triangles: number; calls: number }

/** All the triangles of the map that are there once. */
export function blocks(gl: GL, list: readonly Block[]) {
  const made: ({ vao: WebGLVertexArrayObject; vbo: WebGLBuffer; n: number } | null)[] = list.map(() => null)
  const make = (i: number) => {
    const { data } = list[i]!
    const vao = gl.createVertexArray()!, vbo = gl.createBuffer()!
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
    gl.bufferData(gl.ARRAY_BUFFER, pack(data, data.length), gl.STATIC_DRAW)
    corners(gl)
    return (made[i] = { vao, vbo, n: data.length / FLOATS })
  }
  return {
    *load(): Generator<void> {
      for (let i = 0; i < list.length; i++) {
        made[i] ?? make(i)
        yield
      }
    },
    /** `dark`: for a shadow. `gone`: whoever has this name is not there. */
    draw(p: Pass, see: Planes, eye: V3, near: number, cost: Counted, { dark = false, gone }: { dark?: boolean; gone?: string } = {}) {
      let place = NaN
      const k = near < 1 ? SHADE : 1
      list.forEach((b, i) => {
        if ((b.flat && dark) || (gone && b.name === gone)) return
        const dx = Math.max(b.low[0] - eye[0], 0, eye[0] - b.high[0]), dz = Math.max(b.low[2] - eye[2], 0, eye[2] - b.high[2])
        if (dx * dx + dz * dz > (b.seen * k) ** 2 || !seesBox(see, b.low, b.high)) return
        const { vao, n } = made[i] ?? make(i)
        if (b.place !== place) gl.uniform1f(p.at('place'), whose((place = b.place)))
        gl.bindVertexArray(vao)
        gl.drawArrays(gl.TRIANGLES, 0, n)
        cost.triangles += n / 3
        cost.calls++
      })
    },
    dispose() {
      for (const m of made) if (m) {
        gl.deleteVertexArray(m.vao)
        gl.deleteBuffer(m.vbo)
      }
    },
  }
}

/** Texels a copy takes in the picture of frames, and copies in a row of it. */
const ROW = 256

interface Kind { airy: boolean; leafy: boolean; near: [first: number, n: number]; far: [first: number, n: number]; from: number; n: number; r: number; middle: number; seen: number; plain: number }
/** Times its size up to which a tree has leaves that stand out from it, and how many coats of them one sees near by. */
const LEAFY = 26, COATS = 4
const PLAINLY: RGB = [1, 1, 1]
/** Nobody's ground is -1 to the shaders. */
const whose = (place: number) => (place < MOST_PLACES ? place : -1)

/** Every prop once, and where its copies stand. */
export function copies(gl: GL, list: readonly Copies[]) {
  const all = list.reduce((sum, c) => sum + c.n, 0)
  const rows = Math.max(1, Math.ceil(all / ROW))
  const frames = new Float32Array(ROW * rows * 16)
  // The middle and the size of each, for the question who is seen.
  const round = new Float32Array(all * 4)
  const kinds: Kind[] = []
  const vao = gl.createVertexArray()!, vbo = gl.createBuffer()!, list_ = gl.createBuffer()!
  let texture: WebGLTexture | null = null
  const mesh = new Sink()
  const chosen = new Uint32Array(Math.max(1, all * 2))
  let room = 0
  const encircle = ({ r, middle }: Kind, i: number) => {
    const f = i * 16
    for (let k = 0; k < 3; k++) round[i * 4 + k] = frames[f + k]! + frames[f + 6 + k]! * middle
    round[i * 4 + 3] = r * Math.hypot(frames[f + 6]!, frames[f + 7]!, frames[f + 8]!)
  }

  function* load(): Generator<void> {
    let from = 0
    const one = new Sink()
    const add = (s: Sink): void => {
      mesh.room(s.n / FLOATS)
      mesh.data.set(s.data.subarray(0, s.n), mesh.n)
      mesh.n += s.n
    }
    const run = (draw: () => void): [number, number] => {
      const first = mesh.n / FLOATS
      draw()
      return [first, mesh.n / FLOATS - first]
    }
    for (const { prop, at, n, place } of list) {
      const near = run(() => {
        one.clear()
        one.bevel = BEVEL
        prop.draw(one)
        add(fleshed(one, 2))
      })
      let [reach, low, high] = [0, Infinity, -Infinity]
      for (let i = near[0] * FLOATS; i < mesh.n; i += FLOATS) {
        const [x, y, z] = [mesh.data[i]!, mesh.data[i + 1]!, mesh.data[i + 2]!]
        low = Math.min(low, y)
        high = Math.max(high, y)
        reach = Math.max(reach, x * x + z * z)
      }
      const middle = near[1] ? (low + high) / 2 : 0
      const r = near[1] ? Math.sqrt(reach + ((high - low) / 2) ** 2) : 0
      const far = run(() => {
        const s = new Distant()
        ;(prop.far ?? prop.draw)(s)
        add(fleshed(s, 0))
      })
      for (let i = 0; i < n; i++) {
        const f = (from + i) * 16
        frames.set(at.subarray(i * 15, i * 15 + 15), f)
        frames[f + 15] = whose(place[i]!)
      }
      let leaves = 0
      for (let i = near[0] * FLOATS + FLOATS - 1; i < (near[0] + near[1]) * FLOATS; i += FLOATS) leaves += +(mesh.data[i] === STUFF.leaves)
      const kind: Kind = { airy: !prop.solid, leafy: leaves > near[1] * 0.3, near, far, from, n, r, middle, seen: prop.seen ?? 0, plain: near[1] - far[1] > near[1] * 0.15 ? (prop.plain && r ? prop.plain / r : PLAIN) : Infinity }
      kinds.push(kind)
      for (let i = from; i < from + n; i++) encircle(kind, i)
      from += n
      yield
    }
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
    gl.bufferData(gl.ARRAY_BUFFER, (mesh.n / FLOATS) * PACKED, gl.STATIC_DRAW)
    corners(gl)
    const some = 6000 * FLOATS
    for (let i = 0; i < mesh.n; i += some) {
      const n = Math.min(some, mesh.n - i)
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
      gl.bufferSubData(gl.ARRAY_BUFFER, (i / FLOATS) * PACKED, pack(mesh.data.subarray(i, i + n), n))
      yield
    }
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, list_)
    gl.enableVertexAttribArray(4)
    gl.vertexAttribIPointer(4, 1, gl.UNSIGNED_INT, 4, 0)
    gl.vertexAttribDivisor(4, 1)
    gl.bindVertexArray(null)
    texture = grid(gl, 'rgba32f', ROW * 4, rows, frames)
    mesh.data = new Float32Array(0)
  }
  let loading: Generator<void> | null = load()
  const finish = () => {
    if (loading) while (!loading.next().done);
    loading = null
  }
  const runs: number[] = []
  const airy: boolean[] = []
  /** Which of the runs have leaves that stand out from them (`coats`). */
  const leafy: number[] = []
  return {
    *load(): Generator<void> {
      while (loading && !loading.next().done) yield
      loading = null
    },
    frames() {
      finish()
      return texture
    },
    /** From number `first` on so many copies of the only kind lie elsewhere now, for each 12 numbers. */
    lay(first: number, at: Float32Array, n: number) {
      finish()
      for (let i = 0; i < n; i++) {
        const f = (first + i) * 16
        for (let k = 0; k < 12; k++) frames[f + k] = at[i * 12 + k]!
        encircle(kinds[0]!, first + i)
      }
    },
    /** Copy number `i` lies elsewhere now, and is so much darker or of another colour; `sent` when all of them have been said. */
    move(i: number, at: ArrayLike<number>, tint: RGB = PLAINLY) {
      finish()
      for (let k = 0; k < 12; k++) frames[i * 16 + k] = at[k]!
      for (let k = 0; k < 3; k++) frames[i * 16 + 12 + k] = tint[k]!
      encircle(kinds.find((k) => i < k.from + k.n)!, i)
    },
    sent(upto = all) {
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ROW * 4, Math.max(1, Math.ceil(upto / ROW)), gl.RGBA, gl.FLOAT, frames)
    },
    /**
     * Whoever is in the picture. `near` 1 is as the eye sees it; less, and more of them are drawn plain and fewer at all, which
     * does for a shadow far away.
     */
    draw(p: Pass, see: Planes, eye: V3, near: number, cost: Counted, most = Infinity) {
      if (!all) return
      finish()
      runs.length = airy.length = 0
      if (near === 1) leafy.length = 0
      let n = 0
      for (const k of kinds) {
        const seen = (k.seen || k.r * SEEN) * (near < 1 ? SHADE : 1)
        for (const plain of [false, true]) {
          const first = n
          let thick = false
          for (let i = k.from; i < k.from + Math.min(k.n, most); i++) {
            const j = i * 4, x = round[j]!, y = round[j + 1]!, z = round[j + 2]!, r = round[j + 3]!
            const dx = x - eye[0], dy = y - eye[1], dz = z - eye[2]
            const far = Math.sqrt(dx * dx + dy * dy + dz * dz)
            const size = k.r ? r / k.r : 1
            if (far > (k.seen ? seen : seen * size) + r || (far > k.plain * r * near) !== plain || !sees(see, x, y, z, r)) continue
            chosen[n++] = i
            if (k.leafy && near === 1 && far < r * LEAFY) thick = true
          }
          if (n > first) {
            runs.push(...(plain ? k.far : k.near), first, n - first)
            airy.push(k.airy)
            if (thick) leafy.push(airy.length - 1)
          }
        }
      }
      if (!n) return
      gl.bindVertexArray(vao)
      gl.bindBuffer(gl.ARRAY_BUFFER, list_)
      if (room < n) gl.bufferData(gl.ARRAY_BUFFER, (room = Math.ceil(n * 1.5)) * 4, gl.STREAM_DRAW)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, chosen, 0, n)
      const thin = p.at('airy')
      if (p.at('coat')) gl.uniform1f(p.at('coat'), 0)
      for (let i = 0; i < runs.length; i += 4) {
        if (thin) gl.uniform1f(thin, +airy[i / 4]!)
        const [first, count, from, many] = [runs[i]!, runs[i + 1]!, runs[i + 2]!, runs[i + 3]!]
        gl.vertexAttribIPointer(4, 1, gl.UNSIGNED_INT, 4, from * 4)
        gl.drawArraysInstanced(gl.TRIANGLES, first, count, many)
        cost.triangles += (count / 3) * many
        cost.calls++
      }
    },
    /**
     * The leaves of the trees that were drawn last, coat over coat, after everything else. Twice: the `rim` of a crown, which keeps its depth, for there is only sky behind
     * it; and all that lies on the crown itself, which has the depth of that one, or every gap between two leaves would be a corner and dark.
     */
    coats(p: Pass, rim: boolean, cost: Counted) {
      if (!leafy.length) return
      gl.bindVertexArray(vao)
      gl.bindBuffer(gl.ARRAY_BUFFER, list_)
      gl.uniform1f(p.at('airy'), 1)
      for (let n = 1; n < COATS; n++) {
        gl.uniform1f(p.at('coat'), rim ? -n : n)
        for (const k of leafy) {
          const [first, count, from, many] = [runs[k * 4]!, runs[k * 4 + 1]!, runs[k * 4 + 2]!, runs[k * 4 + 3]!]
          gl.vertexAttribIPointer(4, 1, gl.UNSIGNED_INT, 4, from * 4)
          gl.drawArraysInstanced(gl.TRIANGLES, first, count, many)
          cost.triangles += (count / 3) * many
          cost.calls++
        }
      }
    },
    dispose() {
      gl.deleteVertexArray(vao)
      gl.deleteBuffer(vbo)
      gl.deleteBuffer(list_)
      gl.deleteTexture(texture)
    },
  }
}

/** Things that can be knocked over are copies too: they stand where the map has them, or lie where the state says. */
export function loose(gl: GL, w: World) {
  const kinds = new Map<string, number[]>()
  w.loose.forEach(({ kind }, i) => kinds.set(kind.id, [...(kinds.get(kind.id) ?? []), i]))
  const order = [...kinds.values()].flat()
  const slot = new Int32Array(w.loose.length)
  order.forEach((i, k) => (slot[i] = k))
  const all = copies(gl, [...kinds].map(([id, who]) => ({
    prop: { id, draw: w.loose[who[0]!]!.kind.draw, far: w.loose[who[0]!]!.kind.far, seen: w.loose[who[0]!]!.kind.seen, plain: w.loose[who[0]!]!.kind.plain }, n: who.length, place: new Uint8Array(who.length).fill(255),
    at: Float32Array.from(who.flatMap((i) => [...standing(w.loose[i]!.at, w.loose[i]!.q), 1, 1, 1])),
  })))
  let moved = new Set<number>()
  return {
    ...all,
    /**
     * Who has been knocked about since the last picture, and who stands again. What is between the eye and him makes itself
     * small (ride/careye.ts), whether it flies there or has always stood there.
     */
    follow(s: State, eye: V3) {
      const lies = new Set<number>(), now = new Set<number>()
      const put = (i: number, at: V3, q: Quat, k: number, tint?: RGB) => {
        now.add(i)
        all.move(slot[i]!, small(standing(at, q), k), tint)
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
      for (const i of moved) if (!now.has(i)) all.move(slot[i]!, standing(w.loose[i]!.at, w.loose[i]!.q))
      if (now.size || moved.size) all.sent()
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
