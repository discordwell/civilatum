// node node_modules/tsx/dist/cli.mjs src/streamer/world/ride/feel.check.ts [hand|hands] [seeds]
// hand: what the hand feels, as numbers: after a key, in a bend, at the edge, off the ground and back on it, after a fall; what the eye makes of it.
//   Beside each what it was before 2026-12-30, and what it should be.
// hands: three people over the island's roads: how fast they are, how often they fall, how soon they are back.
import { buildNow } from '../land/build'
import { MAPS } from '../maps'
import { Shell, solidOf } from '../solid'
import { floorNo } from '../solid/floors'
import type { Eye, Floor, Input, Land, State, V3, Wheel, World } from '../types'
import { create, step } from './engine'
import { eyeOf } from './eye'
import { beginFall } from './fall'
import { PEOPLE, person, type Who } from './people'
import { wrap } from './tuning'

const [what = 'hand', count = '6'] = process.argv.slice(2)
const f = (x: number, n = 1): string => x.toFixed(n)
const row = (name: string, now: string, was = '', asked = ''): void => console.log(`${name.padEnd(50)} ${now.padEnd(44)} ${was.padEnd(34)} ${asked}`)
const head = (name: string): void => console.log(`\n-- ${name}`)

// ---- a bare field, and what one sees of it in a window of 1054 x 593

const W = 1054, H = 593
function bare(y: (x: number, z: number) => number, floor: Floor = 'plate'): World {
  const [half, cell, side] = [400, 2, 401]
  const at = (k: number): number => k * cell - half
  const land: Land = { half, side, cell, y: Float32Array.from({ length: side * side }, (_, k) => y(at(k % side), at(Math.floor(k / side)))),
    floor: new Uint8Array(side * side).fill(floorNo(floor)), tint: new Float32Array(0), place: new Uint8Array(side * side), road: new Float32Array(side * side) }
  return { map: { id: 'bare', half, sea: null, places: [], start: { at: [0, 0, 0], yaw: 0 } } as unknown as World['map'], land, solid: solidOf(land, new Shell()),
    blocks: [], copies: [], loose: [], actors: [], rails: [], airs: [], waters: [], hats: [], lenses: [], spots: {}, ways: {} }
}
const flat = bare(() => 0)
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a: V3): V3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l] }
/** Where a point is in the picture. */
function px(e: Eye, p: V3): [number, number] {
  const ahead = unit(sub(e.aim, e.at)), right = unit(cross(ahead, e.up)), up = cross(right, ahead)
  const d = sub(p, e.at), k = H / 2 / Math.tan(e.wide / 2) / dot(d, ahead)
  return [W / 2 + dot(d, right) * k, H / 2 - dot(d, up) * k]
}
/** From his soles to the top of his helmet (hero/mouse.ts). */
const HIS = 1.63
/** The top of his helmet: the cheese's lean, and what his own body adds to it. */
function topOf(r: Wheel): V3 {
  const [a, b] = [r.lean, r.lean + (r.body?.over ?? 0) * 0.62]
  const high = HIS * (1 - 0.42 * (r.body?.squash ?? 0))
  const [side, up] = [2 * Math.sin(a) + high * Math.sin(b), 2 * Math.cos(a) + high * Math.cos(b)]
  return [r.at[0] + Math.sin(r.yaw) * side, r.at[1] + up, r.at[2] + Math.cos(r.yaw) * side]
}
const farOff = (r: Wheel, yaw = 0): V3 => [r.at[0] + 5000 * Math.cos(yaw), r.at[1], r.at[2] - 5000 * Math.sin(yaw)]

interface Run { s: State; r: Wheel; go(n: number, key?: Input, v?: number): void; eye(): Eye }
function run(w: World, v = 0, seed = 1, at: V3 = [0, 0, 0]): Run {
  const s = create(w, { seed, ride: 'wheel', at: { at: [at[0], w.solid.under(at[0], 1e9, at[2])!.y, at[2]], yaw: 0 } })
  const me: Run = {
    s, r: s.ride as Wheel,
    go(n, key = {}, hold) {
      for (let i = 0; i < n; i++) {
        if (hold !== undefined) me.r.v = hold
        step(w, s, key)
        eyeOf(w, s)
      }
    },
    eye: () => eyeOf(w, s),
  }
  me.r.v = v
  me.go(200, { drive: v ? 1 : 0 }, v)
  return me
}
const thunkAt = (r: Wheel, ticks: number, v: number): void => { r.turn = 2 * Math.PI - ((ticks * v) / 60) / r.radius }

