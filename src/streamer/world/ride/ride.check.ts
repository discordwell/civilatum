// node node_modules/tsx/dist/cli.mjs src/streamer/world/ride/ride.check.ts [numbers|slopes|people] [seeds]
//   ... jolts MINUTES [map]    ways MINUTES [map]    holds PLACES [map] [x z half]
// numbers: what the table of WORLD.md, "The ride", asks for. slopes: hands off on every slope. people: the course of the park.
// jolts: somebody presses anything, and nothing may stick, shake, sink in or jump. ways: people follow every road of a map.
// holds: W and nothing else for 40 s, from anywhere, or from round a point: where does he hang about?
import { floorNo } from '../solid/floors'
import { Shell, solidOf } from '../solid'
import type { Floor, Input, Land, State, V3, Wheel, World } from '../types'
import { buildNow } from '../land/build'
import { create, step } from './engine'
import { eyeOf } from './eye'
import { MAPS } from '../maps'
import { COURSE, LEAPS, park } from './park'
import { person } from './people'

const [what = 'all', count = '40', map = 'park'] = process.argv.slice(2)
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
    blocks: [], copies: [], loose: [], actors: [], rails: [], airs: [], waters: [], hats: [], lenses: [], spots: {}, ways: {} }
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
    let air = 0
    a.go(900, {}, (r) => (r.air && air++, false))
    row(`${d} degrees: up, down, down hands off`, `${f1(up)}  ${f1(down)}  ${f1(a.r.v)} m/s, air ${air}`, d === 28 ? 'climbs 28; downhill up to 18' : '')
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

if (wants('people')) {
  const w = buildNow(park)
  const route = { points: COURSE, leaps: LEAPS, loop: true }
  console.log(`\n-- the course of the park, ${count} runs of three minutes each`)
  for (const [who, busy] of [['beginner', false], ['average', false], ['beginner', 'keeps'], ['beginner', 'lets go'], ['average', 'lets go']] as const) {
    const kinds: Record<string, number> = {}
    const where: Record<string, number> = {}
    let [falls, laps, saves, wobbles, lost, ms] = [0, 0, 0, 0, 0, 0]
    for (let seed = 1; seed <= Number(count); seed++) {
      const s = create(w, { seed, ride: 'wheel', at: { at: [-62, 0, -50], yaw: 0 } })
      const p = person(who, seed, route, busy)
      let [since, was] = [0, 0]
      const t = performance.now()
      for (let i = 0; i < 180 * 60; i++) {
        step(w, s, p(s))
        for (let k = s.moments.length - 1; k >= 0 && s.moments[k]!.tick === s.tick; k--) {
          const m = s.moments[k]!
          if (m.kind === 'fall') {
            falls++
            kinds[m.what!] = (kinds[m.what!] ?? 0) + 1
            const near = `${p.at} ${COURSE[p.at]!.map(Math.round)}`
            where[near] = (where[near] ?? 0) + 1
          } else if (m.kind === 'save') saves++
          else if (m.kind === 'wobble') wobbles++
        }
        if (p.at !== was) [since, was] = [i, p.at]
        // He cannot find back to the way: he is set down on it.
        if (i - since > 14 * 60 && !s.fall) {
          lost++
          since = i
          const at = COURSE[p.at]!
          const from = COURSE[(p.at + COURSE.length - 1) % COURSE.length]!
          s.rail = null
          Object.assign(s.ride, { at: [at[0], w.solid.under(at[0], 99, at[1])!.y, at[1]], yaw: Math.atan2(-(at[1] - from[1]), at[0] - from[0]), v: 0, vy: 0, air: 0, lean: 0, leanV: 0 })
        }
        if (!s.ride.at.every(Number.isFinite)) throw new Error(`no number at tick ${i} of seed ${seed}`)
      }
      ms += performance.now() - t
      laps += p.laps
    }
    const minutes = Number(count) * 3
    console.log('')
    row(`${who}${busy ? `, busy, ${busy}` : ''}`, `${f2(falls / minutes)} falls a minute`, `${f1(wobbles / minutes)} wobbles, ${f1(saves / minutes)} saves, ${f2(lost / minutes)} lost, ${f1(laps / Number(count))} laps; ${JSON.stringify(kinds)}, ${(ms / (minutes * 3600)).toFixed(3)} ms a tick`)
    console.log('   ', Object.entries(where).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([k, n]) => `${k}: ${n}`).join('   '))
  }
}

