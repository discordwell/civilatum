// tsx src/streamer/world/isle/lift.check.ts [minutes] [seeds] [hand] [seed]: strangers ride about on the page of its own: somebody who only holds W, a beginner, somebody average. They go from
// place to place along the roads (the mountain is one of them), turn off for whoever thinks something in a bubble in their sight, and with somebody on top mostly go where he points.
// The flamingos nobody sees get on do not count. How many wanted to come along, how many got on, how many arrived; how long he aimed at each; and for how long somebody he had lost was not to be seen again. In as many processes as there
// are processors. With a hand and a seed: that one ride, line by line. (Whether each of them by himself gets where he points: lift.each.check.ts.)
import { spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'
import { fileURLToPath } from 'node:url'
import { begun, tick } from '../../cheese/run'
import { bigCheese } from '../games/bigCheese'
import { buildNow } from '../land/build'
import { diceOf } from '../ride/dice'
import { person, type Route } from '../ride/people'
import { wrap } from '../ride/tuning'
import type { Input, State, V3, World } from '../types'
import { liftsOf, type LiftActor, type LiftMe } from './lift'
import { farTo, onTheWay } from './route'

type Hand = 'W' | 'beginner' | 'average'
const HANDS: readonly Hand[] = ['W', 'beginner', 'average']
/** From so far one sees somebody's bubble and wants to go there, so wide is what he looks at; and so near he has been asked. */
const LOOKS = 45, WIDE = 1.15, ASKED = 30
/** How often he goes where he is pointed to, and does not look elsewhere for a while. */
const FOLLOWS = { W: 0, beginner: 0.75, average: 0.88 } as const
/** So long he tries to get to somebody, and then he has had enough of him. */
const TRIES = 26, ENOUGH = 40

const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])
const meOf = (s: State, id: string): LiftMe | undefined => s.cast[id] as LiftMe | undefined
const goalOf = (w: World, a: LiftActor): V3 | null => (typeof a.lift.to === 'string' ? w.spots[a.lift.to]?.at ?? null : a.lift.to)
const RIDES = ['hops', 'rides', 'flies', 'sits', 'runs']

/** Does he see him from where he is, and that he wants something? */
function sees(w: World, s: State, a: LiftActor, reach: number, wide = Math.PI): boolean {
  const me = meOf(s, a.id), { at, yaw } = s.ride
  if (!a.lift.want || me?.does !== 'waits' || me.at[1] < -50 || flat(at, me.at) > Math.min(reach, a.lift.thinks ?? 75)) return false
  if (Math.abs(wrap(Math.atan2(at[2] - me.at[2], me.at[0] - at[0]) - yaw)) > wide) return false
  return !w.solid.ray([at[0], at[1] + 3.4, at[2]], [me.at[0], me.at[1] + a.lift.tall + 1, me.at[2]])
}

const [minutes, seeds, one, seed] = [Number(process.argv[2] ?? 10), Number(process.argv[3] ?? 10), process.argv[4] as Hand | undefined, Number(process.argv[5] ?? 0)]

interface Ride { hand: Hand; seed: number; asked: string[]; on: string[]; there: string[]; most: number; falls: number; aims: number[]; first: [string, number, number] | null; lost: number[]; still: string[]; log: string[] }

