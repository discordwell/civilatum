// tsx src/streamer/world/isle/quiet.check.ts [minutes] [beginners] [out.svg]: beginners wander about, from the plate and from the page of its own, and nobody tells them anything.
// How long nothing answered them, where that was (a map, if one names a file), and what three simple hands have had after a minute. In four processes; ten beginners and five minutes take one.
import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { begun, tick as pageTick } from '../../cheese/run'
import { bigCheese } from '../games/bigCheese'
import type { Rules } from '../games/bigCheese/rules'
import { buildNow } from '../land/build'
import { TITLE, type Title } from '../places/plate/letters'
import { create, step } from '../ride'
import { person, type Route } from '../ride/people'
import { heightAt } from '../solid'
import type { Input, Moment, State, World } from '../types'
import { cursorOf } from './cursor'
import { diceOf } from '../ride/dice'
import { answers } from './first/answers'
import { firstOf } from './first'
import { storyOf } from './story/story'

type From = 'plate' | 'page'
type Hand = 'W' | 'steers' | 'turns' | 'tries'
const HANDS: readonly Hand[] = ['steers', 'W', 'turns', 'tries']

/** Somebody who has never been here: he rolls to whatever he sees, turns off, looks round, or only holds W. */
function wanderer(hand: Hand, seed: number, w: World): (s: State) => Input {
  const dice = diceOf(seed, `wanders ${hand}`)
  const route: Route = { points: [[0, 0]], leaps: [], loop: false }
  const goes = person('beginner', seed, route)
  let [until, keys, jumps]: [number, Input, number] = [0, {}, 0]
  const next = (s: State): void => {
    const { at, yaw } = s.ride
    for (let k = 0; k < 30; k++) {
      const a = yaw + (dice() - 0.5) * (until ? 2.6 + k * 0.12 : hand === 'turns' ? 0.8 : 2.8) + (hand === 'turns' && !until ? Math.PI : 0), far = 26 + dice() * 40
      const [x, z] = [at[0] + Math.cos(a) * far, at[2] - Math.sin(a) * far]
      if (!(heightAt(w.land, x, z) > 1.6) || Math.hypot(x, z) > 330 || (Math.hypot(x, z) < 100 && dice() < 0.8)) continue
      ;(route.points as [number, number][])[0] = [x, z]
      break
    }
    until = s.tick + 60 * (6 + dice() * 9)
  }
  return (s) => {
    const r = s.ride
    if (hand === 'W') {
      // Whoever pushes in vain tries something else in the end.
      if (r.kind === 'wheel' && r.stuck > 200 && s.tick > until) [until, keys] = [s.tick + 50, { drive: dice() < 0.5 ? -1 : 1, lean: dice() < 0.5 ? -1 : 1 }]
      return s.tick < until ? keys : { drive: 1 }
    }
    if (hand === 'tries') {
      if (s.tick > until) {
        until = s.tick + 15 + dice() * 70
        keys = { drive: dice() < 0.8 ? 1 : dice() < 0.5 ? 0 : -1, lean: dice() < 0.5 ? 0 : dice() < 0.5 ? -1 : 1, jump: dice() < 0.25, squeak: dice() < 0.08 }
      }
      return keys
    }
    const [x, z] = route.points[0]!
    if (s.tick > until || Math.hypot(x - r.at[0], z - r.at[2]) < 4) next(s)
    if (dice() < 0.0016) jumps = s.tick + 10 + dice() * 25
    return { ...goes(s), ...(s.tick < jumps ? { jump: true } : null) }
  }
}

interface Ride { from: From; hand: Hand; seed: number; had: Record<string, number>; falls: number; sea: number; gaps: number[]; quiet: [number, number][]; path: [number, number][]; kinds: Record<string, number>; /** What was going on in the long ones: where, and who was on his way. */ why: string[] }