if (wants('jolts')) {
  // Somebody who presses anything, anywhere: nothing may stick, shake, sink in or jump.
  const w = buildNow(MAPS[map]!)
  const found: Record<string, { n: number; where: string }> = {}
  const note = (what: string, s: State, more = ''): void => {
    const e = (found[what] ??= { n: 0, where: '' })
    if (e.n++ % 8 === 0 && e.n < 50) e.where += `\n     ` + ` [${s.ride.at.map(f1)} v ${f1(s.ride.v)} seed ${s.seed} tick ${s.tick}${more}]`
  }
  const spots = Object.entries(w.spots).flatMap(([name, at]) => (name.endsWith('machine') ? [] : [at]))
  for (let seed = 1; seed <= Number(count) * 2; seed++) {
    let n = seed * 7919
    const dice = (): number => (n = (Math.imul(n, 1103515245) + 12345) >>> 0) / 4294967296
    const s = create(w, { seed, ride: 'wheel', at: spots[seed % spots.length]! })
    let key: Input = {}
    let [until, flips, last, flipsYaw, lastYaw] = [0, 0, 0, 0, 0]
    let mark: { at: V3; tick: number } = { at: s.ride.at, tick: 0 }
    for (let i = 0; i < 60 * 60; i++) {
      if (i >= until) {
        key = { drive: dice() < 0.8 ? 1 : dice() < 0.6 ? -1 : 0, lean: dice() < 0.55 ? 0 : dice() < 0.5 ? 1 : -1, jump: dice() < 0.12 }
        until = i + 8 + dice() * 50
      }
      const [at, yaw, falls, rail] = [s.ride.at, s.ride.yaw, !!s.fall, !!s.rail]
      step(w, s, key)
      const r = s.ride as Wheel
      if (![...r.at, r.v, r.vy, r.yaw, r.lean, r.leanV].every(Number.isFinite)) { note('no number', s); break }
      if (falls || s.held || s.fall || rail || s.rail) { [flips, flipsYaw] = [0, 0]; mark = { at: r.at, tick: i }; continue }
      const [dy, dyaw] = [r.at[1] - at[1], Math.atan2(Math.sin(r.yaw - yaw), Math.cos(r.yaw - yaw))]
      const far = Math.hypot(r.at[0] - at[0], dy, r.at[2] - at[2])
      if (far > Math.hypot(r.v, r.vy, r.side) / 60 + 0.16) note('it jumps', s, ` by ${f2(far)}`)
      if (Math.abs(dyaw) > 0.14) note('it is thrown round', s, ` by ${f2(dyaw)}`)
      flips = dy * last < 0 && Math.abs(dy) > 0.012 ? flips + 1 : Math.max(0, flips - 0.12)
      flipsYaw = dyaw * lastYaw < 0 && Math.abs(dyaw) > 0.012 ? flipsYaw + 1 : Math.max(0, flipsYaw - 0.12)
      ;[last, lastYaw] = [dy, dyaw]
      if (flips > 5) { note('shakes up and down', s); flips = 0 }
      if (flipsYaw > 5) { note('shakes to and fro', s); flipsYaw = 0 }
      const g = w.solid.under(r.at[0], r.at[1] + 0.9, r.at[2])
      if (!r.air && g && g.y > r.at[1] + 0.12 && !r.wet) note('sinks in', s, ` ${f2(g.y - r.at[1])}`)
      if (Math.hypot(r.at[0] - mark.at[0], r.at[1] - mark.at[1], r.at[2] - mark.at[2]) > 0.8 || !key.drive) mark = { at: r.at, tick: i }
      else if (i - mark.tick > 150) { note('is stuck', s); mark.tick = i }
    }
  }
  console.log(`\n-- jolts, in ${Number(count) * 2} minutes of somebody who presses anything`)
  for (const [k, e] of Object.entries(found)) row(k, `${e.n}`, e.where)
  if (!Object.keys(found).length) console.log('none')
}

