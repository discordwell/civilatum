import type { Road, V3, Wheel, World } from '../types'
import { clamp, wrap } from './tuning'

// Whoever holds no key but W stays on the road he is on: its middle pulls a little. Where it forks the main one wins. And whoever has
// rolled back from something too steep for him turns to the road that runs past it, instead of trying the same again for ever.

interface Bit { a: V3; b: V3; half: number; main: boolean }
interface Net { cells: Map<number, Bit[]> }
const CELL = 12
/** So far beside a road, in metres, one who has rolled back still finds it. */
const FINDS = 5
const cell = (x: number): number => Math.floor(x / CELL + 500)
const nets = new WeakMap<World, Net>()

function netOf(w: World): Net {
  let net = nets.get(w)
  if (net) return net
  const cells = new Map<number, Bit[]>()
  const roads: Road[] = [...(w.map.roads ?? []), ...w.map.places.flatMap((p) => p.roads ?? [])]
  const lines = [...roads.map(({ id, wide, main = false }) => ({ p: w.ways[id]?.points ?? [], wide, main })),
    ...Object.values(w.ways).filter((v) => v.pull).map((v) => ({ p: v.points, wide: v.pull!, main: true }))]
  for (const { p, wide, main } of lines) {
    for (let i = 1; i < p.length; i++) {
      const bit: Bit = { a: p[i - 1]!, b: p[i]!, half: wide / 2, main }
      const reach = wide / 2 + FINDS
      const [i0, i1, j0, j1] = [0, 2].flatMap((k) => [cell(Math.min(bit.a[k]!, bit.b[k]!) - reach), cell(Math.max(bit.a[k]!, bit.b[k]!) + reach)]) as [number, number, number, number]
      for (let x = i0; x <= i1; x++) for (let z = j0; z <= j1; z++) {
        const k = x * 1000 + z
        const had = cells.get(k)
        if (had) had.push(bit)
        else cells.set(k, [bit])
      }
    }
  }
  nets.set(w, (net = { cells }))
  return net
}

/** How fast it turns him to the right, in radians a second. */
export function pull(w: World, r: Wheel): number {
  const back = r.v < -0.8
  if ((r.v < 2 && !back) || !w.land.road) return 0
  const near = netOf(w).cells.get(cell(r.at[0]) * 1000 + cell(r.at[2]))
  if (!near) return 0
  let [best, to] = [Infinity, 0]
  for (const { a, b, half, main } of near) {
    const [dx, dz] = [b[0] - a[0], b[2] - a[2]]
    const l = Math.hypot(dx, dz)
    if (!l) continue
    const u = clamp(((r.at[0] - a[0]) * dx + (r.at[2] - a[2]) * dz) / (l * l))
    if (Math.abs(a[1] + (b[1] - a[1]) * u - r.at[1]) > 1.5) continue
    const [ox, oz] = [a[0] + dx * u - r.at[0], a[2] + dz * u - r.at[2]]
    const off = Math.hypot(ox, oz)
    if (off > half + (back ? FINDS : 0)) continue
    // The way it runs, as he goes; and a little towards its middle.
    let along = Math.atan2(-dz, dx)
    if (Math.cos(along - r.yaw) < 0) along += Math.PI
    const side = Math.sin(along) * ox + Math.cos(along) * oz
    const turn = wrap(along - Math.atan2(side, 9) - r.yaw)
    const cost = Math.abs(turn) * half + off - (main ? half : 0)
    // Rolled back: not the one that led him there.
    if ((back ? Math.abs(turn) > 0.5 : Math.abs(turn) < 0.8) && cost < best) [best, to] = [cost, turn]
  }
  if (best === Infinity) return 0
  return back ? clamp(-to * 2, -1, 1) : clamp(-to * 1.7, -0.62, 0.62) * clamp((r.v - 2) / 3)
}
