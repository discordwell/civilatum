// What lies on the card of the light that comes back: the bricks, and the index that says for each square of the map which of them counts there (glsl.ts reads it).
import type { V3 } from '../../../types'
import { bindTexture, openTexture, type GL, type Pass } from '../../gpu'
import { SLOTS } from '../../slots'
import { ACROSS, DEEP, HIGH, INDEX, LAYER, LAYERS, MOST, ROOM, WIDE } from './glsl'

/** A brick as the crew says it: in one number its size (0 to 3) and where it is, counted in bricks of its size (rust/src/points.rs). */
export type Brick = number
/** Squares on a side of a brick of each size. */
const SIZES = [1, 2, 4, 16] as const
export const sizeOf = (b: Brick): 0 | 1 | 2 | 3 => (b >>> 30) as 0
/** The squares it covers: where it begins along x, y and z, and how many on a side. */
export function squaresOf(b: Brick): readonly [x: number, y: number, z: number, wide: number] {
  const wide = SIZES[sizeOf(b)]
  return [(b & 1023) * wide, ((b >>> 20) & 1023) * wide, ((b >>> 10) & 1023) * wide, wide]
}
/** Bricks of one size that are asked for together, for neighbours have points in common: up to eight, in a cube; its middle on the map, and half a side of it. */
export interface Cube { bricks: Brick[]; mid: V3; half: number }
export function* cubes(bricks: Uint32Array): Generator<void, Cube[]> {
  const groups = new Map<number, Brick[]>()
  for (let i = 0; i < bricks.length; i++) {
    const b = bricks[i]!, k = sizeOf(b) === 3 ? 0 : 1, id = ((sizeOf(b) * 1024 + (((b >>> 20) & 1023) >> k)) * 1024 + (((b >>> 10) & 1023) >> k)) * 1024 + ((b & 1023) >> k), some = groups.get(id)
    if (some) some.push(b)
    else groups.set(id, [b])
    if (i % 500 === 499) yield
  }
  yield
  return [...groups.values()].map((some) => {
    const at = some.map(squaresOf), low = [0, 1, 2].map((a) => Math.min(...at.map((s) => s[a]!))), high = [0, 1, 2].map((a) => Math.max(...at.map((s) => s[a]! + s[3])))
    return { bricks: some, mid: low.map((v, a) => ((v + high[a]!) / 2) * 4 + ROOM.low[a]!) as unknown as V3, half: (high[0]! - low[0]!) * 2 }
  })
}
/** Texels of a brick along x, bricks there is room for, and how many of them lie in a row. */
const LONG = 6 * ACROSS, ROW = WIDE / LONG
export const ROOMS = LAYERS * LAYER
/** Squares whose index lies in one layer of the picture. */
const EACH = WIDE * HIGH

