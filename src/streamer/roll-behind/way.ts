// The way up: one line that comes over the plain from the south and winds round the Heap, with the Heap on its left,
// and
// where things are along it. x is east, z is south, y is up. `s` is how far along the way, `d` how far to the right.

/** The points of the way and of every strip are half a wheel apart. */
export const DS = 0.5
export type P2 = readonly [number, number]
const RAD = Math.PI / 180
export const round = (deg: number, r: number): P2 => [r * Math.sin(deg * RAD), r * Math.cos(deg * RAD)]

/** The way, from above: over the plain straight at the Heap, then round it with the Heap on the left. */
const KNOTS: readonly P2[] = [
  [-7, 55], [-7, 49], [-7, 42], [-6.2, 35.5], [-2.6, 30],
  ...([[8, 27], [22, 25.8], [38, 25], [54, 24.6], [70, 24.6], [84, 25], [96, 27], [107, 31], [118, 34], [130, 34.6],
    [142, 32.4],
    [152, 28], [163, 23.8], [176, 21.6], [192, 20.6], [210, 20], [230, 19.4], [250, 18.8], [270, 18.2], [290, 17.6],
      [310, 17],
    [330, 16.4], [348, 15.6], [364, 14.2], [380, 13], [400, 12.2], [430, 11.2], [460, 10.4], [490, 9.6], [520, 8.8],
      [550, 8],
    [580, 7.2], [610, 6.4], [640, 5.6], [670, 4.8], [700, 4]] as const).map(([a, r]) => round(a, r)),
]

export interface Way {
  n: number
  x: number[]
  z: number[]
  y: number[]
  tx: number[]
  tz: number[]
}

export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u
export const clamp = (x: number, lo: number, hi: number): number => (x < lo ? lo : x > hi ? hi : x)
export const smooth = (u: number): number => {
  const x = clamp(u, 0, 1)
  return x * x * (3 - 2 * x)
}

/** A smooth line through the knots, at even steps. */
export function curve(knots: readonly P2[]): { x: number[]; z: number[] } {
  const dense: P2[] = []
  for (let i = 0; i < knots.length - 1; i++) {
    const [a, b, c, d] = [knots[Math.max(0, i - 1)]!, knots[i]!, knots[i + 1]!,
      knots[Math.min(knots.length - 1, i + 2)]!]
    for (let k = 0; k < 24; k++) {
      const t = k / 24
      const f = (p: number, q: number, r: number, w: number): number =>
        0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - w) * t * t + (3 * q - p - 3 * r + w) * t * t * t)
      dense.push([f(a[0], b[0], c[0], d[0]), f(a[1], b[1], c[1], d[1])])
    }
  }
  dense.push(knots[knots.length - 1]!)
  const x = [dense[0]![0]]
  const z = [dense[0]![1]]
  let left = DS
  for (let i = 1; i < dense.length; i++) {
    let [px, pz] = dense[i - 1]!
    const [qx, qz] = dense[i]!
    let l = Math.hypot(qx - px, qz - pz)
    while (l >= left) {
      px += ((qx - px) * left) / l
      pz += ((qz - pz) * left) / l
      l -= left
      left = DS
      x.push(px)
      z.push(pz)
    }
    left -= l
  }
  return { x, z }
}

export const heading = (x: readonly number[], z: readonly number[]): { tx: number[]; tz: number[] } => {
  const tx: number[] = []
  const tz: number[] = []
  for (let i = 0; i < x.length; i++) {
    const [a, b] = [Math.max(0, i - 1), Math.min(x.length - 1, i + 1)]
    const l = Math.hypot(x[b]! - x[a]!, z[b]! - z[a]!) || 1
    tx.push((x[b]! - x[a]!) / l)
    tz.push((z[b]! - z[a]!) / l)
  }
  return { tx, tz }
}

const plan = curve(KNOTS)

