import type { Road, V3, Wheel, World } from '../types'
import { clamp, wrap } from './tuning'

// Whoever holds no key but W stays on the road he is on: its middle pulls a little. Where it forks the main one wins. Whether it is asked at all says lure.ts.

interface Bit { a: V3; b: V3; half: number; main: boolean; much?: Road['pull'] }
interface Net { cells: Map<number, Bit[]> }
const CELL = 12
const cell = (x: number): number => Math.floor(x / CELL + 500)
const nets = new WeakMap<World, Net>()

function netOf(w: World): Net {
  let net = nets.get(w)
  if (net) return net
  const cells = new Map<number, Bit[]>()
  const roads: Road[] = [...(w.map.roads ?? []), ...w.map.places.flatMap((p) => p.roads ?? [])]
  const lines = [...roads.map(({ id, wide, main = false, pull: much }) => ({ p: w.ways[id]?.points ?? [], wide, main, much })),
    ...Object.values(w.ways).filter((v) => v.pull).map((v) => ({ p: v.points, wide: v.pull!, main: true, much: undefined }))]
  for (const { p, wide, main, much } of lines) {
    for (let i = 1; i < p.length; i++) {
      const bit: Bit = { a: p[i - 1]!, b: p[i]!, half: wide / 2, main, much }
      const reach = wide / 2 + 1
      const [x0, x1, z0, z1] = [0, 2].flatMap((k) => [cell(Math.min(bit.a[k]!, bit.b[k]!) - reach), cell(Math.max(bit.a[k]!, bit.b[k]!) + reach)]) as [number, number, number, number]
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
        const had = cells.get(x * 1000 + z)
        if (had) had.push(bit)
        else cells.set(x * 1000 + z, [bit])
      }
    }
  }
  nets.set(w, (net = { cells }))
  return net
}

/** The road he is on: how much it wants to turn him (to the left, in radians, and its middle counts), how far off its own way he looks, and half of its width. */
export function roadAt(w: World, r: Wheel): { to: number; off: number; half: number } | null {
  const near = w.land.road && netOf(w).cells.get(cell(r.at[0]) * 1000 + cell(r.at[2]))
  if (!near) return null
  let [best, on]: [number, { to: number; off: number; half: number } | null] = [Infinity, null]
  for (const { a, b, half, main, much } of near) {
    const [dx, dz] = [b[0] - a[0], b[2] - a[2]]
    const l = Math.hypot(dx, dz)
    if (!l) continue
    const u = clamp(((r.at[0] - a[0]) * dx + (r.at[2] - a[2]) * dz) / (l * l))
    if (Math.abs(a[1] + (b[1] - a[1]) * u - r.at[1]) > 1.5) continue
    const [ox, oz] = [a[0] + dx * u - r.at[0], a[2] + dz * u - r.at[2]]
    const off = Math.hypot(ox, oz)
    if (off > half) continue
    // One that pulls nobody here is not there for him: he stays on the other.
    const k = much?.(r.at[0], r.at[2]) ?? 1
    if (!k) continue
    // The way it runs, as he goes; and a little towards its middle.
    let along = Math.atan2(-dz, dx)
    if (Math.cos(along - r.yaw) < 0) along += Math.PI
    const side = Math.sin(along) * ox + Math.cos(along) * oz
    const turn = wrap(along - Math.atan2(side, 9) - r.yaw)
    const cost = Math.abs(turn) * half + off - (main ? half : 0)
    if (Math.abs(turn) < 0.8 && cost < best) [best, on] = [cost, { to: turn * k, off: wrap(along - r.yaw), half }]
  }
  return on
}

/** How fast it turns him to the right, in radians a second. */
export function pull(w: World, r: Wheel): number {
  const on = r.v < 2 ? null : roadAt(w, r)
  return on ? clamp(-on.to * 1.7, -0.62, 0.62) * clamp((r.v - 2) / 3) : 0
}
