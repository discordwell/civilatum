import { atIn } from '../../../deadwatch/ending/mesh'
import { buildNow } from '../../land/build'
import { MAPS } from '../../maps'
import { create, eyeOf, step } from '../../ride'
import { newWheel } from '../../ride/state'
import type { Body, Input, State, V3, Wheel } from '../../types'
import { family, type FamilyMe } from './family'
import { by, onRoad, YAW } from './ground'
import { LINE } from './loop'
<<<<<<< HEAD
import { LUMPS } from '../../cast/figures/storm'
=======
import { LUMPS } from '../../cast/figures'
>>>>>>> boat/beat-odd~1
import { STORM } from './sleeper'
import { inCar, MATTRESS, PILES } from './tower'

// What a person cannot see for himself in a minute: node node_modules/tsx/dist/cli.mjs src/streamer/world/places/exit/exit.check.ts wires|family|tower|storm
//   wires   somebody rides them, falls off the third and then holds W: how long until he is up again, and for how long is he not to be seen
//   family  he stands or rolls about where they drive: for how many ticks is the eye in the wagon, or the wagon before him
//   tower   he rides along, hands off: do the glasses come to him, does he stay on, is he behind the luggage
//   storm   he rolls round it: is the eye ever in it; and into its mouth: how often does the inside view come and go

const w = buildNow(MAPS.island!)
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
const wheel = (s: State): Wheel => s.ride as Wheel
const him = (s: State): V3 => (s.fall ? s.fall.him.at : [s.ride.at[0], s.ride.at[1] + 1.9, s.ride.at[2]])
const start = (at: V3, yaw: number, seed = 1): State => create(w, { ride: 'wheel', seed, at: { at, yaw } })
const them = (s: State): FamilyMe => s.cast.family as FamilyMe
/** To this point, no faster than that. */
const to = (s: State, [x, z]: readonly [number, number], most = 9): Input => {
  const off = wrap(Math.atan2(s.ride.at[2] - z, x - s.ride.at[0]) - s.ride.yaw)
  return { drive: s.ride.v < most ? 1 : 0, lean: Math.max(-1, Math.min(1, -off * 1.6)) }
}
const within = ({ f, half }: Body, p: V3, more = 0): boolean =>
  [f.x, f.y, f.z].every((n, k) => Math.abs((p[0] - f.o[0]) * n[0] + (p[1] - f.o[1]) * n[1] + (p[2] - f.o[2]) * n[2]) < half[k]! + more)
const between = (b: Body, p: V3, q: V3): boolean =>
  Array.from({ length: 41 }, (_, i) => i / 40).some((u) => within(b, [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u], -0.1))
/** The longest stretch of ticks for which something held. */
function longest(): (now: boolean) => number {
  let [run, most] = [0, 0]
  return (now) => (most = Math.max(most, (run = now ? run + 1 : 0)))
}

function wires(): void {
  const poles = [[-178.2, -159.4], [-194, -164], [-213, -179], [-232, -193]] as const
  for (let seed = 1; seed <= 16; seed++) {
    const s = create(w, { ride: 'wheel', seed, at: w.spots['exit.wires']! })
    const seen: number[] = [], hid = longest()
    let [held, until, fell, up, worst] = [0, 0, 0, 0, 0]
    // He sees it a quarter of a second late.
    const person = (): Input => {
      seen.push(wheel(s).lean)
      if (!s.rail) return to(s, poles.find(([x, z]) => (x - s.ride.at[0]) * -0.78 + (z - s.ride.at[2]) * -0.62 > 0.4) ?? poles[3], 2.5)
      const late = seen.at(-16) ?? 0, want = Math.abs(late) > 0.17 ? -Math.sign(late) : 0
      if (s.tick >= until && want !== held) [held, until] = [want, s.tick + 10]
      return { drive: Math.abs(late) > 0.34 ? 0 : 1, lean: held }
    }
    for (let i = 0; i < 4800 && !up; i++) {
      if (!fell && s.ride.at[1] < 17.5) fell = i
      step(w, s, fell ? { drive: 1 } : s.fall ? {} : person())
      if (fell) worst = hid(!!w.solid.ray(eyeOf(w, s).at, him(s)))
      if (fell && i - fell > 60 && !s.fall && s.ride.at[1] > 11 && !wheel(s).air) up = i
    }
    console.log(seed, !fell ? 'across' : up ? `up after ${((up - fell) / 60).toFixed(1)} s, not seen for ${worst} ticks` : 'NOT UP', s.lost ? 'LOST' : '', 'at', onRoad(s.ride.at[0], s.ride.at[2]).map(Math.round).join(', '))
  }
}

