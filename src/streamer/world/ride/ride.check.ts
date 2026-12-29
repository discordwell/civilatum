// node node_modules/tsx/dist/cli.mjs src/streamer/world/ride/ride.check.ts [numbers|slopes|people] [seeds]
// numbers: what the table of WORLD.md, "The ride", asks for. slopes: hands off on every slope. people: the course of the park.
import { floorNo } from '../solid/floors'
import { Shell, solidOf } from '../solid'
import type { Floor, Input, Land, State, V3, Wheel, World } from '../types'
import { create, step } from './engine'

const [what = 'all', count = '40'] = process.argv.slice(2)
const wants = (name: string): boolean => what === 'all' || what === name
const row = (name: string, got: string, asked = ''): void => console.log(`${name.padEnd(46)} ${got.padEnd(30)} ${asked}`)
const f1 = (x: number): string => x.toFixed(1)
const f2 = (x: number): string => x.toFixed(2)

/** Nothing but land, 800 m of it. */
function bare(y: (x: number, z: number) => number, floor: Floor = 'plate'): World {
  const [half, cell, side] = [400, 2, 401]
  const at = (k: number): number => k * cell - half
  const land: Land = { half, side, cell, y: Float32Array.from({ length: side * side }, (_, k) => y(at(k % side), at(Math.floor(k / side)))),
    floor: new Uint8Array(side * side).fill(floorNo(floor)), tint: new Float32Array(0), place: new Uint8Array(side * side), road: new Float32Array(side * side) }
  return { map: { id: 'bare', half, sea: null, places: [], start: { at: [0, 0, 0], yaw: 0 } } as unknown as World['map'], land, solid: solidOf(land, new Shell()),
    blocks: [], copies: [], loose: [], actors: [], rails: [], airs: [], waters: [], hats: [], spots: {}, ways: {} }
}
const flat = bare(() => 0)
interface Run { s: State; r: Wheel; go(ticks: number, key?: Input, until?: (r: Wheel) => boolean): number }
function run(w: World, seed = 1, v = 0, yaw = 0, at: V3 = [0, 0, 0]): Run {
  const s = create(w, { seed, ride: 'wheel', at: { at: [at[0], w.solid.under(at[0], 1e9, at[2])!.y, at[2]], yaw } })
  const r = s.ride as Wheel
  r.v = v
  return { s, r, go(ticks, key = {}, until) {
    for (let i = 0; i < ticks; i++) {
      step(w, s, key)
      if (until?.(s.ride as Wheel) || s.fall) return i + 1
    }
    return ticks
  } }
}
const tan = (d: number): number => Math.tan((d * Math.PI) / 180)

