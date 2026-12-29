import type { Spot, V3 } from '../../types'

// The line of the race track: straight pieces and round bends, with a height for every metre. `s` is metres along it from the
// gate, the way cup 1 is driven. Whatever stands beside the track or drives on it asks here.

/** The corners, in the order they are driven: x, z, radius, and how far the road leans into the bend, in degrees. */
const CORNERS: readonly (readonly [x: number, z: number, r: number, bank: number])[] = [
  [206.4, 14.1, 27.6, 7], [252.5, 25.1, 27.6, 0], [237.6, 196, 27, 8], [295, 195.5, 27, 8], [295, 83, 26, 0], [199, 136, 18, 0], [219, 167, 20, 0],
  [195, 200, 28, 12], [138.6, 181, 28, 12],
]
const GATE: readonly [number, number] = [172.6, 97.9]

/** [s, height]. Between them it goes straight, and every corner is rounded. */
const HIGH: readonly (readonly [number, number])[] = [
  // At the zebra (10) it is as high as the way that comes in there.
  [0, 6.6], [4, 7.05], [16, 7.05], [34, 6.7], [67, 8], [105, 11.3], [148, 14.4], [188, 11], [198, 11], [216, 10], [242, 5.6], [263, 5.2], [351, 5.8], [395, 6.2], [436, 4.9],
  [460, 3.2], [494, 3.6], [525, 4.6], [557, 5.4], [605, 6.2], [648, 6], [690, 6.1],
]
/** The giant cone: its mouth and its tip along the road. */
export const TUNNEL = { mouth: 148, tip: 188 } as const
/** The gap: the bridge that was not made in time. Before it the kicker, 2 m high. */
export const GAP = { from: 198, to: 216 } as const
export const KICKER = { from: 190, long: 8, half: 5.3, high: 2 } as const

interface Piece { s: number; long: number; at: readonly [number, number]; yaw: number; /** To the left, for each metre. */ turn: number; bank: number }

const PIECES: Piece[] = []
{
  const n = CORNERS.length
  const bends = CORNERS.map(([x, z, r, bank], i) => {
    const [p, q] = [CORNERS[(i + n - 1) % n], CORNERS[(i + 1) % n]]
    const [come, go] = [Math.atan2(p[1] - z, x - p[0]), Math.atan2(z - q[1], q[0] - x)]
    const turn = Math.atan2(Math.sin(go - come), Math.cos(go - come))
    const t = r * Math.tan(Math.abs(turn) / 2)
    return { r, turn, bank, come, go, a: [x - Math.cos(come) * t, z + Math.sin(come) * t] as const, b: [x + Math.cos(go) * t, z - Math.sin(go) * t] as const }
  })
  let [s, from]: [number, readonly [number, number]] = [0, GATE]
  const straight = (to: readonly [number, number], yaw: number) => {
    const long = Math.hypot(to[0] - from[0], to[1] - from[1])
    PIECES.push({ s, long, at: from, yaw, turn: 0, bank: 0 })
    s += long
  }
  for (const { r, turn, bank, come, a, b } of bends) {
    straight(a, come)
    PIECES.push({ s, long: r * Math.abs(turn), at: a, yaw: come, turn: Math.sign(turn) / r, bank: Math.tan((bank * Math.PI) / 180) * Math.sign(turn) })
    s += r * Math.abs(turn)
    from = b
  }
  straight(GATE, bends[n - 1].go)
}
const last = PIECES[PIECES.length - 1]
/** Once round, in metres. */
export const LAP = last.s + last.long

const wrap = (s: number): number => ((s % LAP) + LAP) % LAP

