import type { V3 } from '../../../../deadwatch/ending/mesh'
import { hills, mix, rise } from '../../../land/noise'

// Where everything in the garden is. Whoever laid it drew a line from the door of the hut to where the sun comes up, and dug along that: so it has a frame of its own, `s` metres along its middle path towards the sun, `t` metres to the right of it.

export const G = { x: 153, z: 96, turn: (38 * Math.PI) / 180, s: 48, t: 40 } as const
const [C, S] = [Math.cos(G.turn), Math.sin(G.turn)]
/** Of the garden's frame on the map, and back. */
export const on = (s: number, t: number): readonly [x: number, z: number] => [G.x + s * C - t * S, G.z + s * S + t * C]
export const from = (x: number, z: number): readonly [s: number, t: number] => [(x - G.x) * C + (z - G.z) * S, (z - G.z) * C - (x - G.x) * S]
/** What looks along the path into the sun has this `yaw`; to the right of it, back to the gate, to the left. */
export const AHEAD = -G.turn, RIGHT = AHEAD - Math.PI / 2, BACK = AHEAD + Math.PI, LEFT = AHEAD + Math.PI / 2
/** Directions on the map: so far ahead, up, and to the right. */
export const dir = (s: number, y: number, t: number): V3 => [s * C - t * S, y, s * S + t * C]

/** How high the ground lies, without its beds: it goes down towards the sun. */
export const level = (s: number, t: number): number => 25.6 - 0.064 * (s + G.s) - 0.012 * t
/** The middle path: how far its middle is from the straight line, and half its width. At the scarecrow it goes past him on the right. */
export const PATH = 3.7
export const path = (s: number): number => 3.4 * rise(2, 12, s) * (1 - rise(20, 34, s)) + 0.5 * Math.sin(s * 0.11)

/** A bed somebody has dug: from where to where, and what its earth is like: ridges so far apart and so high, which run along the path or across it. */
interface Bed { s: readonly [number, number]; t: readonly [number, number]; apart?: number; high?: number; across?: boolean; lies?: number }
export const BEDS = {
  salad: { s: [-43, -29.5], t: [6.2, 22.4], lies: 0.75 }, saladLeft: { s: [-45, -29.5], t: [-22.4, -6.2], lies: 0.75 },
  onions: { s: [-45.5, -11], t: [30.5, 38.4], apart: 3.9, high: 0.45, lies: 0.8 },
  carrots: { s: [-27.5, 2.5], t: [15.4, 30.4], apart: 5, high: 1.15, lies: 0.75 },
  cabbages: { s: [-45.5, 1], t: [-38.4, -23.2], apart: 7.6, high: 0.6, lies: 0.7 },
  pumpkins: { s: [5, 44], t: [9.5, 38.4], lies: 0.7 },
  berries: { s: [6, 44], t: [-38.4, -8.4], apart: 9.6, high: 1, lies: 0.6 },
} as const satisfies Record<string, Bed>

