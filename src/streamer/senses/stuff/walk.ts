// The way of the horse: in from the side of the stream, up over his shoulder and the side of his head, a look round from the top,
// and down again on the other side. It does not see why not.
import { HORSE_GAP_SEC } from '../../content/stuff'
import { frameOf } from './seats'

/** Seconds: up, stands and looks, down and away. */
export const WALK = { up: 5.4, looks: 2.6, down: 5 }

type Point = [number, number]
/** Half of how wide a head is where its sides are steep. */
const HALF: Record<string, number> = { gary: 97, bigTony: 98, you: 86, telly: 112 }
/** So much higher is the top with a hat on. */
const HAT = 44

function way(who: string, hat: boolean): Point[] {
  const f = frameOf(who)
  const [tx, ty] = f.top
  const half = HALF[who] ?? 104
  return [
    [-50, f.left[1] - 2],
    [f.left[0] - 30, f.left[1] - 2],
    [tx - half - 14, f.left[1] - 26],
    [tx - half - 4, (f.left[1] + ty) / 2],
    [tx - half * 0.72, ty + 34],
    ...(hat ? ([[tx - 60, ty - 6]] as Point[]) : []),
    [tx, ty - (hat ? HAT : 0) - 2],
  ]
}

function along(ps: Point[], u: number): { x: number; y: number; deg: number } {
  const lens = ps.slice(1).map((p, i) => Math.hypot(p[0] - ps[i]![0], p[1] - ps[i]![1]))
  let left = Math.max(0, Math.min(1, u)) * lens.reduce((a, b) => a + b, 0)
  let i = 0
  while (i < lens.length - 1 && left > lens[i]!) left -= lens[i++]!
  const [a, b] = [ps[i]!, ps[i + 1]!]
  const k = left / lens[i]!
  // Round the corners: turned half way toward the next stretch at its end.
  const dir = (j: number): number => {
    const [p, q] = [ps[Math.max(0, Math.min(ps.length - 2, j))]!, ps[Math.max(1, Math.min(ps.length - 1, j + 1))]!]
    return Math.atan2(q[1] - p[1], q[0] - p[0])
  }
  const here = dir(i)
  const deg = k < 0.5 ? here + (dir(i - 1) - here) * (0.5 - k) : here + (dir(i + 1) - here) * (k - 0.5)
  return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, deg: (deg * 180) / Math.PI }
}

/** All of them stand while the first looks round from the top. Where the horse `nth` in the row (0 the first) is after `age` seconds and what it does there; null: it is not there. */
export function horseAt(who: string, age: number, hat = false, nth = 0): { transform: string; kind: 'walk' | 'look'; age: number } | null {
  const { up, looks, down } = WALK
  const looking = age >= up && age < up + looks
  // How long this one has walked.
  const own = (age < up ? age : looking ? up : age - looks) - nth * HORSE_GAP_SEC
  if (own < 0 || own > up + down) return null
  const back = own > up
  const p = along(way(who, hat), back ? 1 - (own - up) / down : own / up)
  const [x, deg] = back ? [2 * frameOf(who).top[0] - p.x, -p.deg] : [p.x, p.deg]
  const flat = looking && own === up
  return { transform: `translate(${x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${(flat ? 0 : deg).toFixed(1)})`, kind: looking ? 'look' : 'walk', age: looking ? age - up : own }
}
