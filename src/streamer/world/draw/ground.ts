// The land and the water on the graphics card: which squares of the land are in the picture and how fine, and the
// pictures its paint is worked out from.
import type { V3 } from '../../deadwatch/ending/mesh'
import type { Land, World } from '../types'
import { seesBox, type Planes } from './eye'
import { paths } from './alp/paths'
import { bindTexture, breath, grid, type GL, type Pass } from './gpu'
import { heightAt } from '../solid'
import { floorNo } from '../solid/floors'
import { openEnds } from './frays'
import { hem } from './hem'
import { FINER, paintwork } from './paintwork'
import type { Counted } from './still'

/** Steps on a side of a square, and up to how many metres the finest are used; each coarser one twice as far. */
const SIDE = 8, FINE = 88
/** Metres under the sea at which nobody looks for the bottom any more. */
const SUNK = 1.2

/** Points of the paint on a side of the squares of which it is known whether any grass grows there. */
const YARD = 16
const GRASS = floorNo('grass')

interface Square { level: number; x: number; z: number; low: number; high: number; below: Square[] }

/** The land as squares in squares, with how low and high each is. What is all hole is not there. */
function squares(land: Land, open: Uint8Array): Square[] {
  const cells = land.side - 1
  const levels = Math.max(0, Math.min(5, Math.ceil(Math.log2(cells / SIDE / 2))))
  const cut = (level: number, x: number, z: number): Square | null => {
    if (x >= cells || z >= cells) return null
    const size = SIDE << level
    const me: Square = { level, x, z, low: Infinity, high: -Infinity, below: [] }
    if (level) {
      for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) {
        const part = cut(level - 1, x + (i * size) / 2, z + (j * size) / 2)
        if (!part) continue
        me.below.push(part)
        me.low = Math.min(me.low, part.low)
        me.high = Math.max(me.high, part.high)
      }
      return me.below.length ? me : null
    }
    let some = false
    for (let j = z; j < Math.min(z + size, cells) && !some; j++) for (let i = x; i < Math.min(x + size, cells); i++) if (!open[j * land.side + i]) some = true
    if (!some) return null
    for (let j = z; j <= Math.min(z + size, cells); j++) for (let i = x; i <= Math.min(x + size, cells); i++) {
      const y = land.y[j * land.side + i]!
      me.low = Math.min(me.low, y)
      me.high = Math.max(me.high, y)
    }
    return me
  }
  const size = SIDE << levels
  const out: Square[] = []
  for (let z = 0; z < cells; z += size) for (let x = 0; x < cells; x += size) {
    const s = cut(levels, x, z)
    if (s) out.push(s)
  }
  return out
}

