import { bellsOf, type TWELVE } from '../../../alp/bells'
import type { Rules } from '../../../games/alp'
import { board } from '../../../ride'
import { say } from '../../../ride/moments'
import type { Input, State, V3, Wheel, World } from '../../../types'
import { ease, eye, upright } from '../eyes'
import { along } from '../hands'
import type { Directed, Run, Take } from '../told'

/** One of them: how he comes to it and how fast, the tick at which it rings, the hour it is by then, and from where one looks: degrees round the bell (0 from the east, 90 from the north), and over it. */
interface Ring {
  id: (typeof TWELVE)[number]; way?: readonly (readonly [x: number, z: number])[]; y?: number; v: number; rings: number; hour: number; round: number; over: number
  /** He stands there before he goes; or comes on something that leads him; or jumps, in that tick. */
  waits?: number; rail?: readonly [id: string, along: number]; jumps?: number
  /** Where its middle is as it rings, if it hangs on something that gives; and how much larger the picture has to be than for the others. */
  mid?: V3; wider?: number
  /** How far under it the middle of the picture lies, in heights of that (a fifth). */
  low?: number
  /** Where the lens stands and looks instead, where leaves hang on every other side: tried one by one, for no count of them was right. */
  eye?: { at: V3; aim: V3; wide: number }
}
/** From the deepest note to the highest, and from sunrise to evening: the day goes with the bells. */
const RINGS: readonly Ring[] = [
  { id: 'yard', way: [[14, 34], [14.2, 42], [14, 51], [14, 60]], y: 22.5, v: 5, rings: 94, hour: 0, round: 130, over: 4 },
  { id: 'wood', rail: ['wood.larch', 34], v: 3, rings: 161, hour: 0.04, round: 120, over: 5, mid: [-133.8, 80.2, -190.6], low: -0.24, wider: 1.25 },
  { id: 'garden', way: [[159.5, 110.4], [161.1, 108.4], [162.6, 106.5], [163.2, 105.6]], y: 37.9, v: 4, rings: 85, hour: 0.08, round: 345, over: 2 },
  { id: 'hens', way: [[-163.2, 79.2], [-166, 80.5], [-168, 80.6]], y: 50.2, v: 4, rings: 37, hour: 0.12, round: 78, over: 9 },
  { id: 'edge', way: [[-61, 217.4], [-66, 217.4], [-73, 217.4], [-80, 217.4]], y: 21.3, v: 5, rings: 98, hour: 0.18, round: 65, over: 8 },
  { id: 'hives', way: [[-176.5, 19.8], [-173.7, 17.2], [-170.5, 14.5]], y: 52.2, v: 3, waits: 60, rings: 87, hour: 0.25, round: 312, over: 2 },
  { id: 'fall', way: [[172.4, -252.1], [174.9, -253.9], [177.8, -255.3], [180.9, -256.1], [184, -256.1]], y: 79.6, v: 4, rings: 126, hour: 0.33, round: 225, over: 3, wider: 1.15 },
  { id: 'tree', way: [[-161.2, -6.8], [-158.3, -3.9], [-154.6, -0.6]], y: 76.9, v: 4, rings: 108, hour: 0.4, round: 170, over: 40, eye: { at: [-160.9, 82.6, -1.7], aim: [-154.2, 77.4, -0.3], wide: 0.98 } },
  { id: 'mill', way: [[217.4, -85.4], [222, -80.9], [226.3, -76.5]], y: 75.1, v: 4, rings: 106, hour: 0.48, round: 205, over: 4 },
  { id: 'greg', way: [[-14, -222], [-13.4, -211.7]], y: 95, v: 4, rings: 134, hour: 0.55, round: 216, over: 9, wider: 1.4, low: -0.27 },
  { id: 'cairn', way: [[143.6, -276.8], [144.2, -275.7], [144.5, -274.4], [144.3, -273.2], [143.7, -272.3], [142.8, -271.6], [140.9, -271.2]], y: 107.9, v: 2.5, rings: 162, hour: 0.6, round: 112, over: 0 },
  { id: 'hut', way: [[0, 42], [0, 50], [0, 56]], y: 89.63, v: 4.5, rings: 117, hour: 0.645, round: 140, over: 4 },
]
const turn = ([a, b]: NonNullable<Ring['way']>): number => (Math.atan2(a![1] - b![1], b![0] - a![0]) * 180) / Math.PI
const run = ({ id, way, y, v, rings, hour, waits = 0, rail, jumps }: Ring, i: number): Run => ({
  at: way ? [way[0]![0], way[0]![1], turn(way), y] : 'start', play: 'alp', kept: { bells: RINGS.slice(0, i).map((r) => r.id), hour }, long: rings + 260, seed: 1, meets: [['bell', rings + 1]],
  set(s: State, w: World) {
    const r = s.ride as Wheel
    // It stays that hour; but after the last of them the sun goes down.
    Object.assign(s.game as Rules, { hour, told: id === 'hut' ? hour : -1 } satisfies Partial<Rules>)
    if (rail) (board(w, s, rail[0], v), Object.assign(s.rail!, { along: rail[1], off: [0, 0, 0] }))
    // What moves under him is there from the first tick on, and not before: he is put where it will be.
    else r.at = [r.at[0], Math.max(r.at[1], y!), r.at[2]]
    r.v = waits ? 0 : v
    // Nobody plays: one hears the bells (noise/ear.ts).
    say(s, 'hush', 0, r.at)
  },
  keys: () => {
    const on = way && along(way, v)
    return (s, n): Input => (n < waits || (id === 'hut' && n > rings) ? {} : { ...(on ? on(s, n) : { drive: s.ride.v < v ? 1 : 0, lean: -(s.ride as Wheel).lean * 3 }), ...(jumps && n >= jumps && n < jumps + 8 && { jump: true }) })
  },
})

