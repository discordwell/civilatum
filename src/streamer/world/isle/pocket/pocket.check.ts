// node node_modules/tsx/dist/cli.mjs src/streamer/world/isle/pocket/pocket.check.ts ride|pairs|up|cost [MINUTES] [bare]
//   ride   three hands along the ring and through every place, each so many minutes; every half a minute something else in the gap and another hat on top.
//          Does anybody hang about, fall for ever, get lost? `bare`: the same without gifts and hats, to compare.
//   pairs  each gift with each hat that works, half a minute of an average rider: what is not a number, who sinks in, who gets nowhere.
//          ONLY=balloon,anvil before it: these alone, for `up`.
//   up     the road up the Heap (places/heap/way) with each gift and each hat: how long, how often thrown off. `bare` stands in its first row.
//   cost   milliseconds of our own for a tick and for a picture of each, the best of many, and its triangles.
import { FLOATS, Sink } from '../../../deadwatch/ending/mesh'
import { shotOf, viewOf } from '../../draw/eye'
import { works } from '../../hats/works'
import { buildNow } from '../../land/build'
import { MAPS } from '../../maps'
import { ACTS, actAt, refereeOf } from '../../places/heap/way/acts'
import { onTrack } from '../../places/heap/ball'
import { shut } from '../../places/heap/gate'
import { sees } from '../../places/heap/way/hands'
import { beside, locate, ROUTE, yawOf } from '../../places/heap/way/route'
import { create, eyeOf, step } from '../../ride'
import { person, PEOPLE, type Who } from '../../ride/people'
import type { GiftKind, State, V3, Wheel } from '../../types'
import { KINDS } from './all'
import { drawCarried, drawStuck, stepCarried } from './index'
import { stick } from './rules'

const [what = 'ride', many = '20', bare] = process.argv.slice(2)
/** ONLY=balloon,anvil */
const only = process.env.ONLY?.split(',')
const w = buildNow(MAPS.island!)
const GIFTS = Object.keys(KINDS) as GiftKind[]
const HATS = [...new Set(w.hats.map((h) => h.hat))].filter(works)
const f1 = (v: number): string => v.toFixed(1)
const put = (s: State, hat: string): void => {
  s.hats = s.hats.filter((h) => h !== hat)
  s.hats.push(hat)
  s.sway = s.hats.map(() => [0, 0])
  s.swayV = s.hats.map(() => [0, 0])
  if (!s.found.includes(hat)) s.found.push(hat)
}
const give = (s: State, kind: GiftKind): void => stick(s, w, s.ride as Wheel, { kind, home: 'check', n: 0, tick: s.tick })
const sane = (r: Wheel): boolean => [...r.at, r.v, r.vy, r.side, r.yaw, r.lean, r.leanV].every(Number.isFinite)