export function ground(gl: GL, w: World) {
  const { land } = w
  const { side, cell, half } = land
  let heights: WebGLTexture | null = null, bed: WebGLTexture | null = null, floors: WebGLTexture | null = null, places: WebGLTexture | null = null, shares: WebGLTexture | null = null
  let roots: Square[] = []
  let lawns = new Uint8Array(0), yards = 0
  // A height that is not a number is a hole. The squares round it are left out pixel by pixel, and need some height until then.
  const high = land.y.slice()
  const open = new Uint8Array(side * side)
  let holes = false
  for (let j = 0, k = 0; j < side; j++) for (let i = 0; i < side; i++, k++) {
    if (!Number.isNaN(land.y[k]!)) continue
    holes = true
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) if (i >= a && j >= b) open[k - a - b * side] = 1
    let sum = 0, n = 0
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const y = i + a < 0 || i + a >= side ? NaN : land.y[k + a + b * side] ?? NaN
      if (y === y) sum += y, n++
    }
    high[k] = n ? sum / n : 0
  }
  const vao = gl.createVertexArray()!, points = gl.createBuffer()!, index = gl.createBuffer()!, nodes = gl.createBuffer()!
  const list = new Float32Array(4 * 4096)
  const sea = gl.createVertexArray()!, water = gl.createBuffer()!
  let wet = 0, { waters } = w
  /** Where paths end; asked once everything stands. */
  let frays: Float32Array | null = null
  const edges = hem(gl, half, cell, (x, z) => heightAt(land, x, z))

  /** Its shape is there, and with that its shadow. */
  let shaped = false
  function* load(): Generator<void> {
    const due = breath()
    const at = (i: number, j: number) => high[Math.min(side - 1, Math.max(0, j)) * side + Math.min(side - 1, Math.max(0, i))]!
    heights = grid(gl, 'r32f', side, side, high)
    roots = squares({ ...land, y: high }, open)
    const xy: number[] = [], order: number[] = []
    for (let j = 0; j <= SIDE; j++) for (let i = 0; i <= SIDE; i++) xy.push(i, j)
    const p = (i: number, j: number) => j * (SIDE + 1) + i
    for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) order.push(p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i, j), p(i + 1, j + 1), p(i + 1, j))
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, points)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(xy), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(order), gl.STATIC_DRAW)
    gl.bindBuffer(gl.ARRAY_BUFFER, nodes)
    gl.bufferData(gl.ARRAY_BUFFER, list.byteLength, gl.STREAM_DRAW)
    gl.enableVertexAttribArray(4)
    gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 0, 0)
    gl.vertexAttribDivisor(4, 1)
    gl.bindVertexArray(null)
    shaped = true
    yield
    const slope = new Float32Array(side * side * 4)
    for (let j = 0; j < side; j++) {
      for (let i = 0; i < side; i++) {
        const nx = (at(i - 1, j) - at(i + 1, j)) / (2 * cell), nz = (at(i, j - 1) - at(i, j + 1)) / (2 * cell)
        const l = 1 / Math.sqrt(nx * nx + nz * nz + 1), y = at(i, j), o = (j * side + i) * 4
        slope[o] = nx * l
        slope[o + 1] = nz * l
        slope[o + 2] = y
        const r = 4
        slope[o + 3] = (at(i - r, j) + at(i + r, j) + at(i, j - r) + at(i, j + r) + at(i - 3, j - 3) + at(i + 3, j - 3) + at(i - 3, j + 3) + at(i + 3, j + 3)) / 8 - y
      }
      if (due()) yield
    }
    bed = grid(gl, 'rgba16f', side, side, slope, true)
    yield
    const place = new Uint8Array(side * side * 2)
    for (let k = 0; k < side * side; k++) {
      place[k * 2] = land.place[k]!
      place[k * 2 + 1] = open[k]! * 255
    }
    places = w.map.lays ? grid(gl, 'rgba8', side, side, yield* paths(w, place)) : grid(gl, 'rg8', side, side, place)
    const paint = yield* paintwork(w)
    floors = grid(gl, 'rgba8', paint.wide, paint.wide, paint.floors)
    shares = grid(gl, 'rg8', paint.wide, paint.wide, paint.share)
    yield* edges.lay(paint)
    yards = Math.ceil(paint.wide / YARD)
    lawns = new Uint8Array(yards * yards)
    for (let k = 0; k < paint.wide * paint.wide; k++) if (paint.floors[k * 4 + 3] === GRASS) lawns[Math.floor(k / paint.wide / YARD) * yards + Math.floor((k % paint.wide) / YARD)] = 1
    yield
    wet = yield* pour()
  }

  /** The sea to the horizon, and each river cell by cell: x, y, z and which way it flows. */
  function* pour(): Generator<void, number, void> {
    const due = breath()
    const out: number[] = []
    const quad = (x0: number, z0: number, x1: number, z1: number, y: number, flow: (x: number, z: number) => readonly [number, number]) => {
      for (const [x, z] of [[x0, z0], [x0, z1], [x1, z1], [x0, z0], [x1, z1], [x1, z0]] as const) out.push(x, y, z, ...flow(x, z))
    }
    const on = (v: number) => Math.min(side - 1, Math.max(0, Math.round((v + half) / cell)))
    for (const { y, inside, flow, own, box: [x0, z0, x1, z1] = [-half, -half, half, half] } of waters) if (!own) for (let j = on(z0 - cell); j < on(z1 + cell); j++) {
      for (let i = on(x0 - cell); i < on(x1 + cell); i++) {
        const [x, z] = [i * cell - half, j * cell - half]
        if (![0, 1, 2].some((a) => [0, 1, 2].some((b) => inside(x + (a * cell) / 2, z + (b * cell) / 2)))) continue
        const k = j * side + i
        if (!open[k] && Math.min(high[k]!, high[k + 1]!, high[k + side]!, high[k + side + 1]!) > y) continue
        quad(x, z, x + cell, z + cell, y, flow ?? (() => [0, 0]))
      }
      if (due()) yield
    }
    const { sea: level } = w.map
    // In rings, so that the numbers across a triangle stay small near by.
    const bay = w.map.places.find((p) => p.bay)?.bay
    if (level !== null && w.map.ends && bay) {
      // Round a bay that has waves of its own (bay.ts).
      const [x0, z0, x1, z1] = bay.box
      for (const [a, b, c, d] of [[-half, -half, x0, z1], [x0, -half, x1, z0], [x1, -half, half, z1], [-half, z1, half, half]] as const) if (c > a && d > b) quad(a, b, c, d, level, () => [0, 0])
    } else if (level !== null && w.map.ends) quad(-half, -half, half, half, level, () => [0, 0])
    else if (level !== null) for (const r of [400, 6000]) {
      const inner = r === 400 ? 0 : 400
      if (!inner) quad(-r, -r, r, r, level, () => [0, 0])
      else for (const [a, b, c, d] of [[-r, -r, r, -inner], [-r, inner, r, r], [-r, -inner, -inner, inner], [inner, -inner, r, inner]] as const)
        quad(a, b, c, d, level, () => [0, 0])
    }
    gl.bindVertexArray(sea)
    gl.bindBuffer(gl.ARRAY_BUFFER, water)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0)
    gl.enableVertexAttribArray(1)
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12)
    gl.bindVertexArray(null)
    return out.length / 5
  }

  let loading: Generator<void> | null = load()
  const finish = () => {
    if (loading) while (!loading.next().done);
    loading = null
  }
  const least = w.waters.length ? -Infinity : (w.map.sea ?? -Infinity) - SUNK
  return {
    /** `shape`: no more of it than its shadow needs, for as long as nobody sees it. */
    *load(shape = false): Generator<void> {
      while (loading && !(shape && shaped)) {
        if (loading.next().done) loading = null
        else yield
      }
    },
    finish,
    /** The same ground goes on under an island with more on it, and a place that has come since may have brought water along: the trough in the yard had been dry (2027-01-01). */
    *fills(more: World['waters']): Generator<void> {
      if (more.length === waters.length) return
      waters = more
      wet = yield* pour()
    },
    /** For the shaders that ask how high the land is, or what grows there. */
    bind(p: Pass, slot: number) {
      const all = { heights, bed, floors, shares, places }
      Object.entries(all).forEach(([name, tex], i) => {
        const where = p.at(name)
        if (!where) return
        bindTexture(gl, slot + i, tex)
        p.int(name, slot + i)
      })
      p.int('holes', +holes)
      const ends = p.at('ends[0]')
      if (ends) gl.uniform4fv(ends, (frays ??= openEnds(w)))
    },
    draw(see: Planes, eye: V3, cost: Counted) {
      let n = 0
      const visit = (s: Square): void => {
        const size = (SIDE << s.level) * cell
        const [x, z] = [s.x * cell - half, s.z * cell - half]
        if (s.high < least || !seesBox(see, [x, s.low, z], [x + size, s.high, z + size])) return
        const dx = Math.max(x - eye[0], 0, eye[0] - x - size), dz = Math.max(z - eye[2], 0, eye[2] - z - size)
        const turns = FINE * 2 ** (s.level - 1)
        if (s.level && dx * dx + dz * dz < turns * turns) return s.below.forEach(visit)
        if (n >= list.length) return
        list[n++] = s.x
        list[n++] = s.z
        list[n++] = 1 << s.level
        list[n++] = FINE * 2 ** s.level
      }
      roots.forEach(visit)
      if (!n) return
      gl.bindVertexArray(vao)
      gl.bindBuffer(gl.ARRAY_BUFFER, nodes)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, list, 0, n)
      gl.drawElementsInstanced(gl.TRIANGLES, SIDE * SIDE * 6, gl.UNSIGNED_SHORT, 0, n / 4)
      cost.triangles += (n / 4) * SIDE * SIDE * 2
      cost.calls++
    },
    /** What lies along the edges of roads and paths. The pass is in use, with this bound. */
    hem: edges.draw,
    /** Whether a blade of grass grows anywhere in that piece of the map. */
    lawn(x0: number, z0: number, x1: number, z1: number): boolean {
      const on = (v: number): number => Math.min(yards - 1, Math.max(0, Math.floor((((v + half) / cell) * FINER) / YARD)))
      const [i0, i1, j1] = [on(x0), on(x1), on(z1)]
      for (let j = on(z0); j <= j1; j++) for (let i = i0; i <= i1; i++) if (lawns[j * yards + i]) return true
      return false
    },
    /** Whether any of its waters is painted here: on the alp they have a painter of their own. */
    wet: () => wet > 0,
    flood(cost: Counted) {
      if (!wet) return
      gl.bindVertexArray(sea)
      gl.drawArrays(gl.TRIANGLES, 0, wet)
      cost.triangles += wet / 3
      cost.calls++
    },
    dispose() {
      edges.dispose()
      for (const t of [heights, bed, floors, shares, places]) gl.deleteTexture(t)
      for (const b of [points, index, nodes, water]) gl.deleteBuffer(b)
      gl.deleteVertexArray(vao)
      gl.deleteVertexArray(sea)
    },
  }
}