function ride(w: World, hand: Hand, seed: number, minutes: number): Ride {
  const s = begun(w, 0), dice = diceOf(seed, `guests ${hand}`), all = liftsOf(w).filter((a) => !a.id.startsWith('stowaway'))
  const out: Ride = { hand, seed, asked: [], on: [], there: [], most: 0, falls: 0, aims: [], first: null, lost: [], still: [], log: [] }
  const say = (text: string): void => void out.log.push(`${(s.tick / 60).toFixed(0).padStart(4)} s  ${s.ride.at.map(Math.round).join(',').padEnd(14)} ${text}`)
  const route: Route = { points: [[0, 0]], leaps: [], loop: false }
  // Where people want to: the places one sees from afar, and now and then the mountain.
  const places = w.map.places.map((p) => w.spots[`${p.id}.gate`] ?? w.spots[`${p.id}.view`]).filter((p) => p && p.at[1] > 0)
  let place = places[Math.floor(dice() * places.length)]!.at, till = 0, mood = 0, follows = true, aim: V3 = s.ride.at
  let wants = null as { id: string; since: number } | null
  const tired = new Map<string, number>()
  const goes = person(hand === 'W' ? 'beginner' : hand, seed + 1, route, false, () => -wrap(Math.atan2(s.ride.at[2] - aim[2], aim[0] - s.ride.at[0]) - s.ride.yaw))
  const thinks = (): void => {
    const { at } = s.ride
    if (s.tick > till || flat(at, place) < 22) [place, till] = [places[Math.floor(dice() * places.length)]!.at, s.tick + 60 * (70 + dice() * 60)]
    if (s.tick > mood) [follows, mood] = [dice() < FOLLOWS[hand], s.tick + 60 * (9 + dice() * 9)]
    if (wants && (s.tick - wants.since > TRIES * 60 || meOf(s, wants.id)?.does !== 'waits')) {
      if (meOf(s, wants.id)?.does === 'waits') tired.set(wants.id, s.tick + ENOUGH * 60), say(`gives up on ${wants.id} at ${flat(at, meOf(s, wants.id)!.at).toFixed(1)} m`)
      wants = null
    }
    if (!wants) {
      const next = all.filter((a) => (tired.get(a.id) ?? 0) < s.tick && sees(w, s, a, LOOKS, WIDE)).sort((a, b) => flat(at, meOf(s, a.id)!.at) - flat(at, meOf(s, b.id)!.at))[0]
      if (next) wants = { id: next.id, since: s.tick }
    }
    const top = all.filter((a) => meOf(s, a.id)?.does === 'rides' && goalOf(w, a)).sort((a, b) => farTo(w, at, goalOf(w, a)!) - farTo(w, at, goalOf(w, b)!))[0]
    aim = wants ? meOf(s, wants.id)!.at : onTheWay(w, at, top && follows ? goalOf(w, top)! : place)
    ;(route.points as [number, number][])[0] = [aim[0], aim[2]]
  }
  let [until, keys]: [number, Input] = [0, {}]
  const hands = (): Input => {
    const r = s.ride
    if (r.kind !== 'wheel') return { drive: 1 }
    // Whoever pushes in vain backs off in the end.
    if (r.stuck > 150 && s.tick > until) [until, keys] = [s.tick + 70, { drive: -1, lean: dice() < 0.5 ? -1 : 1 }]
    if (s.tick < until) return keys
    if (hand === 'W') return { drive: 1 }
    const key = goes(s)
    // After a while he sees that he only gets round to him slowly.
    const off = Math.abs(wrap(Math.atan2(r.at[2] - aim[2], aim[0] - r.at[0]) - r.yaw))
    return wants && s.tick - wants.since > (hand === 'beginner' ? 9 : 5) * 60 && off > 0.6 && r.v > 3.5 ? { ...key, drive: 0 } : key
  }
  const gone = new Map<string, number>(), was = new Map<string, string>(), aimed = new Map<string, number>()
  const comes = (id: string): void => {
    if (!gone.has(id)) return
    const t = (s.tick - gone.get(id)!) / 60
    gone.delete(id)
    out.lost.push(t)
    if (t > 5) say(`${id} stands there again after ${t.toFixed(0)} s`)
  }
  for (let i = 0; i < minutes * 3600; i++) {
    if (i % 6 === 0) thinks()
    // Where he is, for whoever reads one ride line by line.
    if (one && i % 1200 === 0) say(`${s.place ?? 'the ring'}, ${s.ride.v.toFixed(1)} m/s${s.fall ? `, a ${s.fall.kind}` : ''}${s.held ? `, ${s.held} has him` : ''}${s.hang ? ', hangs' : ''}, wants ${wants?.id ?? aim.map(Math.round).join(',')}`)
    if (wants) aimed.set(wants.id, (aimed.get(wants.id) ?? 0) + 1)
    tick(w, s, i < 60 + seed * 13 ? {} : hands())
    if (s.moments.some((m) => m.tick === s.tick && m.kind === 'fall')) out.falls++
    let top = 0
    for (const a of all) {
      const me = meOf(s, a.id), does = me?.does ?? 'waits', before = was.get(a.id) ?? 'waits'
      if (does === 'rides') top++
      if (does !== before) {
        was.set(a.id, does)
        if (does === 'rides') {
          comes(a.id)
          if (!out.on.includes(a.id)) {
            out.on.push(a.id)
            out.aims.push((aimed.get(a.id) ?? 0) / 60)
            say(`${a.id} gets on (${((aimed.get(a.id) ?? 0) / 60).toFixed(0)} s of steering), ${all.filter((b) => meOf(s, b.id)?.does === 'rides').length} on top`)
          }
        } else if (does === 'there' && !out.there.includes(a.id)) {
          out.there.push(a.id)
          gone.delete(a.id)
          say(`${a.id} IS THERE`)
        } else if (out.on.includes(a.id) && !out.there.includes(a.id) && !gone.has(a.id) && does !== 'leaves') gone.set(a.id, s.tick)
        if (does === 'cross') say(`${a.id} has had enough`)
      }
      if (i % 10 || does === 'there' || !a.lift.want) continue
      if (does === 'waits' && !out.asked.includes(a.id) && sees(w, s, a, ASKED, 1.3)) {
        out.asked.push(a.id)
        out.first ??= [a.id, s.tick, -1]
        say(`${a.id} asks`)
      }
      // He stands at his road again, whether one has got there yet or not.
      if (gone.has(a.id) && does === 'waits' && ((me?.stop?.tick ?? -1) > gone.get(a.id)! || sees(w, s, a, 60, 1.4))) comes(a.id)
    }
    if (out.first && out.first[2] < 0 && was.get(out.first[0]) === 'rides') out.first[2] = (s.tick - out.first[1]) / 60
    out.most = Math.max(out.most, top)
  }
  for (const [id, since] of gone) out.lost.push((s.tick - since) / 60), out.still.push(`${id} ${((s.tick - since) / 60).toFixed(0)} s (${meOf(s, id)!.does})`)
  for (const id of out.on) if (!out.asked.includes(id)) out.asked.push(id)
  return out
}

