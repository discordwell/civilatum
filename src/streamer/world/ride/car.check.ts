// The five cars in numbers, against the table they were asked for: `npx tsx src/streamer/world/ride/car.check.ts`. It judges nothing.
import { buildNow } from '../land/build'
import type { Car, CarModel, Input, State } from '../types'
import { carpark } from './carpark'
import { CARS } from './cars'
import { drives, newDriver, onWay } from './drivers'
import { create, step } from './engine'

const w = buildNow(carpark)
const N = Math.PI / 2
const MODELS = Object.keys(CARS) as CarModel[]
const at = (model: CarModel, x: number, z: number, yaw: number, bugs: string[] = []): [State, Car] => {
  const s = create(w, { seed: 3, ride: model, bugs, at: { at: [x, 0, z], yaw } })
  return [s, s.ride as Car]
}
const say = (name: string, cells: string[]) => console.log(name.padEnd(30), ...cells.map((c) => c.padStart(11)))
const each = (name: string, f: (m: CarModel) => string) => say(name, MODELS.map(f))
const until = (s: State, input: Input, done: () => boolean, most = 1800) => {
  let i = 0
  while (!done() && i++ < most) step(w, s, input)
  return i
}
const LANE = -20 // a lane with nothing in it: along x at z = -20
const run = (m: CarModel) => at(m, -30, LANE, 0)