const straightTo = (s: number): number => {
  let i = HIGH.length - 1
  while (HIGH[i][0] > s) i--
  const j = (i + 1) % HIGH.length
  return HIGH[i][1] + ((HIGH[j][1] - HIGH[i][1]) * (s - HIGH[i][0])) / ((j ? HIGH[j][0] : LAP) - HIGH[i][0])
}
/** The height of the road, as if nothing were missing and no kicker stood on it. */
export const highAt = table((s) => {
  let sum = 0
  for (let d = -7; d <= 7; d += 2) sum += straightTo(wrap(s + d))
  return sum / 8
})
/** The same, looked up: everybody on the road asks several times a tick. */
function table(of: (s: number) => number): (s: number) => number {
  const n = Math.round(LAP * 2)
  let all: Float64Array | null = null
  return (at) => {
    all ??= Float64Array.from({ length: n + 1 }, (_, i) => of((i / n) * LAP))
    const f = (wrap(at) / LAP) * n, i = Math.min(n - 1, Math.floor(f))
    return all[i] + (all[i + 1] - all[i]) * (f - i)
  }
}

/** Metres up for a metre to the right: the road leans into the two long bends, and into the first. */
export const bankAt = table((s) => {
  let sum = 0
  // It grows over the 12 m before a bend and goes over as many after it.
  for (let i = -6; i <= 6; i++) sum += pieceAt(wrap(s + i * 2)).bank
  return sum / 13
})

/** How wide the road is there, but for the giant cone (giant.ts floorAt) and the far side of the gap. */
export function wideAt(at: number): number {
  const s = wrap(at)
  const step = (from: number, to: number) => Math.min(1, Math.max(0, (s - from) / (to - from)))
  return s < 300 ? (s < 170 ? 14 : 13) : 13 - 2 * step(376, 400) + 3 * step(518, 545)
}

function pieceAt(s: number): Piece {
  let i = PIECES.length - 1
  while (i && PIECES[i].s > s) i--
  return PIECES[i]
}

/** The middle of the road at `s`, or `side` metres to the right of it, and which way it goes there. */
export function trackAt(at: number, side = 0): Spot {
  const s = wrap(at)
  const p = pieceAt(s)
  const d = s - p.s
  const yaw = p.yaw + p.turn * d
  const long = p.turn ? (2 * Math.sin((p.turn * d) / 2)) / p.turn : d
  const mid = p.yaw + (p.turn * d) / 2
  const x = p.at[0] + Math.cos(mid) * long + Math.sin(yaw) * side
  const z = p.at[1] - Math.sin(mid) * long + Math.cos(yaw) * side
  return { at: [x, highAt(s) + bankAt(s) * side, z], yaw }
}

/** Where a point is beside the track: how far along, how far to the right of its middle. Of two roads over each other the one nearer in height. */
export function trackNear(x: number, z: number, y?: number): { s: number; side: number } {
  let best = { s: 0, side: 0, off: Infinity }
  for (const p of PIECES) {
    let [d, side] = [0, 0]
    if (p.turn) {
      const r = 1 / p.turn
      const [cx, cz] = [p.at[0] - Math.sin(p.yaw) * r, p.at[1] - Math.cos(p.yaw) * r]
      const from = Math.atan2(p.at[1] - cz, p.at[0] - cx)
      const gone = -Math.sign(r) * (Math.atan2(z - cz, x - cx) - from)
      d = ((((gone % (Math.PI * 2)) + Math.PI * 2 + 0.5) % (Math.PI * 2)) - 0.5) * Math.abs(r)
      side = (Math.hypot(x - cx, z - cz) - Math.abs(r)) * Math.sign(r)
    } else {
      const [dx, dz] = [x - p.at[0], z - p.at[1]]
      d = dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw)
      side = dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)
    }
    if (d < -0.5 || d > p.long + 0.5) continue
    const off = Math.abs(side) + (y === undefined ? 0 : Math.abs(y - highAt(p.s + d)) * 4)
    if (off < best.off) best = { s: wrap(p.s + d), side, off }
  }
  return { s: best.s, side: best.side }
}

/** The line in steps of about `step` metres from `s0` to `s1`, which may lie past the gate. */
export function stretch(s0: number, s1: number, step = 4, side = 0): V3[] {
  const long = s1 < s0 ? s1 + LAP - s0 : s1 - s0
  const n = Math.max(2, Math.round(long / step))
  return Array.from({ length: n + 1 }, (_, i) => trackAt(s0 + (long * i) / n, side).at)
}

/** The straight piece of road that goes through under the gap. */
export const UNDER = { from: PIECES[10].s, to: PIECES[10].s + PIECES[10].long } as const