if (process.argv[2] === 'worker') {
  const w = buildNow(bigCheese.map)
  process.stdout.write(JSON.stringify((JSON.parse(process.argv[3]!) as { hand: Hand; seed: number; minutes: number }[]).map((j) => ride(w, j.hand, j.seed, j.minutes))))
} else if (one) {
  const r = ride(buildNow(bigCheese.map), one, seed, minutes)
  console.log(r.log.join('\n'))
  console.log(JSON.stringify({ ...r, log: undefined }))
} else {
  const jobs = Array.from({ length: seeds }, (_, i) => HANDS.map((hand) => ({ hand, seed: i, minutes }))).flat(), many = Math.min(jobs.length, availableParallelism())
  const all = (await Promise.all(Array.from({ length: many }, (_, k) => new Promise<Ride[]>((done, fail) => {
    const p = spawn(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), 'worker', JSON.stringify(jobs.filter((_, i) => i % many === k))], { stdio: ['ignore', 'pipe', 'inherit'] })
    let text = ''
    p.stdout.on('data', (d) => { text += d })
    p.on('exit', (code) => (code ? fail(new Error(`it stopped with ${code}`)) : done(JSON.parse(text) as Ride[])))
  })))).flat()
  const mean = (v: number[]): string => (v.reduce((a, b) => a + b, 0) / Math.max(1, v.length)).toFixed(1)
  console.log(`${seeds} rides a hand, ${minutes} minutes each\n${'hand'.padEnd(10)}${['asked', 'got on', 'there', 'at once', 'falls'].map((k) => k.padStart(9)).join('')}`)
  for (const hand of HANDS) {
    const those = all.filter((r) => r.hand === hand).sort((a, b) => a.seed - b.seed)
    const least = (of: (r: Ride) => number): string => Math.min(...those.map(of)).toString()
    console.log(`${hand.padEnd(10)}${[mean(those.map((r) => r.asked.length)), mean(those.map((r) => r.on.length)), mean(those.map((r) => r.there.length)), Math.max(...those.map((r) => r.most)).toString(), mean(those.map((r) => r.falls))].map((k) => k.padStart(9)).join('')}` +
      `   the worst ride: ${least((r) => r.on.length)} on, ${least((r) => r.there.length)} there; the first who asked was on top in ${those.filter((r) => r.first && r.first[2] >= 0).length} of ${those.length}, after ${mean(those.flatMap((r) => (r.first && r.first[2] >= 0 ? [r.first[2]] : [])))} s; ` +
      `${mean(those.flatMap((r) => r.aims))} s of steering for each`)
    const lost = those.flatMap((r) => r.lost).filter((t) => t > 10)
    console.log(`${' '.repeat(10)}lost for over 10 s ${lost.length} times, for ${mean(lost)} s; over 4 minutes ${lost.filter((t) => t > 240).length} times, the longest ${Math.max(0, ...lost).toFixed(0)} s`)
    for (const r of those) console.log(`${' '.repeat(10)}${String(r.seed).padStart(2)}: asked ${r.asked.length}, on ${r.on.length} (${r.on.join(' ')}), there ${r.there.length} (${r.there.join(' ')}), ${r.falls} falls${r.still.length ? `, lost at the end: ${r.still.join(', ')}` : ''}`)
  }
}