if (what === 'holds') {
  const w = buildNow(MAPS[map]!)
  const [mx = 0, mz = 0, half = w.map.half * 0.75] = process.argv.slice(5).map(Number)
  let n = 12345
  const dice = (): number => (n = (Math.imul(n, 1103515245) + 12345) >>> 0) / 4294967296
  const rows: [ticks: number, text: string][] = []
  let [all, falls, lost] = [0, 0, 0]
  while (all < Number(count)) {
    const [x, z, yaw] = [mx + (dice() * 2 - 1) * half, mz + (dice() * 2 - 1) * half, dice() * 2 * Math.PI]
    const y = w.solid.under(x, 200, z)?.y ?? -99
    if (y < (w.map.sea ?? -9) + 1) continue
    all++
    const s = create(w, { seed: all, ride: 'wheel', at: { at: [x, y, z], yaw } })
    let [mark, since, most, where, mine] = [s.ride.at, 0, 0, s.ride.at, 0]
    for (let i = 0; i < 2400; i++) {
      step(w, s, { drive: 1 })
      for (let k = s.moments.length - 1; k >= 0 && s.moments[k]!.tick === s.tick; k--) {
        if (s.moments[k]!.kind === 'fall') mine++
        if (s.moments[k]!.kind === 'lost') lost++
      }
      if (s.held || s.rail || Math.hypot(s.ride.at[0] - mark[0], s.ride.at[2] - mark[2]) > 5) [mark, since] = [s.ride.at, i]
      if (i - since > most) [most, where] = [i - since, mark]
    }
    falls += mine
    if (most > 360) rows.push([most, `${f1(most / 60)} s round ${where.map((v) => v.toFixed(0))}, from ${f1(x)}, ${f1(z)}, yaw ${f2(yaw)}; ${mine} falls`])
  }
  console.log(`\n-- W held for 40 s from ${all} places on ${map}: ${rows.length} times he hangs about for more than 6 s; ${f2(falls / all / 40 * 60)} falls a minute, ${lost} times put back`)
  for (const [, text] of rows.sort((a, b) => b[0] - a[0]).slice(0, 30)) console.log('  ', text)
}

if (what === 'ways') {
  const w = buildNow(MAPS[map]!)
  console.log(`\n-- people on the roads of ${map}, ${count} minutes each road`)
  for (const way of Object.values(w.ways)) {
    const every = way.points.filter((_, i) => i % Math.max(1, Math.round(way.points.length / 60)) === 0 || i === way.points.length - 1)
    const flat = every.map((p): readonly [number, number] => [p[0], p[2]])
    const [a, b] = [every[0]!, every[1]!]
    const cells: string[] = []
    for (const [who, busy] of [['beginner', false], ['average', false], ['beginner', 'lets go']] as const) {
      const kinds: Record<string, number> = {}
      let [falls, lost] = [0, 0]
      for (let seed = 1; seed <= Number(count); seed++) {
        const s = create(w, { seed, ride: 'wheel', at: { at: [a[0], a[1] + 1, a[2]], yaw: Math.atan2(-(b[2] - a[2]), b[0] - a[0]) } })
        const p = person(who, seed, { points: flat, leaps: [], loop: !!way.loop }, busy)
        let [since, was] = [0, 0]
        for (let i = 0; i < 3600; i++) {
          step(w, s, p(s))
          for (let k = s.moments.length - 1; k >= 0 && s.moments[k]!.tick === s.tick; k--) if (s.moments[k]!.kind === 'fall') {
            falls++
            kinds[s.moments[k]!.what!] = (kinds[s.moments[k]!.what!] ?? 0) + 1
          }
          if (p.at !== was) [since, was] = [i, p.at]
          if (!way.loop && p.at === flat.length - 1) p.at = 0, Object.assign(s, { held: null }, create(w, { seed: seed + i, ride: 'wheel', at: { at: [a[0], a[1] + 1, a[2]], yaw: Math.atan2(-(b[2] - a[2]), b[0] - a[0]) } }))
          if (i - since > 900) { lost++; since = i }
        }
      }
      cells.push(`${who}${busy ? ` ${busy}` : ''} ${f2(falls / Number(count))}${lost ? ` (lost ${lost})` : ''} ${Object.entries(kinds).map(([k, n]) => `${k} ${n}`).join(' ')}`.padEnd(48))
    }
    row(way.id, cells.join(''))
  }
}