/** Ticks each of them has, and how long before it rings its picture begins; and how long after the last one listens to what the mountains say. */
const EACH = 45, BEFORE = 14, LISTENS = 225
/** The bell is always as large as in the last picture, and in the same place; only what is round it is somewhere else. */
const take = ({ id, rings, round, over, mid, wider = 1, low = 0.2, eye: own }: Ring, from = rings - BEFORE, to = rings - BEFORE + EACH): Take => ({ run: id, from, to, eye(t, _k, shape, w) {
  if (own) return eye(own.at, own.aim, own.wide)
  const { at, size = 2.2 } = bellsOf(w).find((a) => a.bell.id === id)!.bell as Bell, o: V3 = mid ?? [at[0], at[1] - 0.6 * size, at[2]], tall = upright(shape), high = size * (tall ? 5 : 4.2) * wider, wide = 0.7
  // After the last one it goes back, and round him lies all of it.
  const gone = ease(t, EACH - 8, EACH + LISTENS), far = (high / 2 / Math.tan(wide / 2)) * (1 + 2.6 * gone)
  const a = ((round + 0.07 * (t + from - rings)) * Math.PI) / 180, b = ((over + 5 * gone) * Math.PI) / 180, left = (tall ? 0.13 : 0.06) * high
  // He comes from the left: there is a little more room.
  const aim: V3 = [o[0] + Math.sin(a) * left, o[1] - low * high, o[2] + Math.cos(a) * left]
  return eye([aim[0] + Math.cos(a) * Math.cos(b) * far, aim[1] + Math.sin(b) * far, aim[2] - Math.sin(a) * Math.cos(b) * far], aim, wide)
} })
type Bell = { at: V3; size?: number }

/** Twelve bells, one chord, one day. */
export const bells: Directed = {
  name: 'bells',
  runs: Object.fromEntries(RINGS.map((r, i) => [r.id, run(r, i)])),
  takes: RINGS.map((r, i) => take(r, r.rings - BEFORE, r.rings - BEFORE + EACH + (i === RINGS.length - 1 ? LISTENS : 0))),
}
