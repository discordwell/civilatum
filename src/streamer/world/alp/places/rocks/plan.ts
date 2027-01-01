import { clamp, hills, mix, rise } from '../../../land/noise'
import type { V3 } from '../../../types'

// Where everything is among the rocks, and how high the snow lies. The path up there (ways.ts, `to-rocks`) goes once across the old snow and once under it.

/** A line one can ask how far along it and how far beside it a point is. */
export interface Track { long: number; near(x: number, z: number): { s: number; aside: number; d: number }; at(s: number): { x: number; z: number; way: readonly [number, number] } }
export function track(points: readonly (readonly [number, number])[]): Track {
  const far = [0]
  for (let i = 1; i < points.length; i++) far.push(far[i - 1]! + Math.hypot(points[i]![0] - points[i - 1]![0], points[i]![1] - points[i - 1]![1]))
  const long = far.at(-1)!, all = points.slice(1).map((_, i) => i + 1), none: readonly number[] = []
  /** How long each piece is. */
  const longs = points.map((b, i) => { const a = points[i - 1]; return a ? Math.hypot(b[0] - a[0], b[1] - a[1]) || 1 : 0 })
  // Of a long line only the pieces round there: whoever is farther than 20 m from all of them is told that, and nothing else.
  const cells = new Map<number, number[]>(), cell = (v: number): number => Math.floor(v / 8) + 500
  if (all.length > 24) for (const i of all) {
    const [a, b] = [points[i - 1]!, points[i]!]
    for (let p = cell(Math.min(a[0], b[0]) - 20); p <= cell(Math.max(a[0], b[0]) + 20); p++) for (let q = cell(Math.min(a[1], b[1]) - 20); q <= cell(Math.max(a[1], b[1]) + 20); q++) { const k = p * 1000 + q, had = cells.get(k); if (had) had.push(i); else cells.set(k, [i]) }
  }
  const few = cells.size ? (x: number, z: number): readonly number[] => cells.get(cell(x) * 1000 + cell(z)) ?? none : null
  return {
    long,
    /** `aside`: metres to the right of whoever goes along it. */
    near(x, z) {
      const out = { s: 0, aside: 0, d: Infinity }
      for (const i of few ? few(x, z) : all) {
        const a = points[i - 1]!, b = points[i]!, dx = b[0] - a[0], dz = b[1] - a[1], l = longs[i]!
        const u = ((x - a[0]) * dx + (z - a[1]) * dz) / (l * l), t = i === 1 ? Math.min(u, 1) : i === points.length - 1 ? Math.max(u, 0) : clamp(u), ox = x - a[0] - dx * t, oz = z - a[1] - dz * t
        // The slow root only for who may be nearer.
        if (ox * ox + oz * oz > out.d * out.d * 1.000001) continue
        const d = Math.hypot(ox, oz)
        if (d >= out.d) continue
        out.s = far[i - 1]! + t * l
        out.aside = ((z - a[1]) * dx - (x - a[0]) * dz) / l
        out.d = d
      }
      return out
    },
    at(s) {
      let i = 1
      while (i < points.length - 1 && far[i]! < s) i++
      const [a, b] = [points[i - 1]!, points[i]!], l = far[i]! - far[i - 1]! || 1, u = (s - far[i - 1]!) / l
      return { x: mix(a[0], b[0], u), z: mix(a[1], b[1], u), way: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }
    },
  }
}
/** Rounded: through its points without a corner, a point every so many metres. */
export function rounded(points: readonly (readonly [number, number])[], each = 2): [number, number][] {
  const out: [number, number][] = [], get = (i: number): readonly [number, number] => points[clamp(i, 0, points.length - 1)]!
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)], n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / each))
    for (let k = 0; k < n; k++) { const t = k / n, on = (j: 0 | 1): number => b[j] + 0.5 * t * (c[j] - a[j] + t * (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j] + t * (3 * (b[j] - c[j]) + d[j] - a[j]))); out.push([on(0), on(1)]) }
  }
  return [...out, [...get(points.length - 1)]]
}

