// node node_modules/tsx/dist/cli.mjs src/streamer/world/ride/between.check.ts [ride ...]: nothing stands between him and me. Two rounds of the ring, one through each place and four who go where they like,
// in a wide window and in an upright one; every tenth of a second: how much of him is covered, and how much of the picture one thing takes that is right before the lens, as the painter draws it (film/covers.ts).
// It tells each time that lasts longer than a third of a second. As many programs share the rides as there are processors.
//   WORKERS=4 so many programs   LIST=1 all of them, and not the longest of each ride   SHAPE=wide|upright only that window   ONE=<ride> TRACE=<tick> that ride in this program, and the second before and after that tick   SAVE=<folder> the state and the eye in the middle of each, for a picture (see README, "Nothing between him and me")
import { fork } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { fileURLToPath } from 'node:url'
import { covers } from '../film/covers'
import { bigCheese } from '../games/bigCheese'
import type { Rules } from '../games/bigCheese/rules'
import { call } from '../isle/pocket/flock'
import { giftsOf } from '../isle/pocket/rules'
import { buildNow } from '../land/build'
import { along, LONG } from '../places/ring/road'
import type { Eye, Input, Spot, State, Wheel, World } from '../types'
import { diceOf } from './dice'
import { create, eyeOf, step } from './index'
import { lentOf } from './lent'
import { person } from './people'

const SHAPES = { wide: 16 / 9, upright: 390 / 844 } as const
type Shape = keyof typeof SHAPES
/** Hidden he is when so much of him is, and before the lens is what takes so much of the picture; and so many ticks it may last. */
const HID = 0.5, NEAR = 1 / 3, EVERY = 6, MAY = 20
const PLACES = ['plate', 'trail', 'exit', 'coast', 'flips', 'rally', 'heap', 'runner']
/** The ring both ways, the second time with ducks, oxen and a tower on his head; a place by its tour; past whatever stands in a place, eleven times from anywhere in it, straight on; and somebody who goes where
 * he likes from there, for three quarters of a minute. */
const QUARTERS = 4
const RIDES = [...['on', 'back'].flatMap((how) => Array.from({ length: QUARTERS }, (_, i) => `ring:${how}.${i}`)), ...PLACES.map((p) => `tour:${p}`), ...PLACES.slice(0, 7).concat('ring').flatMap((p) => [0, 1].map((i) => `past:${p}.${i}`)), 'from:ring.bell', 'from:trail.gate', 'from:coast.gate', 'from:rally.gate', 'from:heap.foot', 'from:exit.gate']

interface Spell { ride: string; shape: Shape; from: number; ticks: number; what: string; most: number; at: string; whose: string }
interface Run { s: State; keys(): Input; done(): boolean; most: number }