say('', MODELS)
each('0 to 2/3 of its top, s', (m) => { const [s, c] = run(m); return (until(s, { drive: 1 }, () => c.v > (CARS[m].top * 2) / 3) / 60).toFixed(2) })
each('its top, m/s', (m) => {
  const [s, c] = at(m, 0, 98, N)
  let top = 0
  // Round and round the lap's long side: a circle so wide that it costs nothing would leave the lot.
  for (let i = 0; i < 1500 && c.at[2] > -55; i++) { step(w, s, { drive: 1 }); top = Math.max(top, c.v) }
  return `${top.toFixed(1)}/${CARS[m].top}`
})
each('turns within, at 20 m/s or 0.85', (m) => {
  const [s, c] = at(m, 0, 60, 0)
  const v = Math.min(20, CARS[m].top * 0.85)
  c.v = v
  const [x, z]: number[][] = [[], []]
  for (let i = 0; i < 420; i++) {
    step(w, s, { drive: Math.hypot(c.v, c.side) < v ? 1 : 0, lean: -1 })
    if (i > 60 && !s.fall) { x.push(c.at[0]); z.push(c.at[2]) }
  }
  return `${((Math.max(...x) - Math.min(...x) + Math.max(...z) - Math.min(...z)) / 4).toFixed(1)} m`
})
each('turns within, at 6 m/s', (m) => {
  const [s, c] = run(m)
  c.v = 6
  const [x, z]: number[][] = [[], []]
  for (let i = 0; i < 700; i++) { step(w, s, { drive: Math.hypot(c.v, c.side) < 6 ? 1 : 0, lean: 1 }); if (i > 200) { x.push(c.at[0]); z.push(c.at[2]) } }
  return `${((Math.max(...x) - Math.min(...x) + Math.max(...z) - Math.min(...z)) / 4).toFixed(1)} m`
})
each('stops from there, m', (m) => { const [s, c] = run(m); c.v = 20; const x = c.at[0]; until(s, { drive: -1 }, () => c.v < 0.5); return (c.at[0] - x).toFixed(1) })
for (const hold of [2, 30]) each(`hops, held ${hold} ticks: high, s`, (m) => {
  const [s, c] = run(m)
  for (let i = 0; i < 40; i++) step(w, s, {})
  for (let i = 0; i < hold; i++) step(w, s, { jump: true })
  let high = 0, air = 0
  for (let i = 0; i < 160; i++) { step(w, s, {}); high = Math.max(high, c.at[1]); air = Math.max(air, c.air) }
  return `${high.toFixed(1)} ${(air / 60).toFixed(2)}`
})
each('a slide of 1.5 s pushes for', (m) => {
  const [s, c] = at(m, -20, 40, 0)
  c.v = Math.min(20, CARS[m].top * 0.9)
  for (let i = 0; i < 4; i++) step(w, s, { drive: 1, lean: 1, jump: true })
  for (let i = 0; i < 130 && Math.abs(c.drift) < 1.5; i++) step(w, s, { drive: 1, lean: 1 })
  const slid = Math.abs(c.drift)
  for (let i = 0; i < 20 && !c.push; i++) step(w, s, { drive: 1 })
  return slid < 1.4 ? 'no slide' : `${c.push.toFixed(2)} s`
})
each('leans out of a bend, degrees', (m) => {
  const [s, c] = at(m, 0, 60, 0)
  c.v = Math.min(20, CARS[m].top * 0.85)
  let most = 0
  for (let i = 0; i < 120; i++) { step(w, s, { drive: 1, lean: 1 }); if (i > 5) most = Math.max(most, Math.abs(c.roll)) }
  return ((most * 180) / Math.PI).toFixed(0)
})
each('dropped at random: on wheels', (m) => {
  let good = 0
  const n = 60
  for (let i = 0; i < n; i++) {
    const [s, c] = run(m)
    const d = (k: number) => Math.sin(i * 12.9 + k * 78.2) * 3.1
    Object.assign(c, { at: [-30, 5, LANE], v: 12 * Math.abs(Math.sin(i)), pitch: d(1), roll: d(2), spin: [d(3), d(4), d(5)], air: 20, vy: 2 })
    let over = 0
    for (let j = 0; j < 100; j++) { step(w, s, {}); over = Math.max(over, c.over) }
    if (over < 10) good++
  }
  return `${Math.round((good / n) * 100)}%`
})
each('on its roof, back up after, s', (m) => {
  const [s, c] = run(m)
  Object.assign(c, { at: [-30, Math.max(...CARS[m].hull.map((b) => b[1] + b[3])) + 0.3, LANE], roll: Math.PI, air: 40, vy: -9 })
  for (let i = 0; i < 6; i++) step(w, s, {})
  return ((until(s, {}, () => c.air === 0 && Math.abs(c.roll) < 0.6) + 6) / 60).toFixed(2)
})
each('a wall: thrown at, m/s', (m) => {
  for (let v = 4; v < 40; v++) {
    const [s, c] = at(m, 11.5, -84, N)
    c.v = v
    let hits = 0
    for (let i = 0; i < 90 && !s.fall; i++) { hits = c.v; step(w, s, {}) }
    if (s.fall) return hits.toFixed(1)
  }
  return 'never'
})
for (const skill of [1, 0.4]) each(`three laps, skill ${skill}: s, crashes`, (m) => {
  const way = w.ways['lot.lap']
  const from = onWay(way, 0)
  const [s, c] = at(m, from.at[0], from.at[2], from.yaw)
  const me = newDriver(skill, 1)
  let falls = 0, roof = 0, i = 0
  for (; i < 60 * 260 && me.laps < 3; i++) {
    const was = s.fall
    step(w, s, drives(way, me, c, s.tick))
    if (s.fall && !was) falls++
    if (c.over === 12) roof++
  }
  return me.laps < 3 ? `lost ${Math.round(me.far)}` : `${(i / 180).toFixed(1)}  ${falls}+${roof}`
})
each('ms a tick, with 60 loose', (m) => {
  const [s] = at(m, 0, 0, N)
  let [all, n, most] = [0, 0, 0]
  for (let i = 0; i < 900; i++) {
    const t = performance.now()
    step(w, s, { drive: 1 })
    const took = performance.now() - t
    if (i > 200) { all += took; n++; most = Math.max(most, took) }
  }
  return `${(all / n).toFixed(2)} ${most.toFixed(1)}`
})
