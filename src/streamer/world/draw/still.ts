// What stands still: blocks of the map, each uploaded once, and the copies of props, of which only a short list of who
// is in the picture goes to the graphics card each frame.
import { FLOATS, Sink, type RGB, type V3 } from '../../deadwatch/ending/mesh'
import { room, ROOM } from '../ride/careye'
import { type Block, type Copies, type Quat, type State, type World } from '../types'
import { sees, seesBox, type Planes } from './eye'
import { corners, grid, pack, PACKED, type GL, type Pass } from './gpu'
import { MOST_PLACES } from './light'
import { shaped, type Shape, type Tips } from './shapes'

/** Metres a thing is still drawn at for each metre of its size. */
export const SEEN = 95

/** How much of everything a picture wants: its plain versions so much nearer, and things only up to such a part of the way at which they are still seen. */
export interface Much { plain: number; seen: number }
/** As it lies in the shadow round him; and for a shadow far away, for the light from above and what the grass asks, and for a puddle. */
export const NEARBY: Much = { plain: 0.4, seen: 1 }, FAR: Much = { plain: 0.12, seen: 0.6 }, OVER: Much = { plain: 0.3, seen: 0.6 }, PLAINER: Much = { plain: 0.2, seen: 0.6 }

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
    draw(p: Pass, see: Planes, eye: V3, { seen }: Much, cost: Counted, { dark = false, gone }: { dark?: boolean; gone?: string } = {}) {
      let place = NaN
      list.forEach((b, i) => {
        if ((b.flat && dark) || (gone && b.name === gone)) return
        const dx = Math.max(b.low[0] - eye[0], 0, eye[0] - b.high[0]), dz = Math.max(b.low[2] - eye[2], 0, eye[2] - b.high[2])
        if (dx * dx + dz * dz > (b.seen * seen) ** 2 || !seesBox(see, b.low, b.high)) return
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

interface Kind { airy: boolean; shapes: Shape[]; from: number; n: number; r: number; middle: number; seen: number; stands: Stand[] }
/** Copies side by side, asked together whether anybody sees them: numbers `from` to `to`, the ball round all of them, and the largest one's size. */
interface Stand { from: number; to: number; x: number; y: number; z: number; r: number; largest: number }
/** Metres of a square in which they are asked together, and how many at the most. */
const YARD = 28, MANY = 24
const PLAINLY: RGB = [1, 1, 1]
/** Who steps aside for him: how large at least and at the most (m, half), and in how many ticks he is gone and back. */
const BY = { least: 0.45, most: 3.4, goes: 8, back: 18 }
const clamp = (x: number): number => Math.min(1, Math.max(0, x))
/** Nobody's ground is -1 to the shaders. */
const whose = (place: number) => (place < MOST_PLACES ? place : -1)

/** Every prop once, and where its copies stand. `stays`: nobody ever moves one of them. */
export function copies(gl: GL, list: readonly Copies[], stays = false) {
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
  /** Of whoever is in the picture: who, and in which of his shapes. */
  const who = new Uint32Array(Math.max(1, all)), which = new Uint8Array(Math.max(1, all))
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

  function* load(): Generator<void> {
    let from = 0
    const tips: Tips = []
    for (const { prop, at, n, place } of list) {
      const { shapes, r, middle } = yield* shaped(mesh, prop, tips)
      const order = sideBySide(at, n)
      order.forEach((old, i) => {
        const f = (from + i) * 16
        frames.set(at.subarray(old * 15, old * 15 + 15), f)
        frames[f + 15] = whose(place[old]!)
      })
      const kind: Kind = { airy: !prop.solid, shapes, from, n, r, middle, seen: prop.seen ?? 0, stands: [] }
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
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
    gl.bufferData(gl.ARRAY_BUFFER, (mesh.n / FLOATS) * PACKED, gl.STATIC_DRAW)
    corners(gl)
    const some = 6000 * FLOATS
    const along = new Float32Array(mesh.n / FLOATS).fill(-1)
    for (const [at, tip] of tips) along.set(tip, at)
    for (let i = 0; i < mesh.n; i += some) {
      const n = Math.min(some, mesh.n - i)
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
      gl.bufferSubData(gl.ARRAY_BUFFER, (i / FLOATS) * PACKED, pack(mesh.data.subarray(i, i + n), n, along.subarray(i / FLOATS)))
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
  /** Who has stepped out of the picture: how much of him is still there, 0 to 1, and how large he is else (the nine numbers of his axes). */
  const stepped = new Map<number, { k: number; own: Float32Array }>()
  const hides = new Set<number>()
  let small: Stand[] | null = null
  let [stepsAt, looked] = [0, 0]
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
    /** Whatever small thing (a mug, a sign) stands between the eye and him makes itself small, all of it and in a few ticks, and is there again when it is in nobody's way: `him` is null
     * as long as he is in no danger. Bigger things the eye goes round by itself (ride/eye.ts). `tick` as the state counts. */
    steps(eye: V3, him: V3 | null, tick: number) {
      if (!him && !stepped.size) return void (stepsAt = tick)
      finish()
      const gone = Math.max(0, Math.min(10, tick - stepsAt))
      stepsAt = tick
      // Who is in the way it looks for every fourth tick; they go and come in every picture.
      if (!him) hides.clear()
      else if (tick - looked >= 4 || tick < looked) {
        looked = tick
        hides.clear()
        const [dx, dy, dz] = [him[0] - eye[0], him[1] - eye[1], him[2] - eye[2]] as const, long = dx * dx + dy * dy + dz * dz || 1
        small ??= kinds.filter((k) => k.r >= BY.least && k.r <= BY.most).flatMap((k) => k.stands)
        for (const t of small) {
          const ax = t.x - him[0], az = t.z - him[2], near = t.r + 14
          if (ax * ax + az * az > near * near) continue
          for (let i = t.from; i < t.to; i++) {
            const j = i * 4, x = round[j]! - eye[0], y = round[j + 1]! - eye[1], z = round[j + 2]! - eye[2], r = round[j + 3]!
            const u = (x * dx + y * dy + z * dz) / long
            // What is before the lens counts as well; what he is at himself does not.
            if (u < -0.1 || u > 0.86 || r < BY.least || r > BY.most) continue
            const bx = x - dx * u, by = y - dy * u, bz = z - dz * u, room = r * 0.8 + 0.75 * Math.max(0.35, u)
            if (bx * bx + by * by + bz * bz < room * room) hides.add(i)
          }
        }
      }
      for (const i of hides) if (!stepped.has(i)) stepped.set(i, { k: 1, own: frames.slice(i * 16 + 3, i * 16 + 12) })
      let [first, last] = [Infinity, -1]
      for (const [i, it] of stepped) {
        const was = it.k
        it.k = clamp(it.k + (hides.has(i) ? -gone / BY.goes : gone / BY.back))
        if (it.k === was && it.k < 1) continue
        const size = Math.max(0.002, it.k * it.k * (3 - 2 * it.k))
        for (let a = 0; a < 9; a++) frames[i * 16 + 3 + a] = it.own[a]! * size
        first = Math.min(first, i)
        last = Math.max(last, i)
        if (it.k === 1) stepped.delete(i)
      }
      if (last >= 0) this.sent(last + 1, first)
    },
    /** Sends the rows of copies `from` to `upto`. */
    sent(upto = all, from = 0) {
      const first = Math.floor(from / ROW), end = Math.max(first + 1, Math.ceil(upto / ROW))
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, first, ROW * 4, end - first, gl.RGBA, gl.FLOAT, frames, first * ROW * 16)
    },
    /** Whoever is in the picture. */
    draw(p: Pass, see: Planes, eye: V3, { plain, seen }: Much, cost: Counted, most = Infinity) {
      if (!all) return
      finish()
      runs.length = airy.length = 0
      let n = 0
      for (const k of kinds) {
        const { shapes } = k, reach = (k.seen || k.r * SEEN) * seen, end = k.from + Math.min(k.n, most)
        let some = 0
        for (const t of k.stands) {
          const tx = t.x - eye[0], ty = t.y - eye[1], tz = t.z - eye[2], to = Math.min(t.to, end)
          if (t.r < Infinity && (Math.sqrt(tx * tx + ty * ty + tz * tz) > (k.seen || !k.r ? reach : (reach * t.largest) / k.r) + t.r || !sees(see, t.x, t.y, t.z, t.r))) continue
          for (let i = t.from; i < to; i++) {
            const j = i * 4, x = round[j]!, y = round[j + 1]!, z = round[j + 2]!, r = round[j + 3]!
            const dx = x - eye[0], dy = y - eye[1], dz = z - eye[2]
            const far = Math.sqrt(dx * dx + dy * dy + dz * dz)
            if (far > (k.seen || !k.r ? reach : (reach * r) / k.r) + r || !sees(see, x, y, z, r)) continue
            let q = 0
            while (far > shapes[q]!.upto * plain * r) q++
            who[some] = i
            which[some++] = q
          }
        }
        for (let q = 0; some && q < shapes.length; q++) {
          const { first, n: many, and } = shapes[q]!, begun = n
          for (let i = 0; i < some; i++) if (which[i] === q) chosen[n++] = who[i]!
          if (n === begun) continue
          runs.push(first, many, begun, n - begun)
          airy.push(k.airy)
          if (!and) continue
          runs.push(...and, begun, n - begun)
          airy.push(k.airy)
        }
      }
      if (!n) return
      gl.bindVertexArray(vao)
      gl.bindBuffer(gl.ARRAY_BUFFER, list_)
      if (room < n) gl.bufferData(gl.ARRAY_BUFFER, (room = Math.ceil(n * 1.5)) * 4, gl.STREAM_DRAW)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, chosen, 0, n)
      const thin = p.at('airy')
      for (let i = 0; i < runs.length; i += 4) {
        if (thin) gl.uniform1f(thin, +airy[i / 4]!)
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
      let [first, last] = [Infinity, -1]
      const move = (i: number, at: number[], tint?: RGB) => {
        const k = slot[i]!
        if (!all.move(k, at, tint)) return
        first = Math.min(first, k)
        last = Math.max(last, k)
      }
      const put = (i: number, at: V3, q: Quat, k: number, tint?: RGB) => {
        now.add(i)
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
      for (const i of moved) if (!now.has(i)) move(i, standing(w.loose[i]!.at, w.loose[i]!.q))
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