/** The furrow he rides in: a line of points, no bend of it tighter than whoever only holds W can take, from the gate round behind the salad, through the carrots and under the pumpkins to the can. How deep it is and how wide. */
export const RUN: readonly (readonly [s: number, t: number])[] = [[-49, 1], [-46.6, 7.5], [-43.6, 14.6], [-38.4, 21.4], [-31, 25.6], [-22, 26.2], [-13.5, 23.6], [-5, 21.6], [3, 22.8], [9, 25.2], [14, 26], [19.5, 25.3], [25.2, 22.9], [30.3, 19.6], [33.8, 16.6]]
/** It has been dug on under the can and out to the path, or he would come out below the bed. */
const TROUGH: typeof RUN = [...RUN, [39.8, 10.7], [44.6, 5.6]]
export const FURROW = { deep: 1.3, wide: 4 } as const
/** How far along that line each of its points is. */
const FAR_ON = TROUGH.reduce<number[]>((all, [a, b], i) => { const p = TROUGH[i - 1]; return [...all, p ? all.at(-1)! + Math.hypot(a - p[0], b - p[1]) : 0] }, [])
/** Metres from the middle of that line, and how far along it that is. */
export function onRun(s: number, t: number): readonly [beside: number, along: number] {
  let [far, along] = [Infinity, 0]
  for (let i = 1; i < TROUGH.length; i++) {
    const [[a, b], [c, d]] = [TROUGH[i - 1]!, TROUGH[i]!], [x, y] = [c - a, d - b], l = x * x + y * y, u = Math.min(1, Math.max(0, ((s - a) * x + (t - b) * y) / l)), q = Math.hypot(a + x * u - s, b + y * u - t)
    if (q < far) [far, along] = [q, FAR_ON[i - 1]! + u * Math.sqrt(l)]
  }
  return [far, along]
}
export const besideRun = (s: number, t: number): number => onRun(s, t)[0]
/** Crests across it that lift him a hand's breadth: how far along, and how high. */
const CRESTS: readonly (readonly [along: number, high: number])[] = [[37, 0.62], [54, 0.72], [72, 0.72]]
const crest = (along: number): number => CRESTS.reduce((y, [at, high]) => y + (Math.abs(along - at) < 5 ? high * Math.cos(((along - at) / 10) * Math.PI) ** 2 : 0), 0)
/** Inside a bed 1, and 0 half a metre outside of it: earth slides. */
const inBed = ({ s: [s0, s1], t: [t0, t1] }: Bed, s: number, t: number): number => {
  const e = 0.9
  return rise(-e, e, s - s0) * rise(-e, e, s1 - s) * rise(-e, e, t - t0) * rise(-e, e, t1 - t)
}
/** How high the earth stands over the level at a point: its beds, their ridges, the furrow, and what no rake has got at. */
export function dug(s: number, t: number): number {
  let y = 0
  for (const b of Object.values(BEDS) as Bed[]) {
    const k = inBed(b, s, t)
    if (!k) continue
    const { apart, high = 0, across, lies = 0.6 } = b, along = across ? s - b.s[0] : t - b.t[0]
    // A ridge is broader than its furrow, and no hand draws it quite straight.
    const w = apart ? 0.5 - 0.5 * Math.cos(((along + 0.35 * hills(s / 7, t / 9, 41)) / apart) * 2 * Math.PI) : 0
    y = Math.max(y, k * (lies + high * (w ** 0.8 - 0.45)))
  }
  const [d, along] = onRun(s, t)
  if (d < 7 && s > -G.s) {
    // It is a trough with a bank on both sides that he can lean into.
    // At the gate it is as flat as the path.
    const { wide } = FURROW, begun = rise(-48, -39, s), deep = FURROW.deep * begun
    y = mix(y, 0.55 * begun - deep * (1 - rise(1, wide, d)) + 0.6 * begun * rise(wide * 0.75, wide * 1.1, d) * (1 - rise(wide * 1.2, wide * 1.8, d)), 1 - rise(wide * 1.1, 7, d)) + crest(along) * (1 - rise(wide * 0.6, wide * 1.05, d))
  }
  // Where he rolls it has been rolled.
  return y + (0.16 * hills(s / 1.9, t / 1.9, 42) + 0.09 * hills(s / 0.8, t / 0.8, 43)) * (0.12 + 0.88 * rise(1.4, 3.6, d))
}
/** Where one stands: the level, and all that has been dug. */
export const ground = (s: number, t: number): number => level(s, t) + dug(s, t)
/** A point of it on the map, so far above the earth. */
export const put = (s: number, t: number, up = 0): V3 => { const [x, z] = on(s, t); return [x, ground(s, t) + up, z] }

/** The scarecrow: where his pole stands, and how high over the earth there his arms are (their upper side) and the brim of his hat at its crown. */
export const CROW = { s: 14, t: -1.2, arm: 16.4, reach: 11.8, brim: 17.7 } as const
/** The can, on its side: the middle of its mouth, the way through it, how long it is and how wide inside. */
/** Where the basket stands, beside the gate: free of its post on one side and of the salads on the other. */
export const LUNCH = { s: -44.6, t: -8.2 } as const
export const CAN = { s: 34.6, t: 15.9, ds: 0.707, dt: -0.707, long: 7.4, r: 2.75 } as const
