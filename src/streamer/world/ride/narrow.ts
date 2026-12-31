import type { V3, World } from '../types'
import { clamp } from './tuning'

/** Something he goes through that is not much wider than he is: a gate, a tunnel. The eye comes round behind him and goes through it after him. ride/eye.ts */
export interface Narrow { x: number; z: number; yaw: number; wide: number; long: number; /** So high over his feet the eye may be in there. */ low?: number }
const narrows = new WeakMap<World, readonly Narrow[]>()
const passages: Narrow[] = []
/** Called while a place is built. */
export function narrow(n: Narrow): void {
  if (!passages.some((p) => p.x === n.x && p.z === n.z)) passages.push(n)
}

const allOf = (w: World): readonly Narrow[] => {
  let all = narrows.get(w)
  if (!all) narrows.set(w, (all = [...passages]))
  return all
}
/** Along it and beside its middle. */
const within = (n: Narrow, at: V3): readonly [ahead: number, aside: number] => {
  const [x, z, c, s] = [at[0] - n.x, at[2] - n.z, Math.cos(n.yaw), Math.sin(n.yaw)]
  return [x * c - z * s, x * s + z * c]
}

const smooth = (u: number): number => { const v = clamp(u); return v * v * (3 - 2 * v) }

/** How narrow it is at a point, 0 not at all, 1 all the way; and how high the eye may be over his feet. `near`: from so many metres before it on. */
export function tight(w: World, at: V3, near = 19): { u: number; low: number } {
  let [most, low] = [0, 99]
  for (const n of allOf(w)) {
    const [ahead, aside] = within(n, at)
    const off = Math.max(0, Math.abs(ahead) - n.long / 2)
    const u = smooth((near - off) / 9) * smooth((n.wide / 2 + 3 - Math.abs(aside)) / 3)
    most = Math.max(most, u)
    if (n.low) low = Math.min(low, n.low + (1 - u) * 6)
  }
  return { u: most, low }
}

/** There is a roof over it, or over what lies less than `near` metres before it: a car wash, a gate, a shed. */
export const roofed = (w: World, at: V3, near: number): boolean => allOf(w).some((n) => {
  const [ahead, aside] = within(n, at)
  return n.low !== undefined && Math.abs(ahead) < n.long / 2 + near && Math.abs(aside) < n.wide / 2 + near
})

/** The one that `at` is in. */
export const inside = (w: World, at: V3): Narrow | null => allOf(w).find((n) => {
  const [ahead, aside] = within(n, at)
  return Math.abs(ahead) < n.long / 2 + 1 && Math.abs(aside) < n.wide / 2
}) ?? null

/** Whoever is in one leaves it at its ends: where he is then, clear of both sides of it. Null if he is out. */
export function through(n: Narrow, at: V3): V3 | null {
  const [ahead, aside] = within(n, at)
  const out = Math.abs(ahead) - n.long / 2
  if (out > 6) return null
  // Farther out it may go to a side, but not so soon that the side of the gate fills the picture.
  const most = n.wide / 2 - 1.2 + Math.max(0, out - 0.6) * (0.5 + out * 0.2)
  const by = clamp(aside, -most, most) - aside
  return [at[0] + Math.sin(n.yaw) * by, at[1], at[2] + Math.cos(n.yaw) * by]
}