if (what === 'hand') {
  console.log(`${''.padEnd(50)} ${'now'.padEnd(44)} ${'before'.padEnd(34)} asked`)
  head('D pressed at 8 m/s: ms after it. What one sees moves so many points in a window of 1054 x 593')
  const was: Record<number, string> = { 17: '0 px, 0 px, 0.0, 0.0', 33: '0 px, 0 px, 0.1, 0.0', 50: '0 px, 1 px, 0.4, 0.0', 100: '2 px, 2 px, 2.0, 0.5', 200: '10 px, 6 px, 5.5, 2.3', 300: '31 px, , 9.5, 4.9', 1000: '350 px, , 36, 21' }
  {
    const a = run(flat, 8)
    const e0 = a.eye(), [y0, l0] = [a.r.yaw, a.r.lean], [far0, him0] = [px(e0, farOff(a.r))[0], px(e0, topOf(a.r))[0]]
    for (let i = 1; i <= 60; i++) {
      a.go(1, { drive: 1, lean: 1 }, 8)
      const ms = Math.round((i / 60) * 1000)
      if (!(ms in was)) continue
      const e = a.eye()
      row(`${ms}: his head, far things, nose and lean in degrees`, `${f(px(e, topOf(a.r))[0] - him0, 0)} px, ${f(px(e, farOff(a.r))[0] - far0, 0)} px, ${f((y0 - a.r.yaw) * 57.3)}, ${f((a.r.lean - l0) * 57.3)}`, was[ms], ms === 17 ? 'an answer in the next picture' : ms === 100 ? 'the bend has begun' : '')
    }
  }
  for (const k of [0.3, 0.6]) {
    const a = run(flat, 8)
    a.go(230, { drive: 1, lean: k }, 8)
    const y1 = a.r.yaw
    a.go(10, { drive: 1, lean: k }, 8)
    const turns = wrap(y1 - a.r.yaw) * 6
    row(`a stick at ${k}, held for 4 s`, `leans ${f(a.r.lean * 57.3)} degrees, turns ${f(turns, 2)} rad/s, ${f(8 / turns)} m; ${a.s.fall ? 'FELL' : 'holds'}`, '', 'holds, a wide bend and a middle one')
  }
  for (const k of [0.3, 0.6, 1]) {
    const a = run(flat, 0)
    a.go(420, { drive: k })
    row(`a trigger at ${k}: how fast after 7 s`, `${f(a.r.v)} m/s`, k < 1 ? '8.4 or nothing' : '8.4', k < 1 ? 'slower the less one pulls' : '')
  }
  head('a bend')
  for (const v of [8, 11, 14]) {
    const a = run(flat, v)
    let [wobbles, down, deepest, roll] = [0, 0, 0, 0]
    let steady = 0
    for (let i = 1; i < 600 && !down; i++) {
      a.go(1, { drive: 1, lean: 1 }, v)
      if (a.s.fall) down = i / 60
      else if (!wobbles && a.r.trouble) wobbles = i / 60
      const e = a.eye()
      if (!wobbles) [deepest, roll] = [Math.max(deepest, a.r.lean), Math.atan2(px(e, farOff(a.r, a.r.yaw + 0.3))[1] - px(e, farOff(a.r, a.r.yaw - 0.3))[1], px(e, farOff(a.r, a.r.yaw - 0.3))[0] - px(e, farOff(a.r, a.r.yaw + 0.3))[0])]
      if (i === 60) steady = a.r.lean
    }
    row(`D held at ${v} m/s`, `${f(steady * 57.3, 0)} degrees after 1 s, wobbles at ${f(wobbles)} s, over ${f(down - wobbles, 2)} s later`, v === 8 ? '21, 2.5 s, 1.08' : '', 'the picture leans along a few degrees')
    row('', `the picture rolls ${f(-roll * 57.3)} degrees at the edge`, 'at most 2.9')
  }
  {
    // To and fro in the rhythm that pays, straight on over the field.
    const straight = run(flat, 8), a = run(flat, 8)
    straight.go(600, { drive: 1 })
    let [side, since] = [1, 0]
    const slalom = (): Input => {
      const out = a.r.lean * side
      if (since > 14 && (out > 0.52 || since > 45)) [side, since] = [-side, 0]
      since++
      return { drive: 1, lean: side }
    }
    const x0 = a.r.at[0]
    for (let i = 0; i < 600; i++) a.go(1, slalom())
    row('10 s of a deep slalom, against 10 s of W alone', `${f((a.r.at[0] - x0) / 10, 2)} m/s made good, ${f(a.r.v)} on the clock; W ${f(straight.r.v)}${a.s.fall ? ' FELL' : ''}`, '7.6 made good, 8.4 on the clock', 'faster than straight on')
  }
  head('the edge')
  for (const v of [5, 8, 12]) {
    const lastSave = (key: Input): [number, State | null] => {
      for (let wait = 100; wait >= 0; wait--) {
        const b = run(flat, v)
        for (let i = 0; i < 900 && !b.r.trouble; i++) b.go(1, { drive: 1, lean: 1 }, v)
        b.go(wait, { drive: 1, lean: 1 }, b.s.fall ? undefined : v)
        if (b.s.fall) continue
        b.go(45, { drive: 1, ...key })
        b.go(90, { drive: 1 })
        if (!b.s.moments.some((m) => m.kind === 'fall')) return [wait / 60, b.s]
      }
      return [-1, null]
    }
    const [late, s] = lastSave({ lean: -1 })
    const gave = s ? (s.ride as Wheel).v : 0
    row(`${v} m/s: after the wobble begins the other key saves for`, `${f(late, 2)} s, letting go for ${f(lastSave({})[0], 2)} s; ${f(gave)} m/s after the last save`, v === 8 ? '0.95 s, 0.63 s; no more than before' : '', 'a kick of speed')
  }
  head('Space')
  for (const [name, hold, thunk, before] of [['a tap', 3, false, '0.68 m, 0.61 s, up 0.30 down 0.30'], ['held 0.5 s', 31, false, '1.66 m, 0.95 s, up 0.47 down 0.48'], ['held, on the thunk', 31, true, '2.77 m, 1.24 s']] as const) {
    const a = run(flat, 8)
    if (thunk) thunkAt(a.r, hold + 1, 8)
    else a.r.turn = Math.PI - (hold * 8) / 60
    a.go(hold, { drive: 1, jump: true }, 8)
    for (let i = 0; i < 30 && !a.r.air; i++) a.go(1, { drive: 1 }, 8)
    const x0 = a.r.at[0]
    let [n, top, up, high] = [0, 0, 0, 0]
    while (a.r.air && n < 200) {
      a.go(1, { drive: 1 })
      n++
      if (a.r.at[1] > high) [high, up] = [a.r.at[1], n]
      if (Math.abs(a.r.vy) < 1.2) top++
    }
    const e0 = a.eye(), h0 = px(e0, farOff(a.r))[1], x1 = a.r.at[0]
    const squash: number[] = [], fell: number[] = [], went: number[] = []
    let x = x1
    for (let i = 0; i < 20; i++) {
      squash.push(a.r.body?.squash ?? 0)
      a.go(1, { drive: 1 })
      went.push((a.r.at[0] - x) * 60)
      x = a.r.at[0]
      fell.push(px(a.eye(), farOff(a.r))[1] - h0)
    }
    const deepest = squash.indexOf(Math.max(...squash))
    const stands = went.filter((d) => d < a.r.v * 0.5).length
    row(`${name}: height, time in the air`, `${f(high, 2)} m, ${f(n / 60, 2)} s, up ${f(up / 60, 2)} down ${f((n - up) / 60, 2)}, ${f(x1 - x0)} m far`, before, 'quicker down than up, light at the top')
    row('  and down again', `deepest in picture ${deepest + 1}; ${f((stands / 60) * 1000, 0)} ms nearly still; horizon ${f(Math.max(...fell.map(Math.abs)), 0)} px`, 'deepest in picture 11; 0 ms; 2 px', thunk ? '2nd or 3rd; 40 to 70 ms; one sees it' : '')
  }
  for (const v of [8, 14]) {
    // Off a crest and down onto the slope behind it, against the same onto level ground.
    const drop = (steep: number): number => {
      const w = bare((x) => (x < 0 ? 0 : -Math.min(x * steep, 14)))
      const a = run(w, v, 1, [-((v * 200) / 60) - 16, 0, 0])
      while (a.r.at[0] < -8 && a.s.tick < 900) a.go(1, { drive: 1 }, v)
      a.r.turn = Math.PI
      a.go(Math.round((7 / v) * 60), { drive: 1, jump: true }, v)
      a.go(1, { drive: 1 }, v)
      for (let i = 0; i < 20 && !a.r.air; i++) a.go(1, { drive: 1 }, v)
      for (let i = 0; i < 200 && a.r.air; i++) a.go(1, { drive: 1 })
      a.go(4, { drive: 1 })
      return a.r.v
    }
    row(`a held jump at ${v} m/s: speed after the landing`, `level ${f(drop(0))}, on a slope down of 17 degrees ${f(drop(0.3))} m/s`, v === 8 ? 'level 8.0, slope 9.8' : '', 'level costs, a slope gives')
  }
  {
    // Space once more in the air, so many ticks after he has left the ground.
    const turned = (after: number, saves = 10, key: Input = {}): Run => {
      const a = run(flat, 8)
      a.s.saves = saves
      a.r.turn = Math.PI - (31 * 8) / 60
      a.go(31, { drive: 1, jump: true }, 8)
      for (let i = 0; i < 30 && !a.r.air; i++) a.go(1, { drive: 1 }, 8)
      a.go(after, { drive: 1 })
      a.go(3, { drive: 1, jump: true })
      for (let i = 0; i < 200 && a.r.air; i++) a.go(1, { drive: 1 })
      a.go(20, { drive: 1, ...key })
      a.go(100, { drive: 1 })
      return a
    }
    const said = ({ s }: Run): string => ['twirled', 'across', 'save', 'fall'].filter((k) => s.moments.some((m) => m.kind === k)).join(', ') || 'only a jump'
    for (const after of [2, 14, 24, 36, 48]) row(`Space tapped ${f(after / 60, 2)} s after he has left the ground`, `${said(turned(after))}; ${f(turned(after).r.v)} m/s after 2 s; somebody new: ${said(turned(after, 0))}`, 'nothing', after === 14 ? 'round it, and +2 m/s' : '')
  }
  head('one good move after another')
  for (const n of [0, 2, 4]) {
    const a = run(flat, 14)
    let t = 0
    while (a.r.v > 10 && t < 900) {
      if (n) a.r.flow = { n, tick: a.s.tick }
      a.go(1, { drive: 1 })
      t++
    }
    row(`${n} of them: from 14 m/s down to 10 on the flat`, `${f(t / 60, 1)} s`, n ? '' : '1.9 s', n ? 'longer' : '')
  }
  head('somebody new')
  for (const saves of [0, 7, 10]) {
    const a = run(flat, 8)
    a.s.saves = saves
    let [from, i] = [0, 0]
    for (; i < 900 && !a.s.fall; i++) {
      a.go(1, { drive: 1, lean: 1 }, 8)
      if (a.r.trouble && !from) from = i
    }
    row(`after ${saves} saves: from the wobble to the fall`, `${f((i - from) / 60, 2)} s`, '1.08 s', saves ? '' : 'a third longer, and he does not notice')
  }
  head('the eye: how high he is in the picture, where, and what it does')
  for (const [v, asked, before] of [[0, '45', '32'], [8, '38', '25'], [18, '30', '17']] as const) {
    const a = run(flat, v)
    a.go(200, { drive: v ? 1 : 0 }, v)
    const e = a.eye(), foot = px(e, a.r.at), top = px(e, [a.r.at[0], a.r.at[1] + 2 + HIS, a.r.at[2]])
    row(`${v} m/s`, `${f(((foot[1] - top[1]) / H) * 100, 0)}% high, foot at ${f(foot[0] / W, 2)} ${f(foot[1] / H, 2)}, horizon at ${f(px(e, farOff(a.r))[1] / H, 2)}`, `${before}%`, `${asked}%`)
    row('', `${f(Math.hypot(e.at[0] - a.r.at[0], e.at[2] - a.r.at[2]))} m behind, ${f(e.at[1] - a.r.at[1])} m up, lens ${f(e.wide * 57.3, 0)} degrees`)
  }
  head('S at 8 m/s')
  {
    const a = run(flat, 8)
    let n = 0
    while (a.r.v > 0.05 && n < 300) { a.go(1, { drive: -1 }); n++ }
    row('to a stand', `${f(n / 60, 2)} s`, '1.70 s')
  }
  head('over, and W held: seconds until he rolls, and until he is at 7 m/s')
  for (const again of [false, true]) for (const v of again ? [8] : [3, 5, 8, 12, 16]) {
    const [rolls, fast]: [number[], number[]] = [[], []]
    for (let seed = 1; seed <= 16; seed++) {
      const s = create(flat, { seed, ride: 'wheel', at: { at: [0, 0, 0], yaw: 0 } })
      const r = s.ride as Wheel
      step(flat, s, { drive: 1 })
      Object.assign(r, { v, lean: 1.2 * (seed % 2 ? 1 : -1), leanV: 2 * (seed % 2 ? 1 : -1) })
      if (again) r.fell = s.tick
      beginFall(flat, s, 'tip')
      let i = 0
      for (; i < 900 && s.fall; i++) step(flat, s, { drive: 1 })
      rolls.push(i / 60)
      for (; i < 1200 && (s.ride as Wheel).v < 7; i++) step(flat, s, { drive: 1 })
      fast.push(i / 60)
    }
    const mid = (l: number[]): string => `${f(l.reduce((a, b) => a + b) / l.length, 2)} (at most ${f(Math.max(...l), 2)})`
    row(`at ${v} m/s${again ? ', the second time within 20 s' : ''}`, `rolls ${mid(rolls)}, fast ${mid(fast)}`, { 3: '2.2, 4.3', 5: '2.2, 4.3', 8: '2.4, 4.5', 12: '2.6, 4.7', 16: '2.9, 5.0' }[v], again ? '1.2' : '1.8, 3')
  }
}

