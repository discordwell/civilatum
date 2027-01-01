import { onMill } from '../../alp/places/brook/works'
import { put } from '../../alp/places/garden/lay'
import { him } from '../../alp/places/garden/scarecrow'
import { heightAt } from '../../solid/land'
import type { State, V3, World } from '../../types'

// How one gets up to each bell, for hands that do not look (hands.ts): the ways and the rails its place has laid there, one behind the other, from where one leaves the road. A place that lays another way up says it here.

/** As broad as a road, though it is high up. */
const BROAD = 'hut.boards'
/** A way, a rail or a spot by its name; a way from that of its points on; or a point. */
type Part = string | { way: string; from: number } | V3
const UPS: Readonly<Record<string, readonly Part[]>> = {
  // The winch, and up the boards onto the ridge.
  hut: [[46, 23, 73], 'hut.hoist', 'hut.boards', [0.4, 89.6, -49.5], 'hut.ridge'],
  // At a run onto the leaf, that throws him onto the string, and along that to the arm.
  garden: [put(-47, 0), put(-36.2, 8.4), 'garden.string', him(9, 16), him(5, 17), him(2.4, 17.5), him(0.5, 18)],
  // Down the channel, and the wheel lifts him to the ridge.
  mill: ['brook.pool', [157.4, 75.8, -226.4], 'brook.channel', ...[1, -4, -8, -11.4].map((z) => onMill(0, 75, z))],
  // Round behind the mouth of the channel, or that takes him along.
  fall: [[154.4, 76, -226], [156, 76, -234], [159, 76, -239], 'brook.ledge'],
  hens: [[-103.6, 23, 125], [-105.4, 23, 120.6], 'hens.planks'],
  edge: ['edge.root', 'edge.bench', 'edge.rail'],
  // Up round the trunk, and out along the limb.
  tree: ['tree.climb', 'tree.up', 'tree.limb'],
  hives: ['tree.hives', 'tree.honey'],
  // Along her, and so from behind her foot.
  wood: [[-112.9, 83.5, -234.5], 'wood.larch'],
  // Along the lower meadow to his tail: up where his way begins it is too steep to turn round.
  greg: [[-31, 87.5, -250.5], [-26, 87.7, -252], { way: 'meadow.greg.back', from: 2 }],
  cairn: [{ way: 'rocks.to-cairn', from: 2 }, 'rocks.cairn'],
}

/** Its points, from below to the bell. */
export interface Up { points: readonly V3[]; /** Whether that point is up there, over the ground; whoever is there is on his way, however he has got there. */ high: readonly boolean[]; /** And whether there is room on it: then somebody may look at him from wherever they like (shots.ts). */ broad: readonly boolean[]; /** To this one he has been thrown by what stood at the end of a slide, and may still be a long way off. */ thrown: ReadonlySet<number> }
const known = new WeakMap<World, Map<string, Up | null>>()
/** Null: one only has to ride there. */
export function upTo(w: World, id: string): Up | null {
  let all = known.get(w)
  if (!all) known.set(w, all = new Map())
  if (!all.has(id)) all.set(id, UPS[id] ? laid(w, UPS[id]!) : null)
  return all.get(id)!
}
function laid(w: World, parts: readonly Part[]): Up {
  const points: V3[] = [], broad: boolean[] = [], thrown = new Set<number>()
  let slid = false
  for (const p of parts) {
    const rail = typeof p === 'string' ? w.rails.find((r) => r.id === p) : undefined, here = typeof p === 'string' ? w.ways[p]?.points ?? rail?.points ?? (w.spots[p] ? [w.spots[p]!.at] : []) : 'way' in p ? w.ways[p.way]?.points.slice(p.from) ?? [] : [p]
    if (slid && here.length) thrown.add(points.length)
    here.forEach((b, i) => {
      // A point every metre: along a plank of twenty metres one looks before one's feet, and not at its other end.
      const a = points.at(-1), n = a && !(slid && !i) ? Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]))) : 1
      for (let k = 1; k < n; k++) points.push([0, 1, 2].map((j) => a![j]! + ((b[j]! - a![j]!) * k) / n) as unknown as V3)
      points.push(b)
    })
    while (broad.length < points.length) broad.push(p === BROAD)
    slid = rail?.kind === 'slide'
  }
  const high = points.map((p) => !(p[1] - heightAt(w.land, p[0], p[2]) < 4))
  return { points, thrown, high, broad: broad.map((b, i) => b || !high[i]) }
}
/** So far off he may be and is still on it; and so near he has to come to where it begins. */
const OFF = 7, THROWN = 22, BEGINS = 2.4
/** Somebody may ride on a bank that lies over the way; under it he is not on it. */
const apart = (p: V3, at: V3): number => Math.hypot(p[0] - at[0], (p[1] - at[1]) * (at[1] > p[1] ? 0.5 : 1.6), p[2] - at[2])
/** How far on it he is: the number of the point he has passed last, from the one before this tick; -1: he is not on it, and goes to where it begins. Nobody gets onto a plank from the side. */
export function onUp({ points, high, thrown }: Up, s: State, was: number): number {
  const { at } = s.ride, last = points.length - 1, far = (i: number): number => apart(points[i]!, at)
  if (was < 0 || s.rail) {
    let k = -1
    for (let i = 0; i <= last; i++) if ((s.rail || high[i]) && far(i) < (k < 0 ? OFF : far(k))) k = i
    return k >= 0 ? k : Math.hypot(points[0]![0] - at[0], points[0]![2] - at[2]) < BEGINS && Math.abs(points[0]![1] - at[1]) < 4 ? 0 : was
  }
  let k = was
  if (thrown.has(k + 1)) k++
  if (thrown.has(k) && far(k) > 2.5) return far(k) < THROWN ? k : -1
  while (k < last && !thrown.has(k + 1) && (far(k) < 1.1 || far(k + 1) < far(k))) k++
  return far(k) > OFF ? -1 : k
}