/** How far along the way it passes an angle round the Heap. */
export function sAt(deg: number): number {
  let turn = 0
  let last = Math.atan2(plan.x[0]!, plan.z[0]!)
  for (let i = 1; i < plan.x.length; i++) {
    const a = Math.atan2(plan.x[i]!, plan.z[i]!)
    let da = a - last
    if (da > Math.PI) da -= 2 * Math.PI
    if (da < -Math.PI) da += 2 * Math.PI
    turn += da
    last = a
    if ((Math.atan2(plan.x[0]!, plan.z[0]!) + turn) / RAD >= deg) return i * DS
  }
  return (plan.x.length - 1) * DS
}

// ---- Where things are along the way ----

export const START = 4
export const BAR = 21
export const RIVER = { from: sAt(33), to: sAt(33) + 4.7 }
export const CUT = { from: sAt(92), to: sAt(161) }
export const STUNT = { from: sAt(272), to: sAt(272) + 4.3 }
export const GOAL = sAt(357)
/** Where the lower half ends and the way goes on for another day. */
export const END = GOAL + 5

const HEIGHTS: readonly P2[] = [
  [0, 0], [11, 0], [17, 0.9], [24, 0.95], [32, 1.4], [RIVER.from - 4, 2.5], [RIVER.to + 1, 2.6], [sAt(70), 3.8],
    [CUT.from, 5.2],
  [sAt(118), 6.8], [sAt(142), 8.6], [CUT.to, 10], [sAt(190), 11.6], [sAt(224), 14.5], [sAt(234), 14.7],
    [sAt(258), 12.2],
  [STUNT.from, 12.1], [STUNT.to, 12], [STUNT.to + 6, 12.4], [sAt(340), 15.4], [GOAL - 3, 16], [GOAL + 8, 16],
    [sAt(430), 20.5],
  [sAt(520), 25], [sAt(610), 30], [sAt(699), 35],
]
function profile(s: number): number {
  let i = 0
  while (i < HEIGHTS.length - 2 && HEIGHTS[i + 1]![0] < s) i++
  const [a, b] = [HEIGHTS[i]!, HEIGHTS[i + 1]!]
  return lerp(a[1], b[1], clamp((s - a[0]) / (b[0] - a[0]), 0, 1))
}
/** Rounded off, so that no slope starts with a corner. */
const heights = plan.x.map((_, i) => {
  let sum = 0
  for (let k = -5; k <= 5; k++) sum += profile(clamp((i + k) * DS, 0, plan.x.length * DS))
  return sum / 11
})

export const WAY: Way = { n: plan.x.length, x: plan.x, z: plan.z, y: heights, ...heading(plan.x, plan.z) }

/** A place on the way: `d` to the right of it. */
export function onWay(s: number, d = 0): { x: number; y: number; z: number; tx: number; tz: number; yaw: number } {
  const f = clamp(s / DS, 0, WAY.n - 1.001)
  const i = Math.floor(f)
  const u = f - i
  const tx = lerp(WAY.tx[i]!, WAY.tx[i + 1]!, u)
  const tz = lerp(WAY.tz[i]!, WAY.tz[i + 1]!, u)
  return { x: lerp(WAY.x[i]!, WAY.x[i + 1]!, u) - tz * d, y: lerp(WAY.y[i]!, WAY.y[i + 1]!, u),
    z: lerp(WAY.z[i]!, WAY.z[i + 1]!, u) + tx * d,
    tx, tz, yaw: Math.atan2(tx, -tz) }
}

/** The nearest place on the way to a point, looked for near `hint`: the way passes over itself further round. */
export function toWay(x: number, z: number, hint: number, reach = 5): { s: number; d: number } {
  let best = Infinity
  let at = 0
  const from = Math.max(0, Math.floor((hint - reach) / DS))
  const to = Math.min(WAY.n - 1, Math.ceil((hint + reach) / DS))
  for (let i = from; i <= to; i++) {
    const q = (WAY.x[i]! - x) ** 2 + (WAY.z[i]! - z) ** 2
    if (q < best) [best, at] = [q, i]
  }
  const [dx, dz] = [x - WAY.x[at]!, z - WAY.z[at]!]
  return { s: at * DS + dx * WAY.tx[at]! + dz * WAY.tz[at]!, d: -dx * WAY.tz[at]! + dz * WAY.tx[at]! }
}