function drives(): void {
  const cases: [string, V3, number, number][] = []
  for (const [a, r] of [[36, 1.5], [36, 4], [45, 2.5], [60, 2.2], [75, -1], [85, 4]] as const) for (const t of [0, 0.5, Math.PI, -1.5]) {
    const [x, z] = by(a, r)
    cases.push([`stands ${a}, ${r}, turned ${t.toFixed(1)}`, [x, 12, z], YAW + t, 0])
  }
  for (const i of [7, 9, 11, 13, 15, 17]) for (const t of [0, 1.5, Math.PI]) {
    const [[x, z], [x2, z2]] = [LINE[i]!, LINE[i + 1]!]
    cases.push([`stands on the loop at ${i}, turned ${t.toFixed(1)}`, [x, 12.2, z], Math.atan2(z - z2, x2 - x) + t, 0])
  }
  for (const [a, r, t] of [[20, 1, 0], [30, 3, 0], [120, -2, Math.PI], [100, 3, Math.PI], [60, 5, 0]] as const) for (const v of [2, 5]) {
    const [x, z] = by(a, r)
    cases.push([`rolls from ${a}, ${r} at ${v} m/s`, [x, 12, z], YAW + t, v])
  }
  for (const [name, at, yaw, v] of cases) {
    const s = start(at, yaw, 5), hid = longest(), held = longest()
    let [inside, before, waits] = [0, 0, 0]
    for (let i = 0; i < 2700; i++) {
      step(w, s, { drive: s.ride.v < v ? 1 : 0 })
      const eye = eyeOf(w, s).at
      if (!them(s) || them(s).on) continue
      const [b] = family.hides!(them(s))
      if (within(b!, eye)) inside++
      before = hid(between(b!, him(s), eye))
      waits = held(them(s).held > 0)
    }
    console.log(name.padEnd(36), `eye in it ${inside} ticks, it before him at most ${before}, held up ${(waits / 60).toFixed(0)} s`)
  }
}

function tower(): void {
  for (const [name, p] of [['the mattress', MATTRESS], ['step 1', PILES[0]!], ['step 2', PILES[1]!], ['the top', PILES[2]!]] as const) for (const wait of [60, 700, 1400]) {
    const s = start([-172, 19, -153], YAW, 4), hid = longest()
    for (let i = 0; i < wait; i++) step(w, s, {})
    const at = atIn({ o: them(s).at, x: [Math.cos(them(s).yaw), 0, -Math.sin(them(s).yaw)], y: [0, 1, 0], z: [Math.sin(them(s).yaw), 0, Math.cos(them(s).yaw)] }, [p.x + (p === MATTRESS ? 0.5 : 0), p.top, p.z])
    Object.assign(s, { fall: null, ride: newWheel({ at, yaw: them(s).yaw }) })
    let [t, worst] = [0, 0]
    for (; t < 2400 && inCar(them(s), s.ride.at)[1] > 6; t++) {
      step(w, s, {})
      const eye = eyeOf(w, s).at, all = family.body!(them(s))
      worst = hid([all[0]!, all[2]!, all[3]!].some((b) => between(b, him(s), eye)))
    }
    console.log(name.padEnd(13), wait, s.found.includes('dad') ? 'has the glasses' : 'no glasses', t < 2400 ? `off after ${(t / 60).toFixed(0)} s` : 'still on', `behind the luggage for at most ${worst} ticks`)
  }
}

function storm(): void {
  const [c, n] = [Math.cos(STORM.yaw), Math.sin(STORM.yaw)]
  const own = (p: V3): V3 => { const [x, z] = [p[0] - STORM.at[0], p[2] - STORM.at[2]]; return [x * c - z * n, p[1] - STORM.at[1], x * n + z * c] }
  const map = (x: number, z: number): [number, number] => [STORM.at[0] + x * c + z * n, STORM.at[2] - x * n + z * c]
  const inIt = (p: V3): boolean => { const q = own(p); return LUMPS.some(([x, y, z, rx, ry, rz]) => ((q[0] - x) / rx) ** 2 + ((q[1] - y) / ry) ** 2 + ((q[2] - z) / rz) ** 2 < 0.9) }
  const round = [[-4, 23.5], [-14, 18.5], [-21.5, 9], [-22, 0], [-21.5, -9], [-14, -18.5], [-4, -23.5]].map(([x, z]) => map(x!, z!))
  for (const path of [round, [...round].reverse()]) {
    const s = start([path[0]![0], 13, path[0]![1]], Math.atan2(path[0]![1] - path[1]![1], path[1]![0] - path[0]![0]), 2), hid = longest()
    let [k, inside, worst, t] = [1, 0, 0, 0]
    for (; t < 2400 && k < path.length; t++) {
      if (Math.hypot(path[k]![0] - s.ride.at[0], path[k]![1] - s.ride.at[2]) < 3) k++
      else step(w, s, to(s, path[k]!, 5))
      const eye = eyeOf(w, s).at
      if (inIt(eye)) inside++
      worst = hid(!!w.solid.ray(him(s), eye))
    }
    console.log('round it:', `eye in it ${inside} of ${t} ticks, he hidden for at most ${worst}, got to ${k} of ${path.length}`)
  }
  const [x, z] = map(22, 0)
  const s = start([x, 12.3, z], STORM.yaw + Math.PI, 2)
  const log: string[] = []
  for (let i = 0; i < 840; i++) {
    step(w, s, {})
    const now = w.lenses.find((l) => l.id === 'exit.inside')!.eye(s, 1.78, eyeOf(w, s)) ? 'inside' : 'outside'
    if (!log.at(-1)?.startsWith(now)) log.push(`${now} from ${(i / 60).toFixed(1)} s`)
  }
  console.log('before its mouth, hands off:', log.join(', '))
}

const all = { wires, family: drives, tower, storm }
for (const [name, run] of Object.entries(all)) if (!process.argv[2] || process.argv[2] === name) {
  console.log(`---- ${name}`)
  run()
}