if (what === 'ride') {
  const minutes = Number(many)
  const ways = Object.values(w.ways).filter((v) => /^ring$|\.tour$/.test(v.id))
  console.log(`${minutes} minutes each${bare ? ', without anything' : ''}, over ${ways.map((v) => v.id).join(' ')}`)
  for (const [who, busy] of [['beginner', false], ['average', false], ['beginner', 'lets go']] as const) {
    let n = 7919
    const dice = (): number => (n = (Math.imul(n, 1103515245) + 12345) >>> 0) / 4294967296
    let [falls, lost, far, longest, sunk, ticks] = [0, 0, 0, 0, 0, 0]
    const rows: string[] = []
    const kinds: Record<string, number> = {}
    for (let leg = 0; ticks < minutes * 3600; leg++) {
      const way = ways[leg % ways.length]!
      const every = way.points.filter((_, i) => i % Math.max(1, Math.round(way.points.length / 60)) === 0)
      const [a, b] = [every[0]!, every[1]!]
      const s = create(w, { seed: leg + 1, ride: 'wheel', at: { at: [a[0], a[1] + 0.5, a[2]], yaw: Math.atan2(a[2] - b[2], b[0] - a[0]) } })
      const me = person(who, leg + 1, { points: every.map((p) => [p[0], p[2]] as const), leaps: [], loop: true }, busy)
      let mark: { at: V3; tick: number; said: boolean } = { at: s.ride.at, tick: 0, said: false }
      let cry = 0
      for (let i = 0; i < 90 * 60 && ticks < minutes * 3600; i++, ticks++) {
        if (!bare && i % 1500 === 200) {
          const [kind, hat] = [GIFTS[Math.floor(dice() * GIFTS.length)]!, HATS[Math.floor(dice() * HATS.length)]!]
          if (s.ride.kind === 'wheel' && !s.fall && !s.held) give(s, kind)
          put(s, hat)
        }
        if (dice() < 0.004) cry = i + 6 + dice() * 60
        const was = s.ride.at
        const key = me(s)
        step(w, s, { ...key, jump: key.jump || (i % 400 > 370 && i % 400 < 395), squeak: i < cry })
        const r = s.ride as Wheel
        if (!sane(r)) { rows.push(`no number at ${was.map(f1)}, ${s.gifts?.in?.kind} and ${s.top?.id}`); break }
        const d = Math.hypot(r.at[0] - was[0], r.at[2] - was[2])
        if (d < 2) far += d
        if (r.wet) sunk++
        for (const m of s.moments) if (m.tick === s.tick) {
          if (m.kind === 'fall') falls++, (kinds[m.what!] = (kinds[m.what!] ?? 0) + 1)
          if (m.kind === 'lost') lost++
        }
        if (Math.hypot(r.at[0] - mark.at[0], r.at[2] - mark.at[2]) > 5 || s.held || s.rail) mark = { at: r.at, tick: i, said: false }
        longest = Math.max(longest, i - mark.tick)
        if (i - mark.tick > 720 && !mark.said) {
          mark.said = true
          rows.push(`12 s on one spot: ${r.at.map(f1)} on ${way.id}, ${s.gifts?.in?.kind ?? 'nothing'} and ${s.top?.id ?? 'no hat'}${s.fall ? `, a ${s.fall.kind}` : ''}`)
        }
      }
    }
    console.log(`${`${who}${busy ? ` ${busy}` : ''}`.padEnd(18)} ${f1((falls / ticks) * 3600)} falls a minute (${Object.entries(kinds).map(([k, v]) => `${k} ${v}`).join(' ')}), ${f1((far / ticks) * 60)} m/s, put back ${lost} times, in the water ${f1(sunk / 60)} s, longest on one spot ${f1(longest / 60)} s`)
    for (const r of rows) console.log('   ', r)
  }
}

if (what === 'pairs') {
  for (const kind of GIFTS) for (const hat of HATS) {
    const s = create(w, { seed: 3, ride: 'wheel', at: { at: [-39.9, 4.5, 167], yaw: 2.98 } })
    const way = w.ways.ring!.points.filter((_, i) => i % 8 === 0)
    const me = person('average', 3, { points: way.map((p) => [p[0], p[2]] as const), leaps: [], loop: true })
    for (let k = 1; k < way.length; k++) if (Math.hypot(way[k]![0] + 39.9, way[k]![2] - 167) < 8) me.at = k + 1
    give(s, kind)
    put(s, hat)
    let [falls, far, bad, thrown] = [0, 0, '', 0]
    for (let i = 0; i < Number(many) * 60; i++) {
      const was = s.ride.at
      if (s.gifts && !s.gifts.in && i % 240 === 0 && !s.fall) give(s, kind)
      step(w, s, { ...me(s), jump: i % 200 > 150 && i % 200 < 180, squeak: i % 300 === 100 })
      const r = s.ride as Wheel
      if (!sane(r)) bad = 'NO NUMBER'
      far += Math.min(2, Math.hypot(r.at[0] - was[0], r.at[2] - was[2]))
      falls += Number(s.fall?.tick === s.tick)
      thrown = Math.max(thrown, r.at[1] - (w.solid.under(r.at[0], r.at[1] + 1, r.at[2])?.y ?? 0))
    }
    console.log(`${kind.padEnd(9)} ${hat.padEnd(10)} ${f1(far / Number(many))} m/s, ${falls} falls, ${f1(thrown)} m high ${bad}`)
  }
}

