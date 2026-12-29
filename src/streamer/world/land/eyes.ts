import type { Eye, Spot, V3, World } from '../types'
import { heightAt } from '../solid'

export interface Fly { at: V3; yaw: number; pitch: number }

/** One frame of flying: W A S D over the land, Q and E down and up, Shift faster. */
export function flying(f: Fly, held: ReadonlySet<string>): void {
  const on = (a: string, b: string) => Number(held.has(a)) - Number(held.has(b))
  const fast = held.has('ShiftLeft') ? 3 : 0.9
  const [go, side, up] = [on('KeyW', 'KeyS') * fast, on('KeyD', 'KeyA') * fast, on('KeyE', 'KeyQ') * fast]
  const flat = Math.cos(f.pitch) * go
  f.at = [f.at[0] + Math.cos(f.yaw) * flat + Math.sin(f.yaw) * side, f.at[1] + Math.sin(f.pitch) * go + up,
    f.at[2] - Math.sin(f.yaw) * flat + Math.cos(f.yaw) * side]
}

/** A photograph from a spot: a little behind it and as high as a tall person on a cheese. */
export function spotEye(w: World, { at, yaw }: Spot): Eye {
  const [x, z] = [at[0] - Math.cos(yaw) * 9, at[2] + Math.sin(yaw) * 9]
  const y = Math.max(at[1], heightAt(w.land, x, z) || 0) + 5.2
  return { at: [x, y, z], aim: [at[0] + Math.cos(yaw) * 30, at[1] + 4, at[2] - Math.sin(yaw) * 30], up: [0, 1, 0], wide: 0.86 }
}

/** The whole map from above, north at the top. */
export function mapEye(w: World, wide: number): Eye {
  const all = w.map.sea === null ? w.map.half : w.map.half * 0.93
  // From much further up the depths of the sand and of the sea over it are the same number.
  const angle = 0.9
  const high = all / Math.min(1, wide) / Math.tan(angle / 2)
  return { at: [0, high, 0], aim: [0, 0, 0], up: [0, 0, -1], wide: angle }
}