export function card(gl: GL) {
  let tex: WebGLTexture | null = null
  /** In each row a bit for each place that is free; and the first row that may have one. */
  const free = new Uint8Array(ROOMS / ROW)
  /** The index, which of its layers the card does not know yet, where each brick lies, and how many squares ask each place. */
  const index = new Uint8Array(INDEX * EACH * 4), dirty = new Set<number>(), slots = new Map<Brick, number>(), asked = new Uint16Array(ROOMS)
  /** For each place, how much comes back in its brick, all ways together, and how much of the sky it has: for the page itself, which cannot read what lies on the card. */
  const means = new Float32Array(ROOMS * 2)
  /** Places for so many bricks side by side, or null: then each of them gets one for itself. */
  const places = (many: number): number | null => {
    const bits = (1 << many) - 1
    for (let row = 0; row < free.length; row++) if (free[row]) for (let i = 0; i + many <= ROW; i++) if (((free[row]! >> i) & bits) === bits) {
      free[row]! &= ~(bits << i)
      return row * ROW + i
    }
    return null
  }
  const lays = (slot: number, many: number, bytes: Uint8Array, nth: number, of: number): void => {
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, of * LONG)
    gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, nth * LONG)
    gl.texSubImage3D(gl.TEXTURE_3D, 0, (slot % ROW) * LONG, (Math.floor(slot / ROW) % 50) * ACROSS, INDEX + Math.floor(slot / LAYER) * ACROSS, many * LONG, ACROSS, ACROSS, gl.RGBA, gl.UNSIGNED_BYTE, bytes)
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0)
    gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0)
    for (let i = 0; i < many; i++) {
      let [back, sky] = [0, 0]
      // Eight of its points, each all six ways.
      for (const z of [1, 3]) for (const y of [1, 3]) for (let way = 0; way < 6; way++) for (const x of [1, 3]) {
        const k = ((z * ACROSS + y) * of * LONG + (nth + i) * LONG + way * ACROSS + x) * 4
        back += 0.25 * (bytes[k]! / 255) ** 3 + 0.65 * (bytes[k + 1]! / 255) ** 3 + 0.1 * (bytes[k + 2]! / 255) ** 3
        sky += (bytes[k + 3]! / 255) ** 2
      }
      means[(slot + i) * 2] = (back * MOST) / 48
      means[(slot + i) * 2 + 1] = sky / 48
    }
  }
  const ready = (): WebGLTexture => {
    if (tex) return tex
    tex = gl.createTexture()!
    openTexture(gl, tex, gl.TEXTURE_3D)
    gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA8, WIDE, HIGH, DEEP)
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, k, gl.LINEAR)
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.CLAMP_TO_EDGE)
    return tex
  }
  const empty = (): void => {
    index.fill(0)
    dirty.clear()
    slots.clear()
    asked.fill(0)
    free.fill((1 << ROW) - 1)
  }
  empty()
  return {
    megabytes: (EACH * DEEP * 4) / 1e6,
    /** Nothing of it is known any more. */
    empty,
    /** Bricks that are wanted no longer: their squares keep them until they have another. */
    only(bricks: ReadonlySet<Brick>): void {
      for (const [b, slot] of slots) if (!bricks.has(b) && !asked[slot]) {
        slots.delete(b)
        free[Math.floor(slot / ROW)]! |= 1 << (slot % ROW)
      }
    },
    /** Some bricks as the crew gives them, side by side. How many there was no room for. */
    lays(bricks: readonly Brick[], bytes: Uint8Array): number {
      openTexture(gl, ready(), gl.TEXTURE_3D)
      let left = 0
      if (!bricks.some((b) => slots.has(b))) {
        const first = places(bricks.length)
        if (first !== null) for (const [i, b] of bricks.entries()) slots.set(b, first + i)
      }
      const first = slots.get(bricks[0]!) ?? NaN
      if (bricks.every((b, i) => slots.get(b) === first + i) && (first % ROW) + bricks.length <= ROW) lays(first, bricks.length, bytes, 0, bricks.length)
      else for (const [i, b] of bricks.entries()) {
        const slot = slots.get(b) ?? places(1)
        if (slot === null) { left++; continue }
        slots.set(b, slot)
        lays(slot, 1, bytes, i, bricks.length)
      }
      return left
    },
    /** Its squares ask it from now on; `counts(i)`: whether it is the one meant for square i, else only where there is none yet, or a coarser one. */
    shows(b: Brick, counts: (square: number) => boolean): void {
      const slot = slots.get(b)
      if (slot === undefined) return
      const size = sizeOf(b), [x0, y0, z0, wide] = squaresOf(b), [nx, ny, nz] = ROOM.n
      for (let y = y0; y < Math.min(y0 + wide, ny); y++) for (let z = z0; z < Math.min(z0 + wide, nz); z++) for (let x = x0; x < Math.min(x0 + wide, nx); x++) {
        const i = (y * nz + z) * nx + x
        if (!counts(i) && index[i * 4 + 3] && index[i * 4 + 2]! <= size) continue
        if (index[i * 4 + 3]) asked[index[i * 4]! + index[i * 4 + 1]! * 256]!--
        asked[slot]!++
        index[i * 4] = slot & 255
        index[i * 4 + 1] = slot >> 8
        index[i * 4 + 2] = size
        index[i * 4 + 3] = 255
        dirty.add(Math.floor(i / EACH))
      }
    },
    /** What the brick has that counts at a place of the map: how much comes back there, and how much of the sky it has. Null where there is none. */
    mean(at: V3): readonly [back: number, sky: number] | null {
      const [x, y, z] = at.map((v, a) => Math.floor((v - ROOM.low[a]!) / 4)) as unknown as V3, [nx, ny, nz] = ROOM.n
      if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) return null
      const i = ((y * nz + z) * nx + x) * 4, slot = index[i]! + index[i + 1]! * 256
      return index[i + 3] ? [means[slot * 2]!, means[slot * 2 + 1]!] : null
    },
    /** One layer of the index goes over, if any of it is new. */
    told(): boolean {
      for (const layer of dirty) {
        openTexture(gl, ready(), gl.TEXTURE_3D)
        gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, layer, WIDE, HIGH, 1, gl.RGBA, gl.UNSIGNED_BYTE, index, layer * EACH * 4)
        return dirty.delete(layer)
      }
      return false
    },
    bind(p: Pass): void {
      bindTexture(gl, SLOTS.bounced, ready(), gl.TEXTURE_3D)
    },
    dispose: (): void => gl.deleteTexture(tex),
  }
}