function begins(w: World, ride: string): Run {
  const [how, id] = ride.split(':') as [string, string]
  const start = (at: Spot, found: string[] = []): State => {
    const s = create(w, { seed: 1, ride: 'wheel', at, found })
    s.game = bigCheese.begin(s, w, 0)
    // He knows it all by now: no window, no arrow for the first time.
    Object.assign(s, { saves: 99, tick: 60 * 60 * 2 })
    return s
  }
  if (how === 'from') {
    const s = start(w.spots[id]!), dice = diceOf(3, ride), end = s.tick + 60 * 45
    let [key, until]: [Input, number] = [{ drive: 1 }, 0]
    return { s, most: 60 * 45, done: () => s.tick >= end, keys() {
      if (s.tick >= until) [key, until] = [{ drive: dice() < 0.92 ? 1 : -1, lean: dice() < 0.55 ? 0 : dice() < 0.5 ? 1 : -1, jump: dice() < 0.08 }, s.tick + 15 + dice() * 60]
      return key
    } }
  }
  if (how === 'past') {
    const [place, nth] = id.split('.') as [string, string], at = w.map.places.find((p) => p.id === place)!, dice = diceOf(7 + Number(nth), ride)
    /** Somewhere in it, on whatever lies there on top, and with a thing within ten metres before him. */
    const anywhere = (): Spot => {
      for (;;) {
        const u = dice(), side = (dice() - 0.5) * 50, on = along(u * LONG, side)
        const [x, z] = place === 'ring' ? [on.x, on.z] : [at.x + (dice() - 0.5) * 1.7 * at.rx, at.z + (dice() - 0.5) * 1.7 * at.rz], y = w.solid.under(x, 60, z)?.y, yaw = dice() * 2 * Math.PI
        if (y === undefined || y < 1 || y > 32 || w.solid.touch([x, y + 2, z], 1.4).length) continue
        if (w.solid.ray([x, y + 1.6, z], [x + Math.cos(yaw + 0.12) * 14, y + 2.2, z - Math.sin(yaw + 0.12) * 14])) return { at: [x, y, z], yaw }
      }
    }
    const s = start(anywhere()), end = s.tick + 60 * 48
    let until = s.tick + 270
    return { s, most: 60 * 48, done: () => s.tick >= end, keys() {
      if (s.tick >= until && !s.held && !s.rail && !s.fall) {
        const to = anywhere()
        Object.assign(s.ride, { at: to.at, yaw: to.yaw, v: 5, lean: 0, leanV: 0, air: 0 })
        until = s.tick + 270
      }
      return { drive: 1, lean: until - s.tick < 170 && until - s.tick > 140 ? (until % 2 ? 1 : -1) : 0 }
    } }
  }
  const [side, part] = id.split('.') as [string, string], back = side === 'back', from = (Number(part) * LONG) / QUARTERS
  const way = how === 'tour' ? w.ways[`${id}.tour`]!.points.map((p): readonly [number, number] => [p[0], p[2]]) : Array.from({ length: Math.ceil(LONG / QUARTERS / 8) + 3 }, (_, i): readonly [number, number] => { const p = along((back ? LONG - from - i * 8 : from + i * 8) + LONG); return [p.x, p.z] })
  const points = way.filter((p, i) => !i || Math.hypot(p[0] - way[i - 1]![0], p[1] - way[i - 1]![1]) > 0.5), [a, b] = [points[0]!, points[1]!], high = how === 'tour' ? w.ways[`${id}.tour`]!.points[0]![1] : 60
  const s = start({ at: [a[0], (w.solid.under(a[0], high + 2, a[1])?.y ?? high), a[1]], yaw: Math.atan2(-(b[1] - a[1]), b[0] - a[0]) }, how === 'ring' && back ? ['cowboy', 'box', 'party', 'chef'] : [])
  const me = person('average', 1, { points, leaps: [], loop: false }), all = points.length - 1
  if (how === 'ring' && back) { giftsOf(s).lone = 1e9; for (let i = 0; i < 9; i++) { call(s, s.ride as Wheel); if (i < 3) call(s, s.ride as Wheel, 'herd') } }
  // Where he is stuck he goes on from the next point: this asks what one sees, and not whether he gets there.
  let [was, since] = [0, s.tick]
  return { s, most: 60 * 90, done: () => me.at >= all, keys() {
    if (me.at !== was) [was, since] = [me.at, s.tick]
    if (s.tick - since > 60 * 7 && !s.fall && !s.held && !s.rail) {
      const n = Math.min(all, me.at + 1), p = points[n]!, q = points[Math.min(all, n + 1)]!
      Object.assign(s.ride, { at: [p[0], w.solid.under(p[0], s.ride.at[1] + 6, p[1])?.y ?? s.ride.at[1], p[1]], yaw: Math.atan2(p[1] - q[1], q[0] - p[0]), v: 3 })
      me.at = n
      since = s.tick
    }
    return me(s)
  } }
}