if (what === 'hands') {
  const w = buildNow(MAPS.island!)
  const lines: [string, string, number][] = [['the ring road', 'ring', 150], ['the river', 'gully', 60], ['the lot', 'flips.tour', 70], ['the road up', 'heap.wide', 90]]
  for (const [name, id, most] of lines) {
    head(`${name}, ${count} times each`)
    const way = w.ways[id]!
    const every = way.points.filter((_, i) => i % Math.max(1, Math.round(way.points.length / (way.loop ? 110 : 50))) === 0 || i === way.points.length - 1)
    const route = { points: every.map((p): readonly [number, number] => [p[0], p[2]]), leaps: [], loop: false }
    const times: Record<string, number> = {}
    for (const who of Object.keys(PEOPLE) as Who[]) {
      let [ticks, falls, down, there, saves, tops] = [0, 0, 0, 0, 0, 0]
      const kinds: Record<string, number> = {}
      for (let seed = 1; seed <= Number(count); seed++) {
        const [a, b] = [every[0]!, every[1]!]
        const s = create(w, { seed, ride: 'wheel', at: { at: [a[0], a[1] + 0.5, a[2]], yaw: Math.atan2(-(b[2] - a[2]), b[0] - a[0]) } })
        const p = person(who, seed, route)
        for (let i = 0; i < most * 60; i++) {
          const fell = !!s.fall
          step(w, s, p(s))
          ticks++
          if (s.fall) down++
          if (s.fall && !fell) {
            falls++
            kinds[s.fall.kind] = (kinds[s.fall.kind] ?? 0) + 1
          }
          if (s.moments.at(-1)?.tick === s.tick && s.moments.at(-1)!.kind === 'save') saves++
          tops = Math.max(tops, s.ride.v)
          const end = every.at(-1)!
          if (p.at >= every.length - 1 && Math.hypot(s.ride.at[0] - end[0], s.ride.at[2] - end[2]) < 8) { there++; break }
        }
      }
      const n = Number(count)
      times[who] = ticks / 60 / n
      row(who, `${f(ticks / 60 / n)} s, ${there} of ${n} there, ${f(falls / (ticks / 3600), 2)} falls a minute`, `down ${f(falls ? down / 60 / falls : 0, 2)} s each, ${f(saves / n)} saves`, `top ${f(tops)} m/s${times.average && who !== 'average' ? `; ${f((1 - times[who]! / times.average) * 100, 0)}% faster than the average one` : ''} ${Object.entries(kinds).map(([k, n]) => `${k} ${n}`).join(' ')}`)
    }
  }
}
