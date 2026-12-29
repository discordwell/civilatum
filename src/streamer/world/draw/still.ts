// What stands still: blocks of the map, each uploaded once, and the copies of props, of which only a short list of who
// is in the picture goes to the graphics card each frame.
import { FLOATS, Sink, type V3 } from '../../deadwatch/ending/mesh'
import { Distant } from '../../roll/props/kit'
import type { Actor, Block, Copies, Prop, Quat, State, World } from '../types'
import { sees, seesBox, type Planes } from './eye'
import { corners, grid, pack, type GL, type Pass } from './gpu'
import { MOST_PLACES } from './light'

/** Metres a thing is still drawn at for each metre of its size, and from where on its plain version will do. */
const SEEN = 95, PLAIN = 13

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
    draw(p: Pass, see: Planes, eye: V3, cost: Counted) {
      let place = NaN
      list.forEach((b, i) => {
        const dx = Math.max(b.low[0] - eye[0], 0, eye[0] - b.high[0]), dz = Math.max(b.low[2] - eye[2], 0, eye[2] - b.high[2])
        if (dx * dx + dz * dz > b.seen * b.seen || !seesBox(see, b.low, b.high)) return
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

interface Kind { near: [first: number, n: number]; far: [first: number, n: number]; from: number; n: number; r: number; middle: number; seen: number; plain: number }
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
    const run = (draw: () => void): [number, number] => {
      const first = mesh.n / FLOATS
      draw()
      return [first, mesh.n / FLOATS - first]
    }
    for (const { prop, at, n, place } of list) {
      const near = run(() => prop.draw(mesh))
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
        mesh.room(s.n / FLOATS)
        mesh.data.set(s.data.subarray(0, s.n), mesh.n)
        mesh.n += s.n
      })
      for (let i = 0; i < n; i++) {
        const f = (from + i) * 16
        frames.set(at.subarray(i * 15, i * 15 + 15), f)
        frames[f + 15] = whose(place[i]!)
      }
      const kind: Kind = { near, far, from, n, r, middle, seen: prop.seen ?? 0, plain: near[1] - far[1] > near[1] * 0.15 ? PLAIN : Infinity }
      kinds.push(kind)
      for (let i = from; i < from + n; i++) encircle(kind, i)
      from += n
      yield
    }
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
    gl.bufferData(gl.ARRAY_BUFFER, pack(mesh.data, mesh.n), gl.STATIC_DRAW)
    corners(gl)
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
  return {
    *load(): Generator<void> {
      while (loading && !loading.next().done) yield
      loading = null
    },
    frames: () => texture,
    /** Copy number `i` lies elsewhere now; `sent` when all of them have been said. */
    move(i: number, at: ArrayLike<number>) {
      finish()
      for (let k = 0; k < 12; k++) frames[i * 16 + k] = at[k]!
      encircle(kinds.find((k) => i < k.from + k.n)!, i)
    },
    sent() {
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ROW * 4, rows, gl.RGBA, gl.FLOAT, frames)
    },
    /**
     * Whoever is in the picture. `near` 1 is as the eye sees it; less, and more of them are drawn plain, which does for a
     * shadow far away.
     */
    draw(p: Pass, see: Planes, eye: V3, near: number, cost: Counted) {
      if (!all) return
      finish()
      runs.length = 0
      let n = 0
      for (const k of kinds) {
        const seen = k.seen || k.r * SEEN
        for (const plain of [false, true]) {
          const first = n
          for (let i = k.from; i < k.from + k.n; i++) {
            const j = i * 4, x = round[j]!, y = round[j + 1]!, z = round[j + 2]!, r = round[j + 3]!
            const dx = x - eye[0], dy = y - eye[1], dz = z - eye[2]
            const far = Math.sqrt(dx * dx + dy * dy + dz * dz)
            const size = k.r ? r / k.r : 1
            if (far > (k.seen ? k.seen : seen * size) + r || (far > k.plain * r * near) !== plain || !sees(see, x, y, z, r)) continue
            chosen[n++] = i
          }
          if (n > first) runs.push(...(plain ? k.far : k.near), first, n - first)
        }
      }
      if (!n) return
      gl.bindVertexArray(vao)
      gl.bindBuffer(gl.ARRAY_BUFFER, list_)
      if (room < n) gl.bufferData(gl.ARRAY_BUFFER, (room = Math.ceil(n * 1.5)) * 4, gl.STREAM_DRAW)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, chosen, 0, n)
      for (let i = 0; i < runs.length; i += 4) {
        const [first, count, from, many] = [runs[i]!, runs[i + 1]!, runs[i + 2]!, runs[i + 3]!]
        gl.vertexAttribIPointer(4, 1, gl.UNSIGNED_INT, 4, from * 4)
        gl.drawArraysInstanced(gl.TRIANGLES, first, count, many)
        cost.triangles += (count / 3) * many
        cost.calls++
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
    prop: { id, draw: w.loose[who[0]!]!.kind.draw }, n: who.length, place: new Uint8Array(who.length).fill(255),
    at: Float32Array.from(who.flatMap((i) => [...standing(w.loose[i]!.at, w.loose[i]!.q), 1, 1, 1])),
  })))
  let moved = new Set<number>()
  return {
    ...all,
    /** Who has been knocked about since the last picture, and who stands again. */
    follow(s: State) {
      if (!s.loose.length && !moved.size) return
      const now = new Set<number>()
      for (const { i, at, q } of s.loose) {
        now.add(i)
        all.move(slot[i]!, standing(at, q))
      }
      for (const i of moved) if (!now.has(i)) all.move(slot[i]!, standing(w.loose[i]!.at, w.loose[i]!.q))
      moved = now
      all.sent()
    },
  }
}
/** What moves by itself in many copies (Actor.copies): made when first seen, with room for a few more. */
export function flown(gl: GL, w: World) {
  let all: ReturnType<typeof copies> | null = null
  let kinds = new Map<Prop, { from: number; room: number; n: number }>()
  const places = new Map<Actor, number>()
  const placeOf = (a: Actor) => {
    if (!places.has(a)) places.set(a, w.map.places.findIndex((p) => Math.abs(a.at[0] - p.x) <= p.rx && Math.abs(a.at[2] - p.z) <= p.rz))
    return Math.max(-1, places.get(a)!) < 0 ? 255 : places.get(a)!
  }
  const gone = [0, -1e6, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1]
  return {
    /** Where they all are in this picture. True: there are some. */
    follow(s: State): boolean {
      const now = w.actors.flatMap((a) => (s.cast[a.id] !== undefined && a.copies ? a.copies(s.cast[a.id]).map((c) => ({ ...c, place: placeOf(a) })) : []))
      if (!now.length && !all) return false
      const many = new Map<Prop, { n: number; place: number }>()
      for (const { prop, n, place } of now) many.set(prop, { n: (many.get(prop)?.n ?? 0) + n, place })
      if ([...many].some(([prop, { n }]) => (kinds.get(prop)?.room ?? 0) < n)) {
        for (const [prop, { room }] of kinds) many.set(prop, { n: Math.max(room, many.get(prop)?.n ?? 0), place: many.get(prop)?.place ?? 255 })
        all?.dispose()
        kinds = new Map()
        let from = 0
        const list = [...many].map(([prop, { n, place }]): Copies => {
          const room = n > 4 ? Math.ceil(n * 1.3) : n
          kinds.set(prop, { from, room, n: 0 })
          from += room
          return { prop, n: room, place: new Uint8Array(room).fill(place), at: Float32Array.from({ length: room * 15 }, (_, i) => (i % 15 < 12 ? gone[i % 15]! : 1)) }
        })
        all = copies(gl, list)
      }
      const before = new Map([...kinds].map(([prop, k]) => [prop, k.n]))
      for (const k of kinds.values()) k.n = 0
      for (const { prop, at, n } of now) {
        const k = kinds.get(prop)!
        for (let i = 0; i < n; i++) all!.move(k.from + k.n++, at.subarray(i * 12, i * 12 + 12))
      }
      for (const [prop, k] of kinds) for (let i = k.n; i < before.get(prop)!; i++) all!.move(k.from + i, gone)
      all!.sent()
      return true
    },
    frames: () => all!.frames(),
    draw: (...a: Parameters<ReturnType<typeof copies>['draw']>) => all?.draw(...a),
    get any() { return !!all },
    *load(): Generator<void> {},
    dispose() { all?.dispose() },
  }
}
/** The twelve numbers of a frame turned by `q`. */
function standing(o: V3, [x, y, z, w]: Quat): number[] {
  return [...o,
    1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y),
    2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x),
    2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)]
}