function ride(w: World, from: From, hand: Hand, seed: number, minutes: number): Ride {
  const s = from === 'page' ? begun(w, 0) : create(w, { seed: seed + 5, ride: 'wheel' })
  if (from === 'plate') s.game = bigCheese.begin(s, w, 0)
  s.lit = true
  const r = s.game as Rules
  const go = wanderer(hand, seed, w), wakes = 110 + (seed * 37) % 120
  const out: Ride = { from, hand, seed, had: {}, falls: 0, sea: 0, gaps: [], quiet: [], path: [], kinds: {}, why: [] }
  const first = (what: string): void => void (out.had[what] ??= (s.tick - wakes) / 60)
  const seen = new WeakSet<Moment>()
  let since = 0, floats = 0, clacked = -1e6, up = 0
  for (let i = 0; i < minutes * 3600 + wakes; i++) {
    const keys = i < wakes ? {} : go(s)
    if (from === 'page') pageTick(w, s, keys)
    else {
      const now = bigCheese.input!(r, s, w, keys)
      if (!bigCheese.holds!(r, s)) step(w, s, now)
      bigCheese.step(r, s, w, now)
    }
    if (i < wakes) continue
    const { at } = s.ride
    let answered = false
    for (const m of s.moments) {
      if (m.tick < s.tick - 1 || seen.has(m)) continue
      seen.add(m)
      if (m.kind === 'fall') out.falls++, first('falls')
      if (m.kind === 'hat') first('hat')
      if (m.kind === 'chomp') first('gift')
      if (m.kind === 'save') first('saves himself')
      if (m.kind === 'lift-calls' || m.kind === 'lift-on') first('somebody waves')
      if (m.kind === 'lift-on') first('takes somebody along')
      if (m.kind === 'clack') clacked = s.tick
      if (!answers(m, at)) continue
      answered = true
      out.kinds[m.kind] = (out.kinds[m.kind] ?? 0) + 1
    }
    const wheel = s.ride.kind === 'wheel' ? s.ride : null
    if ((s.cast[TITLE] as Title | undefined)?.hit && !(s.cast[TITLE] as Title).self) first('title')
    if (clacked === s.tick - 40 && wheel?.air) first('flies over the water')
    up = wheel?.air ? up + 1 : 0
    if (up === 45) first('flies')
    if (storyOf(s)?.show) first('window')
    if (cursorOf(s)?.play) first('arrow')
    if (i % 30 === 0) out.path.push([Math.round(at[0]), Math.round(at[2])])
    if (wheel && wheel.wet > 0.4) floats++, first('sea')
    // In the middle of something nobody waits for an answer.
    const busy = answered || s.fall || s.held || s.rail || s.inside || storyOf(s)?.show || cursorOf(s)?.play || cursorOf(s)?.here || r.pause || (wheel && wheel.wet > 0.4)
    if (!busy) since++
    else {
      if (since > 60) out.gaps.push(since / 60)
      since = 0
    }
    if (since === 480) out.why.push(`${s.place ?? 'ring'} ${firstOf(s)?.comer ? `${firstOf(s)!.comer!.kind} ${firstOf(s)!.comer!.does}` : 'nobody'}${s.ride.v < 1 ? ', stands' : ''}${wheel?.air ? ', in the air' : ''}`)
    if (since > 480 && since % 60 === 0) out.quiet.push([Math.round(at[0]), Math.round(at[2])])
  }
  if (since > 60) out.gaps.push(since / 60)
  out.sea = floats / 60
  return out
}

/** Sea, land, where they went, and in red each second after eight in which nothing had answered. */
function paint(w: World, all: Ride[]): string {
  const N = 6, at = (x: number, z: number): string => `x="${x}" y="${z}"`
  let land = ''
  for (let x = -384; x < 384; x += N) for (let z = -384; z < 384; z += N) {
    const y = heightAt(w.land, x + N / 2, z + N / 2)
    if (y > 0) land += `<rect ${at(x, z)} width="${N}" height="${N}" fill="hsl(${y < 1.6 ? 48 : 95},30%,${Math.min(88, 62 + y / 2)}%)"/>`
  }
  const lines = all.map((r) => `<path d="M${r.path.map((p) => p.join(' ')).join('L')}" fill="none" stroke="#33415c" stroke-opacity=".35"/>`).join('')
  const red = all.flatMap((r) => r.quiet).map(([x, z]) => `<circle cx="${x}" cy="${z}" r="4" fill="#e3263a" fill-opacity=".55"/>`).join('')
  const spots = w.map.places.filter((p) => p.rx).map((p) => `<text x="${p.x}" y="${p.z}" font-size="13" text-anchor="middle" fill="#222">${p.id}</text>`).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-384 -384 768 768" width="1100" height="1100" font-family="sans-serif"><rect x="-384" y="-384" width="768" height="768" fill="#9cc4de"/>${land}${lines}${red}${spots}</svg>`
}

