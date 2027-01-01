// What lies on the card of the light that comes back: the bricks, and the index that says for each square of the map which of them counts there (glsl.ts reads it).
import { bindTexture, openTexture, type GL, type Pass } from '../../gpu'
import { SLOTS } from '../../slots'
import { ROOM } from './feed'
import { ACROSS, DEEP, HIGH, INDEX, LAYER, LAYERS, WIDE } from './glsl'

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
/** Bytes of a brick, and how many there is room for. */
const BYTES = 6 * ACROSS ** 3 * 4
export const ROOMS = LAYERS * LAYER
/** Squares whose index lies in one layer of the picture. */
const EACH = WIDE * HIGH

export function card(gl: GL) {
  let tex: WebGLTexture | null = null, free: number[] = []
  const index = new Uint8Array(INDEX * EACH * 4), dirty = new Set<number>(), slots = new Map<Brick, number>()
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
    free = Array.from({ length: ROOMS }, (_, i) => ROOMS - 1 - i)
  }
  empty()
  return {
    megabytes: (EACH * DEEP * 4) / 1e6,
    /** Nothing of it is known any more. */
    empty,
    /** Bricks that are wanted no longer: their squares keep them until they have another. */
    only(bricks: ReadonlySet<Brick>): void {
      const shown = new Set<number>()
      for (let i = 0; i < index.length; i += 4) if (index[i + 3]) shown.add(index[i]! + index[i + 1]! * 256)
      for (const [b, slot] of slots) if (!bricks.has(b) && !shown.has(slot)) {
        slots.delete(b)
        free.push(slot)
      }
    },
    /** One brick out of what the crew gives, the `nth` in `bytes`. False: there is no room for it. */
    lays(b: Brick, bytes: Uint8Array, nth: number): boolean {
      const slot = slots.get(b) ?? free.pop()
      if (slot === undefined) return false
      slots.set(b, slot)
      openTexture(gl, ready(), gl.TEXTURE_3D)
      gl.texSubImage3D(gl.TEXTURE_3D, 0, (slot % 8) * 6 * ACROSS, (Math.floor(slot / 8) % 50) * ACROSS, INDEX + Math.floor(slot / LAYER) * ACROSS, 6 * ACROSS, ACROSS, ACROSS, gl.RGBA, gl.UNSIGNED_BYTE, bytes, nth * BYTES)
      return true
    },
    /** Its squares ask it from now on; `counts(i)`: whether it is the one meant for square i, else only where there is none yet, or a coarser one. */
    shows(b: Brick, counts: (square: number) => boolean): void {
      const slot = slots.get(b)
      if (slot === undefined) return
      const size = sizeOf(b), [x0, y0, z0, wide] = squaresOf(b), [nx, ny, nz] = ROOM.n
      for (let y = y0; y < Math.min(y0 + wide, ny); y++) for (let z = z0; z < Math.min(z0 + wide, nz); z++) for (let x = x0; x < Math.min(x0 + wide, nx); x++) {
        const i = (y * nz + z) * nx + x
        if (!counts(i) && index[i * 4 + 3] && index[i * 4 + 2]! <= size) continue
        index.set([slot & 255, slot >> 8, size, 255], i * 4)
        dirty.add(Math.floor(i / EACH))
      }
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
      p.int('bounced', SLOTS.bounced)
    },
    dispose: (): void => gl.deleteTexture(tex),
  }
}
