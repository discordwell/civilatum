// A path that ends does not stop like a tongue: over its last metres it breaks up, first at its sides, and at last there are only pieces of it. Only its paint does; what one stands on stays as it is (land/roads.ts).
import { dice } from '../../deadwatch/ending/mesh'
import { groundAt } from '../land/where'
import { heightAt } from '../solid'
import type { Floor, World } from '../types'

/** Metres over which it breaks up, back from its tip; how far in from its side a piece may still be missing at the very end; and how large a piece is. */
const OVER = 3.2, DEEP = 2.3, PIECE = 0.72
interface End { x: number; z: number; way: readonly [number, number]; tip: number; reach: number }
/** The same sand, whether the sea has been there or not. */
const LOOSE: readonly Floor[] = ['sand', 'wet']
const same = (a: Floor, b: Floor): boolean => a === b || (LOOSE.includes(a) && LOOSE.includes(b))

/** The ends that lie open: not those that run into another road, up to something built or over a cliff, or to where the ground is what they are made of. */
function open(w: World): End[] {
  const { land, map } = w, road = land.road && { ...land, y: land.road }
  if (!road) return []
  const out: End[] = []
  for (const r of [...(map.roads ?? []), ...map.places.flatMap((p) => p.roads ?? [])]) {
    const line = w.ways[r.id]?.points
    if (r.loop || !line || line.length < 2) continue
    for (const [e, before, wide] of [[line[0]!, line[1]!, r.wides?.[0] ?? r.wide], [line.at(-1)!, line.at(-2)!, r.wides?.at(-1) ?? r.wide]] as const) {
      const l = Math.hypot(e[0] - before[0], e[2] - before[2]) || 1, way = [(e[0] - before[0]) / l, (e[2] - before[2]) / l] as const
      const tip = wide / 2, [x, z] = [e[0] + way[0] * (tip + 1.5), e[2] + way[1] * (tip + 1.5)], y = heightAt(land, x, z)
      if (!(heightAt(road, x, z) > 1) || !(heightAt(road, e[0], e[2]) < 0)) continue
      const { paint = { floor: 'road' } as const } = r, own = (typeof paint === 'function' ? paint(e[0], e[2]) : paint).floor, beyond = groundAt(map, x, z, y, 0).floor, on = w.solid.under(x, y + 1.5, z)
      if (same(own, beyond) || !on || Math.abs(on.y - y) > 0.05 || !same(on.floor, beyond)) continue
      out.push({ x: e[0], z: e[2], way, tip, reach: tip + OVER + 1 })
    }
  }
  return out
}

/** How many metres nearer the edge of a road is than the land says, there; and whether a square of the land has to be asked at all. */
export function frays(w: World): { near(x: number, z: number, more: number): boolean; at(x: number, z: number): number } {
  const ends = open(w)
  /** A piece has a middle, somewhere in its square, and is there or not, all of it. */
  const piece = (x: number, z: number): number => {
    const [i, j] = [Math.floor(x / PIECE), Math.floor(z / PIECE)]
    let best = Infinity, who = 0
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const k = (i + a) * 7919 + (j + b) * 104729, d = Math.hypot((i + a + 0.2 + 0.6 * dice(k)) * PIECE - x, (j + b + 0.2 + 0.6 * dice(k + 1)) * PIECE - z)
      if (d < best) [best, who] = [d, dice(k + 2)]
    }
    return who
  }
  return {
    near: (x, z, more) => ends.some((e) => Math.hypot(x - e.x, z - e.z) < e.reach + more),
    at(x, z) {
      let most = 0
      for (const { x: ex, z: ez, way, tip, reach } of ends) {
        const [dx, dz] = [x - ex, z - ez]
        if (Math.hypot(dx, dz) > reach) continue
        const k = Math.min(1, Math.max(0, (dx * way[0] + dz * way[1] - tip + OVER) / OVER))
        if (k > 0) most = Math.max(most, k * DEEP * (0.25 + 1.1 * piece(x, z)))
      }
      return most
    },
  }
}