/** The path where it goes under the snow, from the west to the east; the roof lies over it from so many metres of it on to so many. */
export const PATH = track([[133.4, -299.6], [139.8, -304.3], [146.4, -308.9], [153.3, -313], [160.6, -316.2], [168.2, -318.7], [175.9, -320.6], [183.8, -322], [191.8, -322.7], [199.8, -322.6], [207.6, -321.2], [215.1, -318.5], [222.2, -314.8]])
export const ROOF = { from: 24, to: 70 } as const
/** A point of it, and which way it goes there without a corner: eight metres beside one of those the wall of ice had a fold. */
export function onPath(s: number): { x: number; z: number; way: readonly [number, number] } {
  const { x, z } = PATH.at(s), a = PATH.at(s - 3), b = PATH.at(s + 3), l = Math.hypot(b.x - a.x, b.z - a.z)
  return { x, z, way: [(b.x - a.x) / l, (b.z - a.z) / l] }
}
/** The two ends of the roof: a point, and the way out of it; and how far behind the middle of the path their faces go on, until the drift is as high as they are. */
export const ENDS = [[ROOF.from, -1], [ROOF.to, 1]].map(([s, k]) => { const { x, z, way } = onPath(s!); return { x, z, out: [way[0] * k!, way[1] * k!] as const } }), BACK = 17
/** How far between the two a point lies; less than nothing beside them. */
export const underRoof = (x: number, z: number): number => Math.min(...ENDS.map((e) => -((x - e.x) * e.out[0] + (z - e.z) * e.out[1])))
/** The sledge: from under the wall down the snow, round, over the path and the marmots, and out over the turf. */
export const RUN = rounded([[193, -351.5], [185.5, -349.4], [177, -343.5], [167, -338], [150, -332.5], [136, -331.5], [123.5, -326.5], [115.5, -315], [111, -301], [108.5, -287], [106.5, -274], [105.5, -266], [103.5, -247], [101.5, -230], [99, -215], [96, -205]])
export const RUNS = track(RUN)
/** The old snow that came down there in March and has not gone. */
const TONGUE = track(RUN.filter(([x, z]) => x < 141 && z < -272))
/** The heap of earth before the marmots' doors, over which one flies. */
export const MOUND = { x: 105.6, z: -266.5 } as const

/** Where the water of it runs off: out from under the tongue and down the path, which is the lowest there is, until the ground has drunk it. The painter winds it round the stones (draw/alp/floor.ts, `rilled`). */
export const RILL: readonly (readonly [x: number, z: number])[] = [[105.5, -285.6], [102, -283.9], [98.6, -281.9], [95, -280.2], [92.2, -278.5]]