if (wants('wires')) {
  console.log('\n-- a wire of 24 m: how many get across, of sixty')
  for (const keen of [0.35, 0.5, 0.75, 1]) {
    const w: World = { ...flat, rails: [{ id: 'wire', kind: 'wire', keen, reach: 2, points: [[2, 9, 0], [26, 9, 0]] }] }
    const cells: string[] = []
    for (const [who, delay, at] of [['W alone', 0, 9], ['beginner', 27, 0.2], ['average', 14, 0.13]] as const) {
      let [over, wobbles] = [0, 0]
      for (let seed = 1; seed <= 60; seed++) {
        const s = create(w, { seed, ride: 'wheel', at: { at: [0, 0, 0], yaw: 0 } })
        s.ride.at = [2, 9, 0]
        s.ride.v = 3
        const seen: number[] = []
        let steer = 0
        for (let i = 0; i < 1200 && !s.fall; i++) {
          const r = s.ride as Wheel
          seen.push(r.lean)
          const lean = seen[Math.max(0, seen.length - 1 - delay)]!
          steer = Math.abs(lean) > at ? -Math.sign(lean) : Math.abs(lean) < at * 0.4 ? 0 : steer
          step(w, s, { drive: 1, lean: steer })
          if (s.moments.at(-1)?.kind === 'off') { over++; break }
        }
        wobbles += s.moments.filter((m) => m.kind === 'wobble').length
      }
      cells.push(`${who} ${over} (${f1(wobbles / 60)} wobbles)`.padEnd(30))
    }
    row(`keen ${keen}`, cells.join(''))
  }
}

if (what === 'eye') {
  // The camera behind the same somebody: is it in the ground, does it see him, does it jump?
  const w = buildNow(MAPS[map]!)
  const spots = Object.entries(w.spots).flatMap(([name, at]) => (name.endsWith('machine') ? [] : [at]))
  const found: Record<string, { n: number; where: string }> = {}
  const note = (what: string, s: State, more: string): void => {
    const e = (found[what] ??= { n: 0, where: '' })
    if (e.n++ % 150 === 0 && e.n < 900) e.where += `\n      [${s.ride.at.map(f1)} seed ${s.seed} tick ${s.tick} ${more}]`
  }
  let [looks, ms] = [0, 0]
  for (let seed = 1; seed <= Number(count); seed++) {
    let n = seed * 7919
    const dice = (): number => (n = (Math.imul(n, 1103515245) + 12345) >>> 0) / 4294967296
    const s = create(w, { seed, ride: 'wheel', at: spots[seed % spots.length]! })
    let key: Input = {}
    let until = 0
    let last: { at: V3; aim: V3 } | null = null
    for (let i = 0; i < 60 * 60; i++) {
      if (i >= until) {
        key = { drive: dice() < 0.85 ? 1 : dice() < 0.5 ? -1 : 0, lean: dice() < 0.55 ? 0 : dice() < 0.5 ? 1 : -1, jump: dice() < 0.12 }
        until = i + 8 + dice() * 50
      }
      step(w, s, key)
      const t = performance.now()
      const eye = eyeOf(w, s)
      ms += performance.now() - t
      looks++
      const g = w.solid.under(eye.at[0], eye.at[1] + 1.5, eye.at[2])
      if (g && eye.at[1] < g.y + 0.35) note('it is in the ground', s, f2(eye.at[1] - g.y))
      const him: V3 = s.fall ? s.fall.him.at : [s.ride.at[0], s.ride.at[1] + 2.6, s.ride.at[2]]
      const hit = w.solid.ray(eye.at, him)
      if (hit && Math.hypot(hit.at[0] - him[0], hit.at[1] - him[1], hit.at[2] - him[2]) > 0.8) note('it does not see him', s, '')
      const to = (e: { at: V3; aim: V3 }): V3 => {
        const [x, y, z] = [e.aim[0] - e.at[0], e.aim[1] - e.at[1], e.aim[2] - e.at[2]]
        const l = Math.hypot(x, y, z)
        return [x / l, y / l, z / l]
      }
      if (last && !s.held) {
        const [a, b] = [to(last), to(eye)]
        const turn = Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])) * 60
        if (turn > 4) note('it whips round', s, `${f1(turn)} radians a second`)
        const far = Math.hypot(eye.at[0] - last.at[0], eye.at[1] - last.at[1], eye.at[2] - last.at[2]) * 60
        if (far > 60) note('it leaps', s, `${f1(far)} m/s`)
      }
      last = eye
    }
  }
  console.log(`\n-- the eye, ${count} minutes on ${map}; a look costs ${(ms / looks).toFixed(3)} ms`)
  for (const [k, e] of Object.entries(found)) row(k, `${f2((e.n / looks) * 100)}% of the time`, e.where)
}
