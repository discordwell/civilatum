import { diceOf } from '../../../land/noise'
import { edge } from '../../height'
import { LONG, middle, POOL, RUN } from '../../stream'
import { offBoards, offChannel } from './works'

// Every stone that lies in the brook or at its edge: the water goes round them (water.ts), and they are set down where they are (rocks.ts). Whoever moves one moves the water with it.

/** Its middle, how high its top is, half as wide as it is where the water meets it; `flat`: one can stand on it. `kind`: which of the shapes (rocks.ts). */
export interface Stone { x: number; z: number; top: number; r: number; yaw: number; kind: number; flat?: true }

const dice = diceOf('the stones of the brook')
const between = (a: number, b: number): number => a + (b - a) * dice()

/** Across the bend, from the western bank to the eastern one: wet, flat, a hand apart. Whoever is quick rolls from one to the next, whoever is slow hops. */
const steps: Stone[] = ([[169.6, -172.9, 2.55], [173.8, -172.1, 2.2], [178, -172.6, 2.15], [182.2, -171.4, 2.35], [186.3, -171.6, 2.15], [190.4, -170.2, 2.6]] as const)
  .map(([x, z, r], i) => ({ x, z, r, top: 66.1 + 0.55 + (i % 2) * 0.1, yaw: i * 1.9, kind: 6, flat: true }))

/** Where it goes over a step stones hold it up: between them it goes through. */
function* sills(): Generator<Stone> {
  let from = 0
  for (let i = 1; i < RUN.length; i++) {
    const [a, b] = [RUN[i - 1]!, RUN[i]!]
    from = nearestTo(a.x, a.z, from)
    if (a.y - b.y < 1 || i === RUN.length - 1) continue
    const m = middle(1, from + 0.6), [wx, wz] = m.way
    for (let side = -m.wide - 0.6, k = 0; side < m.wide + 1.4; k++) {
      const r = between(0.9, 2.1) * (Math.abs(side) > m.wide * 0.6 ? 1.35 : 0.85), go = between(-0.5, 1.5)
      side += r
      yield { x: m.x + wz * side + wx * go, z: m.z - wx * side + wz * go, r, top: m.y + r * between(0.12, 0.62), yaw: dice() * 6.28, kind: Math.floor(dice() * 6) }
      side += r * 0.75 + between(0.5, 2.3) * (Math.abs(side) < m.wide * 0.6 ? 1.4 : 0.35)
    }
    // And one lower down that splits what comes over.
    const n = middle(1, from + between(4, 5.4)), out = between(-0.45, 0.45) * n.wide, r = between(0.9, 1.5)
    yield { x: n.x + n.way[1] * out, z: n.z - n.way[0] * out, r, top: n.y + r * 0.55, yaw: dice() * 6.28, kind: Math.floor(dice() * 6) }
  }
}
/** The metre of the run that lies nearest to a point, looked for from metre `from` on. */
function nearestTo(x: number, z: number, from = 0): number {
  let [best, at] = [Infinity, from]
  for (let i = from; i <= LONG[1]; i++) {
    const m = middle(1, i), d = Math.hypot(m.x - x, m.z - z)
    if (d < best) [best, at] = [d, i]
    else if (d > best + 30) break
  }
  return at
}
/** Along both banks, in twos and threes, half in the water and half out of it; and now and then one that lies in the middle. */
function* banks(): Generator<Stone> {
  for (const run of [0, 1] as const) for (let i = 4; i < LONG[run] - 3; i += between(2.4, 6.5)) {
    const m = middle(run, i), side = dice() < 0.5 ? 1 : -1, [wx, wz] = m.way
    if (run === 1 && Math.hypot(m.x - POOL.x, m.z - POOL.z) < POOL.r + 3) continue
    // Where one goes over them, and where the banks of gravel are, there are none.
    if (run === 1 && m.z > -178 && m.z < -163) continue
    for (let k = Math.floor(between(1, 3.6)); k > 0; k--) {
      const big = dice() ** 2, r = 0.55 + big * (run ? 2.4 : 1), go = between(-2, 2)
      // On the shore of gravel they lie up where it is dry: whoever is washed up there finds nothing in his way.
      const out = side * (m.wide + (run && side < 0 ? between(1, 3) + r * 0.7 : between(-0.7, 1.5) + r * 0.25))
      yield { x: m.x + wz * out + wx * go, z: m.z - wx * out + wz * go, r, top: m.y + r * between(0.3, 0.95), yaw: dice() * 6.28, kind: Math.floor(dice() * 6) }
    }
    if (dice() < 0.24 && run) {
      const r = between(0.6, 1.5), out = between(-0.5, 0.5) * m.wide
      yield { x: m.x + wz * out, z: m.z - wx * out, r, top: m.y + r * between(0.1, 0.6), yaw: dice() * 6.28, kind: Math.floor(dice() * 6) }
    }
  }
}
/** Round the pool under the fall: what has come down from the wall. */
const fallen: Stone[] = ([[165.6, -225.4, 1.7], [168.2, -222.6, 0.9], [176, -223.6, 1.2], [196.6, -229.6, 2.8], [194, -226, 1.5], [198.2, -235.5, 1.9], [176.4, -247.6, 2.2], [190.2, -248.2, 2.6], [186.6, -245.4, 1.3], [173.6, -243.6, 1.2], [189, -232.4, 1.1]] as const)
  .map(([x, z, r], i) => ({ x, z, r, top: POOL.y + r * (0.45 + (i % 3) * 0.2), yaw: i * 2.3, kind: i % 6 }))

/** Under which it comes out of the ground. */
const source: Stone[] = ([[189.6, -313.4, 3.1], [185.4, -311.4, 2.1], [193.4, -310.6, 2.3], [187, -309.2, 1.1], [191.4, -307.8, 0.8], [183.6, -307.4, 1.3], [195.2, -306.4, 1.2], [187.6, -316.4, 2.4]] as const).map(([x, z, r], i) => ({ x, z, r, top: 100.1 + r * (0.62 + (i % 3) * 0.14), yaw: i * 2.1, kind: [2, 0, 4, 5, 1, 0, 2, 4][i]! }))
/** Between which it goes over the edge. */
const last: Stone[] = ([[284.9, 80.4, 1.7], [283.5, 83.4, 0.8], [277.2, 93, 2.1], [279.4, 91.6, 1.1], [282.2, 89.4, 0.9]] as const).map(([x, z, r], i) => ({ x, z, r, top: 18.8 + r * (0.5 + (i % 2) * 0.2), yaw: i * 1.7, kind: (i * 2) % 6 }))

/** What lies under a bridge stays under it. */
const under = (s: Stone): Stone => { const { d, y } = offBoards(s.x, s.z); return d < s.r ? { ...s, top: Math.min(s.top, y - 0.55) } : s }
const apart = (a: Stone, b: Stone): number => Math.hypot(a.x - b.x, a.z - b.z) - (a.r + b.r) * 0.8
export const STONES: readonly Stone[] = [...sills(), ...banks()].reduce<Stone[]>((all, s) => (edge(s.x, s.z) < s.r + 3.4 || offChannel(s.x, s.z) < s.r + 2.3 || all.some((o) => apart(s, o) < 0) ? all : [...all, s]), [...steps, ...fallen, ...source, ...last]).map(under)