function ridden(w: World, ride: string): { spells: Spell[]; looks: Record<Shape, { n: number; hid: number; near: number }> } {
  const run = begins(w, ride), { s } = run, g = s.game as Rules, first = s.tick, only = process.env.SHAPE as Shape | undefined, shapes = (Object.keys(SHAPES) as Shape[]).filter((k) => !only || k === only)
  const looks = { wide: { n: 0, hid: 0, near: 0 }, upright: { n: 0, hid: 0, near: 0 } }, spells: Spell[] = []
  // The two windows are two people who see the same ride: each has a state of his own to look at it with, for the eye lives beside it.
  const eyes = shapes.map((shape) => ({ shape, ask: covers(w, bigCheese), s: shape === shapes[0] ? s : ({} as State), open: null as Spell | null, saved: null as { s: string; e: Eye } | null }))
  while (!run.done() && s.tick - first < run.most) {
    const keys = bigCheese.input!(g, s, w, run.keys())
    if (!bigCheese.holds?.(g, s)) step(w, s, keys)
    bigCheese.step(g, s, w, keys)
    if (s.tick % 3) continue
    for (const it of eyes) {
      if (it.s !== s) Object.assign(it.s, s)
      const e = eyeOf(w, it.s, SHAPES[it.shape], false, (own) => bigCheese.eye!(g, it.s, w, own, SHAPES[it.shape]))
      if (s.tick % EVERY || s.tick - first < 30) continue
      const l = looks[it.shape], c = s.held ? null : it.ask(it.s, e, SHAPES[it.shape])
      l.n++
      if (process.env.TRACE && c && Math.abs(s.tick - Number(process.env.TRACE)) < 50) console.log(s.tick, it.shape, `hid ${c.hid.toFixed(2)} ${c.by} | near ${c.near.toFixed(2)} ${c.what} | v ${s.ride.v.toFixed(1)}${s.fall ? ' fall' : ''} ${lentOf(it.s)} | eye ${e.at.map((v) => v.toFixed(1)).join(' ')} him ${s.ride.at.map((v) => v.toFixed(1)).join(' ')}`)
      const what = !c ? '' : c.hid > HID ? `hidden by ${c.by}` : c.near > NEAR ? `before the lens: ${c.what}` : ''
      if (c && c.hid > HID) l.hid++
      else if (what) l.near++
      if (!what) { if (it.open) ends(it); continue }
      const most = Math.max(c!.hid > HID ? c!.hid : 0, c!.near)
      if (!it.open) it.open = { ride, shape: it.shape, from: s.tick, ticks: 0, what, most, at: s.ride.at.map((v) => v.toFixed(0)).join(' '), whose: `${lentOf(it.s) || 'his own'}${s.fall ? ', in a fall' : s.rail ? `, on ${s.rail.id}` : ''}` }
      it.open.ticks = s.tick - it.open.from + EVERY
      if (process.env.SAVE && it.open.ticks > MAY && !it.saved) it.saved = { s: JSON.stringify(it.s), e }
      it.open.most = Math.max(it.open.most, most)
    }
  }
  for (const it of eyes) if (it.open) ends(it)
  function ends(it: (typeof eyes)[number]): void {
    if (it.open!.ticks > MAY) {
      spells.push(it.open!)
      if (it.saved) writeFileSync(`${process.env.SAVE}/${ride.replace(/\W/g, '-')}-${it.shape}-${it.open!.from}.json`, `{"eye":${JSON.stringify(it.saved.e)},"state":${it.saved.s}}`)
    }
    it.open = it.saved = null
  }
  return { spells, looks }
}

if (process.env.ONE) console.log(JSON.stringify(ridden(buildNow(bigCheese.map), process.env.ONE), null, 1))
else if (process.send) {
  const w = buildNow(bigCheese.map)
  process.on('message', (ride: string) => void process.send!(ridden(w, ride)))
  process.send(null)
} else {
  if (process.env.SAVE) mkdirSync(process.env.SAVE, { recursive: true })
  const rides = process.argv.length > 2 ? process.argv.slice(2) : RIDES, waits = [...rides]
  let [n, long] = [0, 0]
  const tell = (ride: string, { spells, looks }: ReturnType<typeof ridden>): void => {
    console.log(`${ride.padEnd(18)} ${(['wide', 'upright'] as const).filter((k) => looks[k].n).map((k) => `${k}: ${(looks[k].n / 10).toFixed(0)} s, hidden ${((looks[k].hid / looks[k].n) * 100).toFixed(1)}%, before the lens ${((looks[k].near / looks[k].n) * 100).toFixed(1)}%`).join(' | ')} | longer than a third of a second: ${spells.length}`)
    const told = [...spells].sort((a, b) => b.ticks - a.ticks)
    for (const p of process.env.LIST ? told : told.slice(0, 3)) console.log(`   ${(p.ticks / 60).toFixed(1)} s ${p.shape.padEnd(7)} ${p.what} (${(p.most * 100).toFixed(0)}%) at ${p.at}, tick ${p.from}, ${p.whose}`)
    n += spells.length
    long += spells.reduce((sum, p) => sum + p.ticks, 0) / 60
  }
  await Promise.all(Array.from({ length: Math.min(rides.length, Number(process.env.WORKERS ?? availableParallelism())) }, () => new Promise<void>((done, fails) => {
    const rider = fork(fileURLToPath(import.meta.url), { execArgv: process.execArgv })
    let on: string | undefined
    rider.on('message', (r: ReturnType<typeof ridden> | null) => {
      if (on && r) tell(on, r)
      if ((on = waits.shift())) rider.send(on)
      else rider.disconnect(), done()
    })
    rider.on('exit', (code) => (code ? fails(new Error(`${on} broke`)) : done()))
  })))
  console.log(`${n} times longer than a third of a second, ${long.toFixed(1)} s in all`)
}