if (what === 'cost') {
  const sink = new Sink()
  const best = (f: () => void): number => {
    let ms = Infinity
    for (let i = 0; i < 60; i++) { const t = performance.now(); f(); ms = Math.min(ms, performance.now() - t) }
    return ms
  }
  for (const [kind, hat] of [...GIFTS.map((k) => [k, undefined] as const), ...HATS.map((h) => [undefined, h] as const)]) {
    const s = create(w, { seed: 3, ride: 'wheel', at: { at: [-39.9, 4.5, 167], yaw: 2.98 } })
    if (hat) put(s, hat)
    if (kind) give(s, kind)
    let most = 0, tris = 0, tick = 0
    for (let i = 0; i < 900; i++) {
      step(w, s, { drive: 1, squeak: i % 40 < 20, jump: i % 200 > 170 })
      if (i % 30) continue
      const eye = eyeOf(w, s), shot = shotOf(eye, viewOf(eye, 16 / 9), 1920, 1080)
      most = Math.max(most, best(() => { sink.clear(); drawCarried(sink, s, shot); drawStuck(sink, s, { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, 1) }))
      tris = Math.max(tris, sink.n / FLOATS / 3)
      const copy = JSON.parse(JSON.stringify(s)) as State
      tick = Math.max(tick, best(() => stepCarried(w, copy, false)))
    }
    console.log(`${(kind ?? hat)!.padEnd(10)} a picture ${most.toFixed(2)} ms, ${Math.round(tris)} triangles; a tick ${tick.toFixed(3)} ms`)
  }
}

if (what === 'up') {
  const [from, to] = [32, 291]
  const route = { points: ROUTE.at.map((p): [number, number] => [p[0], p[2]]), leaps: [], loop: false }
  const go = (who: Who, seed: number, kind?: GiftKind, hat?: string): { sec: number; falls: number; up: boolean } => {
    const s = create(w, { seed, ride: 'wheel', at: { at: beside(from, 0, 0.3), yaw: yawOf(onTrack(ROUTE, from).go) } })
    shut(s)
    if (hat) put(s, hat)
    const me = person(who, seed, route, false, (q) => sees(q, (refereeOf(q)?.falls[actAt(locate(q.ride.at)?.d ?? 0)] ?? 0) > 0))
    let [fell, falls] = [true, 0]
    for (let i = 0; i < 240 * 60; i++) {
      // What comes out he gets again: the kindest case for him.
      if (kind && i % 200 === 5 && !s.gifts?.in && !s.fall && !s.held) give(s, kind)
      if (fell && !s.fall) me.at = Math.max(1, ROUTE.far.findIndex((f) => f > (locate(s.ride.at)?.d ?? 0) + 3))
      fell = !!s.fall
      const key = me(s)
      // Whoever has a propeller holds on to it wherever there is nothing under him.
      const drops = s.ride.air > 10 && (hat === 'propeller' || kind === 'spring')
      step(w, s, { ...key, jump: key.jump || drops || (kind === 'spring' && i % 90 > 55), squeak: hat === 'light' && i % 340 === 0 })
      falls += Number(s.fall?.tick === s.tick)
      if (!s.fall && (locate(s.ride.at, 5)?.d ?? 0) >= to) return { sec: i / 60, falls, up: true }
    }
    return { sec: 240, falls, up: false }
  }
  const row = (name: string, kind?: GiftKind, hat?: string): void => {
    const cells = (Object.keys(PEOPLE) as Who[]).map((who) => {
      const all = Array.from({ length: Number(many) }, (_, i) => go(who, i + 1, kind, hat))
      const mean = (k: 'sec' | 'falls') => all.reduce((a, b) => a + b[k], 0) / all.length
      return `${who} ${mean('sec').toFixed(0).padStart(4)} s ${f1(mean('falls')).padStart(4)} falls ${all.filter((a) => a.up).length}/${all.length} up`
    })
    console.log(name.padEnd(20), cells.join('   '))
  }
  console.log(`the road up from ${from} to ${to} m, ${ACTS.length} acts`)
  row('nothing')
  if (!bare) {
    for (const kind of GIFTS) if (!only || only.includes(kind)) row(kind, kind)
    for (const hat of HATS) if (!only || only.includes(hat)) row(hat, undefined, hat)
  }
}