const WEST = 126, EAST = 210
/** What else is left of it, in the shade of a stone or a hollow: middle, half as long and as wide, which way, how thick. */
const LEFT: readonly (readonly [x: number, z: number, long: number, wide: number, turn: number, thick: number])[] = [[151, -268, 9, 4.6, 0.3, 1.1], [90, -311, 8, 4, -0.5, 0.9], [238, -291, 7, 3.4, 0.9, 0.8], [217, -296, 5, 3, -0.2, 0.6], [74, -286, 6, 3, 0.7, 0.6], [208, -284, 7, 3.4, 1.2, 0.8], [168, -286, 6, 3.4, -0.4, 0.7]]
/** How high over the snow one stands on the sledge, and where that waits. */
export const SLATS = 2.7, START = { x: 193, y: 121.6, z: -351.5 } as const
/** The way up to it: along the wall, where the wind has piled the snow up higher and higher. */
export const DRIFT = track(rounded([[240, -344.4], [232, -347.4], [223, -349.8], [213, -351.2], [202, -351.5]]))
export type Ground = (x: number, z: number) => number
/** So thick it lies there, `inside` metres from its edge in; and before that edge what is left of where it ended last week, thinner and thinner over the width of a wheel. It lies before it and not on it: whoever rolls out of the snow is turned aside by every hand's breadth it is higher there. */
const withHem = (thick: number, inside: number): number => Math.hypot(thick, 0.42 * rise(-2.8, 0.7, inside))
/** How high the snow lies at a point; where there is none, a little below the ground. */
export function snowOver(ground: Ground): Ground {
  const road = new Map<number, number>()
  const path = (s: number): number => { const k = Math.round(s); if (!road.has(k)) { const p = PATH.at(k); road.set(k, ground(p.x, p.z)) } return road.get(k)! }
  const near = (x: number, z: number): boolean => (x > 92 && x < 250 && z < -262 && (x < 214 || z < -324)) || LEFT.some(([a, b]) => Math.abs(x - a) < 13 && Math.abs(z - b) < 13)
  return (x, z) => {
    const g = ground(x, z)
    if (!near(x, z)) return g - 0.14
    const p = PATH.near(x, z), up = -p.aside, roof = rise(-0.4, 0.2, underRoof(x, z))
    // (Before its two ends the drift keeps back behind the wall of the hollow: there stands the face of the ice.)
    const ends = rise(ROOF.from - 11, ROOF.from - 4, p.s) * (1 - rise(ROOF.to + 4, ROOF.to + 11, p.s))
    // The drift behind the wall: how far inside of its edge one is, and how thick it is there.
    const inside = Math.min(x - WEST + 3 * hills(z / 7, 3, 4), EAST - x + 3 * hills(z / 9, 5, 5) - rise(-346, -330, z) * 6, up - mix(6.4 + 1.5 * hills(x / 8, 2, 6) + 4.4 * ends, -9, roof))
    const drift = g + withHem(5.2 * rise(0, 9, inside), inside) + 1.6 * rise(-346, -362, z)
    const over = path(clamp(p.s, 0, PATH.long)) + 10.2 + 0.17 * Math.max(up, -3) + 0.0018 * up * up, wide = rise(ROOF.from - 11, ROOF.from - 1.5, p.s) * (1 - rise(ROOF.to + 1.5, ROOF.to + 11, p.s))
    let y = mix(drift, g + (over - g) * rise(0, 6, inside), wide)
    // The tongue, and the bank which the sledge throws up on the outside of its bend.
    const t = TONGUE.near(x, z), half = mix(8.5, 5.4, clamp(t.s / TONGUE.long)) + 1.3 * hills(t.s / 6, t.aside > 0 ? 8 : 4, 7), end = Math.min(half - Math.abs(t.aside), TONGUE.long - t.s, t.s + 5)
    const tongue = t.d > 14 ? 0 : withHem(2.3 * rise(0, 4.5, end), end)
    y = Math.max(y, g) + tongue * (1 - rise(0, 4, Math.max(y, g) - g))
    for (const [px, pz, long, wide_, turn, thick] of LEFT) {
      const [dx, dz] = [x - px, z - pz]
      if (Math.abs(dx) > 14 || Math.abs(dz) > 14) continue
      const [c, n] = [Math.cos(turn), Math.sin(turn)], d = 1 - Math.hypot((dx * c + dz * n) / long, (dz * c - dx * n) / wide_) + 0.22 * hills(x / 2.6, z / 2.6, 12)
      y = Math.max(y, g + Math.hypot(thick * rise(0, 0.55, d), 0.34 * rise(-0.45, 0.1, d)) - (d > -0.45 ? 0 : 1))
    }
    const b = RUNS.near(x, z), bank = rise(46, 62, b.s) * (1 - rise(97, 110, b.s))
    if (b.d < 16 && bank) y += bank * (3.4 * Math.exp(-(((b.aside - 7) / 2.3) ** 2)) + 0.05 * Math.max(0, b.aside) ** 1.5 * (b.aside < 7 ? 1 : Math.max(0, 1 - (b.aside - 7) / 3)))
    // Where the sledge stands the wind has heaped it up: a hill to start from, and behind it a sill as high as its slats, up to which the path comes.
    const hill = 1 - rise(4, 11, Math.hypot(x - START.x, z - START.z)), high = START.y + SLATS, sill = rise(START.x + 3.9, START.x + 5.1, x) * (1 - rise(203, 210, x)) * (1 - rise(3.6, 8, Math.abs(z - START.z)))
    y = mix(mix(y, START.y - 0.1 * (START.x - x), hill), Math.max(high, g + 0.03), sill)
    if (x > 196 && z < -326) {
      const d = DRIFT.near(x, z), from = DRIFT.at(0), lies = mix(ground(from.x, from.z) + 0.12, high, clamp(d.s / DRIFT.long))
      // To the left of whoever comes up it falls away, to his right it leans against the wall.
      y = Math.max(y, mix(g - 0.3, lies, (d.aside < 0 ? 1 - rise(3.6, 21, -d.aside) : 1 - rise(9, 14, d.aside) * 0.2) * rise(-3, 1.5, d.s) * (1 - rise(DRIFT.long, DRIFT.long + 6, d.s))))
    }
    const thick = y - g
    // (Under the turf it goes on a little: else its hem runs in teeth from point to point.)
    if (thick < 0.02) return g - 0.14
    // It melts from its edge in: over the last wheel's width it gets thin, in bays, and the last of it is a skin one sees the ground through.
    const lies = mix((thick * thick) / 0.9, thick, rise(0.3, 1.4, thick)) + 0.07 * hills(x / 1.7, z / 1.5, 13) * rise(0.05, 0.3, thick) * (1 - rise(0.5, 1.1, thick)) - 0.05
    // Long waves from the wind, and hardly anything that is smaller: what the sun has dished is the painter's (draw/alp/high.ts), for as shapes of a metre or two they were the folds of a sheet.
    const free = (1 - hill) * (1 - sill) * (x > 203 && z < -334 ? 0.35 : 1) * rise(0, 1.6, thick) * rise(0, 3.2, Math.abs(b.aside) + (b.s > 150 || (b.s <= 0 && b.d > 3) ? 9 : 0))
    return g + lies + (1 - hill) * (1 - sill) * rise(0, 1.6, thick) * 0.5 * hills(x / 15, z / 11, 8) + free * (0.11 * hills(x / 5.2, z / 4.1, 9) + 0.03 * hills(x / 1.9, z / 1.6, 10))
  }
}
/** How high whoever comes along the path finds something to stand on there: the snow, but under its roof the ground. */
export function pathOver(ground: Ground): Ground {
  const top = snowOver(ground)
  return (x, z) => { const { s, aside } = PATH.near(x, z); return s > ROOF.from && s < ROOF.to && Math.abs(aside) < 5 ? ground(x, z) : Math.max(ground(x, z), top(x, z)) }
}
/** How far beside the snow a point lies, in metres, to about a metre: 0 on it, and 9 for all that is farther than that. Each point of the land is worked out once. */
export function besideSnow(ground: Ground): Ground {
  const top = snowOver(ground), known = new Map<number, boolean>(), EACH = 2, FAR = 3
  const lies = (i: number, j: number): boolean => {
    const k = i * 4096 + j, had = known.get(k)
    if (had !== undefined) return had
    const [x, z] = [i * EACH, j * EACH], on = top(x, z) > ground(x, z)
    known.set(k, on)
    return on
  }
  return (x, z) => {
    const [i, j] = [Math.round(x / EACH), Math.round(z / EACH)]
    let far = 9
    for (let b = -FAR; b <= FAR; b++) for (let a = -FAR; a <= FAR; a++) {
      const d = Math.hypot((i + a) * EACH - x, (j + b) * EACH - z)
      if (d < far && lies(i + a, j + b)) far = d
    }
    return far
  }
}
export type { V3 }