const [minutes, many, file] = [Number(process.argv[2] ?? 5), Number(process.argv[3] ?? 10), process.argv[4]]
const jobs = (['page', 'plate'] as const).flatMap((from) => [
  ...Array.from({ length: many }, (_, i) => ({ from, hand: HANDS[i % 4]!, seed: i, minutes })),
])
const TAKES = 4
const w = process.argv[2] === 'worker' || file ? buildNow(bigCheese.map) : null
if (process.argv[2] === 'worker') {
  const mine = JSON.parse(process.argv[3]!) as typeof jobs
  process.stdout.write(JSON.stringify(mine.map((j) => ride(w!, j.from, j.hand, j.seed, j.minutes))))
} else {
  const parts = await Promise.all(Array.from({ length: TAKES }, (_, k) => new Promise<Ride[]>((done, fail) => {
    const mine = jobs.filter((_, i) => i % TAKES === k)
    const p = spawn(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), 'worker', JSON.stringify(mine)], { stdio: ['ignore', 'pipe', 'inherit'] })
    let text = ''
    p.stdout.on('data', (d) => { text += d })
    p.on('exit', (code) => (code ? fail(new Error(`it stopped with ${code}`)) : done(JSON.parse(text) as Ride[])))
  })))
  const all = parts.flat()
  const WHAT = ['title', 'saves himself', 'flies over the water', 'hat', 'window', 'gift', 'somebody waves', 'takes somebody along', 'arrow', 'sea']
  for (const from of ['page', 'plate'] as const) {
    const those = all.filter((r) => r.from === from)
    console.log(`\n${from === 'page' ? 'From the page of its own' : 'From the plate'}, ${those.length} beginners, ${minutes} minutes each`)
    console.log(`${'hand'.padEnd(12)}${WHAT.map((k) => k.slice(0, 14).padStart(15)).join('')}`)
    for (const r of those.sort((a, b) => HANDS.indexOf(a.hand) - HANDS.indexOf(b.hand) || a.seed - b.seed)) console.log(`${`${r.hand} ${r.seed}`.padEnd(12)}${WHAT.map((k) => (r.had[k] === undefined ? '-' : r.had[k]!.toFixed(0)).padStart(15)).join('')}   falls ${r.falls}, in the sea ${r.sea.toFixed(0)} s, longest quiet ${Math.max(0, ...r.gaps).toFixed(0)} s`)
    const gaps = those.flatMap((r) => r.gaps), spent = those.length * minutes * 60
    const over = (n: number): number => gaps.filter((g) => g > n).length
    console.log(`quiet stretches over 1 s: ${gaps.length}; over 8 s: ${over(8)} (${((over(8) / gaps.length) * 100).toFixed(0)} %), over 15 s: ${over(15)}; ${((gaps.reduce((a, g) => a + Math.max(0, g - 8), 0) / spent) * 100).toFixed(1)} % of the time lies past the eighth second`)
    console.log(`a hat within a minute: ${those.filter((r) => (r.had.hat ?? 99) <= 60).length}, a gift: ${those.filter((r) => (r.had.gift ?? 99) <= 60).length}, one of both within 75 s: ${those.filter((r) => Math.min(r.had.hat ?? 99, r.had.gift ?? 99) <= 75).length}, nobody of them in the sea in the first minute: ${those.every((r) => (r.had.sea ?? 99) > 60)}`)
    const why: Record<string, number> = {}
    for (const k of those.flatMap((r) => r.why)) why[k] = (why[k] ?? 0) + 1
    console.log(`what went on in those over 8 s: ${Object.entries(why).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join('; ')}`)
    const kinds: Record<string, number> = {}
    for (const r of those) for (const [k, n] of Object.entries(r.kinds)) kinds[k] = (kinds[k] ?? 0) + n
    console.log(Object.entries(kinds).sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, n]) => `${k} ${n}`).join(', '))
  }
  if (file) writeFileSync(file, paint(w!, all))
}
