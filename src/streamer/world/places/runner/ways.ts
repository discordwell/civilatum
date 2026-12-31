import { along } from '../ring/road'
import type { Rail, Road, V3 } from '../../types'
import { SPEED } from './belt'
import { LONG, on, TOP } from './line'

// How one gets there and away: off the ring where the singing road ends, round onto the belt of a till that runs up the hill, and from the end of the road back onto the ring before the
// gate of the old west; or, for whoever wants it once more, across the meadow to the belt again.

/** Where on the ring it begins, and where it is back: metres from the plate's crossing. */
export const LEAVES = 90, BACK = 160

/** Straight on and round, a point every so many metres. */
function drawn(from: { x: number; z: number; yaw: number }, pieces: readonly (readonly [long: number, degrees?: number])[], step = 4): { x: number; z: number; yaw: number }[] {
  let { x, z, yaw } = from
  const out = [{ x, z, yaw }]
  for (const [long, degrees = 0] of pieces) {
    const n = Math.max(1, Math.round(long / step)), turn = (degrees * Math.PI) / 180 / n
    for (let i = 0; i < n; i++) {
      yaw += turn / 2
      x += Math.cos(yaw) * (long / n)
      z -= Math.sin(yaw) * (long / n)
      yaw += turn / 2
      out.push({ x, z, yaw })
    }
  }
  return out
}

export const IN = drawn(along(LEAVES), [[33, 158], [2]], 3)
/** The foot of the belt. */
export const FOOT = IN.at(-1)!
/** Up there it is level where it lets him go, right at the beginning of the road and looking down it. */
const up = drawn(FOOT, [[62]], 6)
const last = up.at(-1)!
const bow = (from: { x: number; z: number; yaw: number }): V3[] => {
  // Round to where the road sets off, in one bend.
  const out: V3[] = [], n = 7
  const reach = Math.hypot(TOP.x - from.x, TOP.z - from.z) * 0.72
  const a = [from.x + Math.cos(from.yaw) * reach, from.z - Math.sin(from.yaw) * reach], b = [TOP.x - Math.cos(TOP.yaw) * reach, TOP.z + Math.sin(TOP.yaw) * reach]
  for (let i = 1; i <= n; i++) {
    const u = i / n, v = 1 - u, k = (p: number, q: number, r: number, s: number): number => v * v * v * p + 3 * v * v * u * q + 3 * v * u * u * r + u * u * u * s
    out.push([k(from.x, a[0]!, b[0]!, TOP.x), 0, k(from.z, a[1]!, b[1]!, TOP.z)])
  }
  return out
}
const BELT: readonly V3[] = [...up.map((p): V3 => [p.x, 0, p.z]), ...bow(last)]
const soft = (u: number): number => u * u * (3 - 2 * u)
/** How high the ground is where it begins. */
const LOW = 6.1
/** The belt, from its foot to the top of the road. */
export const RAIL: Rail = (() => {
  let long = 0
  const far = BELT.map((p, i) => (long += i ? Math.hypot(p[0] - BELT[i - 1]![0], p[2] - BELT[i - 1]![2]) : 0))
  const top = far[up.length + 2]!
  const points = BELT.map(([x, , z], i): V3 => {
    const u = Math.min(1, far[i]! / top)
    return [x, LOW + 0.2 + (TOP.y + 0.12 - LOW - 0.2) * (0.55 * u + 0.45 * soft(u)), z]
  })
  return { id: 'runner.belt', kind: 'lift', floor: 'rubber', points, reach: 3.4, speed: 1, push: SPEED, wide: 2.3 }
})()

const end = on(LONG), late = on(LONG - 9)
const flat = (p: { x: number; z: number; y: number }, less: number): V3 => [p.x, p.y - less, p.z]
const home = along(BACK), near = along(BACK - 7)
const off = drawn({ x: end.x, z: end.z, yaw: end.yaw }, [[38]], 12)
export const AGAIN = drawn({ x: end.x + Math.cos(end.yaw) * 5, z: end.z - Math.sin(end.yaw) * 5, yaw: end.yaw }, [[14, -58], [26], [13, -52]], 5)
/** Who is taken that way, and who is not, rides.ts says. */
const pull = (): number => 0
const earth = { floor: 'dirt', tint: [0.79, 0.62, 0.41] } as const
const OUTWARD: readonly (readonly [number, number] | V3)[] = [flat(late, 0.4), flat(end, 0.3), ...off.slice(1).map((p): readonly [number, number] => [p.x, p.z]), [near.x - 3, near.z + 5], [home.x, home.z]]
/** From the end of the road to the ring. */
export const OUT = OUTWARD.map((p) => ({ x: p[0], z: p.length === 3 ? p[2] : p[1] }))
export const ROADS: readonly Road[] = [
  { id: 'runner.in', wide: 6.6, points: IN.map((p, i): readonly [number, number] | V3 => (i > IN.length - 4 ? [p.x, LOW, p.z] : [p.x, p.z])), banks: IN.map((_, i) => (i > 2 && i < IN.length - 1 ? -15 : 0)), paint: earth, dish: 0.25, pull },
  { id: 'runner.out', wide: 6.4, points: OUTWARD, paint: earth },
  { id: 'runner.again', wide: 5, pull, points: [...AGAIN.map((p): readonly [number, number] => [p.x, p.z]), [FOOT.x - Math.cos(FOOT.yaw) * 2, FOOT.z + Math.sin(FOOT.yaw) * 2]], paint: earth },
]