if (wants('numbers')) {
  console.log('\n-- rolling')
  let a = run(flat)
  const to8 = a.go(900, { drive: 1 }, (r) => r.v >= 7.8) / 60
  a.go(600, { drive: 1 })
  const top = a.r.v
  a.r.v = 8
  const stop = a.go(600, { drive: -1 }, (r) => r.v <= 0.05) / 60
  a = run(flat, 1, 8)
  const out = a.go(900, {}, (r) => r.v <= 0.05) / 60
  row('to 7.8 m/s, and its top', `${f1(to8)} s, ${f1(top)} m/s`, '3 s, 8 m/s')
  row('from 8 to a stand: S, and hands off', `${f1(stop)} s, ${f1(out)} s`, '2 s')
  for (const d of [4, 8, 14, 20, 28, 34]) {
    a = run(bare((x) => x * tan(d)), 1, 0, 0, [-300, 0, 0])
    a.go(420, { drive: 1 })
    const up = a.r.v
    a = run(bare((x) => -x * tan(d)), 1, 0, 0, [-300, 0, 0])
    a.go(900, { drive: 1 })
    const down = a.r.v
    a = run(bare((x) => -x * tan(d)), 1, 4, 0, [-300, 0, 0])
    a.go(900)
    row(`${d} degrees: up, down, down hands off`, `${f1(up)}  ${f1(down)}  ${f1(a.r.v)} m/s`, d === 28 ? 'climbs 28; downhill up to 18' : '')
  }
  console.log('\n-- turning: a key held')
  for (const v of [0, 1.5, 3, 5, 8, 11, 14, 18]) {
    const tell: number[] = []
    let [radius, lean, trouble, down] = [0, 0, 0, 0]
    a = run(flat, 1, v)
    let yaw = a.r.yaw
    for (let i = 1; i < 900 && !down; i++) {
      a.r.v = v
      a.go(1, { drive: v ? 1 : 0, lean: 1 })
      const w = (yaw - a.r.yaw) * 60
      yaw = a.r.yaw
      if (i === 15 || i === 60) tell.push(w)
      if (i === 75) [radius, lean] = [v / w, a.r.lean]
      if (!trouble && a.r.trouble) trouble = i / 60
      if (a.s.fall) down = i / 60
    }
    row(`${v} m/s`, `${f1(radius)} m, lean ${f2(lean)}`, `turns ${tell.map((x) => f2(x)).join(' / ')} a second after 1/4 and 1 s; wobbles at ${trouble ? f1(trouble) : '-'} s, down ${down ? `${f2(down - trouble)} s later` : 'never'}`)
  }
  row('asked', '9 m at 8 m/s, 3 m at 3', 'a wobble warns for 1.0 to 1.3 s')
  console.log('\n-- saving: how long after the wobble begins the other key, or none, still brings him back')
  for (const v of [3, 5, 8]) {
    const last = (key: Input): number => {
      for (let wait = 90; wait >= 0; wait--) {
        const b = run(flat, 1, v)
        for (let i = 0; i < 900 && !b.r.trouble; i++) { b.r.v = v; b.go(1, { drive: 1, lean: 1 }) }
        for (let i = 0; i < wait; i++) { b.r.v = v; b.go(1, { drive: 1, lean: 1 }) }
        if (b.s.fall) continue
        for (let i = 0; i < 45; i++) b.go(1, { drive: 1, ...key })
        b.go(120, { drive: 1 })
        if (!b.s.fall) return wait / 60
      }
      return -1
    }
    row(`${v} m/s: the other key, letting go`, `${f2(last({ lean: -1 }))} s, ${f2(last({}))} s`)
  }
  console.log('\n-- jumping')
  for (const [name, ticks, thunk, asked] of [['tapped', 2, false, '0.6 m high, 4.5 far'], ['held', 40, false, '1.6, 7.5'], ['held, on the thunk', 40, true, '2.7, 10']] as const) {
    a = run(flat, 1, 8)
    const turn = 8 / 60
    a.r.turn = thunk ? 2 * Math.PI - (ticks + 1) * turn : Math.PI - ticks * turn
    a.go(ticks, { drive: 1, jump: true })
    a.go(1, { drive: 1 })
    for (let i = 0; i < 30 && !a.r.air; i++) a.go(1, { drive: 1 })
    const x = a.r.at[0]
    let high = 0
    for (let i = 0; i < 200 && a.r.air; i++) {
      a.go(1, { drive: 1 })
      high = Math.max(high, a.r.at[1])
    }
    row(name, `${f2(high)} m high, ${f1(a.r.at[0] - x)} m far`, asked)
  }
}

if (wants('slopes')) {
  console.log('\n-- hands off, 20 s each, twenty seeds, from 0, 4, 8 and 14 m/s in eight directions: how many fall')
  for (const floor of ['plate', 'grass', 'dirt', 'stone', 'sand'] as const) for (const d of [0, 7, 14, 20]) {
    const w = bare((x) => x * tan(d), floor)
    let [falls, all, worst] = [0, 0, 0]
    for (let seed = 1; seed <= 20; seed++) for (const v of [0, 4, 8, 14]) for (let k = 0; k < 8; k++) {
      const b = run(w, seed, v, (k * Math.PI) / 4)
      for (let i = 0; i < 1200 && !b.s.fall; i++) {
        b.go(1)
        worst = Math.max(worst, Math.abs(b.r.lean))
      }
      all++
      if (b.s.fall) falls++
    }
    row(`${floor}, ${d} degrees`, `${falls} of ${all}`, `leans at most ${f2(worst)}`)
  }
}
void count
