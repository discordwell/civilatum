// tsx src/streamer/world/isle/toys.check.ts [place or toy] [tries] [v]: does whoever points roughly at a toy and rolls on get into it, the first time? For each toy and each side one comes
// from, 25 m before it: `W` looks at it and only holds W; `20 deg` looks past it by twenty degrees and only holds W; `hands` looks past it as far, steers for what he sees with a beginner's
// hands until he is there, and rolls on. How many of the tries are in it within 10 s, before they have gone past it for good, how long that took, and how often it threw them. `v` says what became of each try that is not.
import { spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'
import { fileURLToPath } from 'node:url'
import { buildNow } from '../land/build'
import { bigCheese } from '../games/bigCheese'
import type { Rules } from '../games/bigCheese/rules'
import { create, step } from '../ride'
import { person } from '../ride/people'
import type { State, World } from '../types'
import { TOYS, type Toy } from './toys.list'

const [only = '', many = '10', loud = '', part] = process.argv.slice(2)
const HANDS = ['W', '20 deg', 'hands'] as const
const LONG = 10 * 60, FAR = 25, GONE = 14, THERE = 5, ROLLS = 100
/** Who only holds W does nearly the same each time. */
const tries = (hand: (typeof HANDS)[number]): number => (hand === 'hands' ? Number(many) : Math.max(2, Math.ceil(Number(many) * 0.4)))

interface Try { in: boolean; secs: number; falls: number; end: string }
function ride(w: World, toy: Toy, from: readonly [number, number], hand: (typeof HANDS)[number], seed: number): Try {
  const [ax, az] = toy.at
  const away = Math.hypot(from[0] - ax, from[1] - az), far = Math.min(toy.far ?? FAR, away)
  const [x, z] = [ax + ((from[0] - ax) / away) * far, az + ((from[1] - az) / away) * far]
  const s = create(w, { seed: seed * 7 + 3, ride: 'wheel' })
  const side = seed % 2 ? 1 : -1
  const yaw = Math.atan2(z - az, ax - x) + (hand === 'W' ? (((seed * 37) % 11) / 10 - 0.5) * 0.12 : side * (Math.PI / 9))
  Object.assign(s.ride, { at: [x, w.solid.under(x, toy.y ?? 40, z)?.y ?? 0, z], yaw, v: 5 })
  s.safe = { at: s.ride.at, yaw }
  const r: Rules = bigCheese.begin(s, w, 0)
  s.game = r
  toy.before?.(s, w)
  const eyes = person('beginner', seed, { points: [toy.at], leaps: [], loop: false })
  let [falls, there] = [0, -1e6]
  const begun = s.tick
  while (s.tick - begun < LONG) {
    // He steers for it until he is there, and then he rolls on; if nothing has come of it he turns round and has another go.
    const off = Math.hypot(s.ride.at[0] - ax, s.ride.at[2] - az)
    if (off < THERE && s.tick - there > ROLLS * 2) there = s.tick
    const keys = hand === 'hands' && s.tick - there > ROLLS && !toy.on?.(s) ? eyes(s) : { drive: 1 }
    const now = bigCheese.input!(r, s, w, keys)
    if (!bigCheese.holds!(r, s)) step(w, s, now)
    bigCheese.step(r, s, w, now)
    if (s.moments.some((m) => m.tick === s.tick && m.kind === 'fall')) falls++
    if (Math.hypot(s.ride.at[0] - ax, s.ride.at[2] - az) > Math.max(FAR, far) + GONE && !s.held && !s.rail) break
    if (toy.in(s, w)) return { in: true, secs: (s.tick - begun) / 60, falls, end: '' }
  }
  return { in: false, secs: 0, falls, end: `${s.ride.at.map((v) => v.toFixed(0)).join(' ')}${s.held ? ` held ${s.held}` : ''}${s.fall ? ' fallen' : ''}` }
}

interface Way { line: string; good: boolean; lost: string[] }
function way(w: World, toy: Toy, name: string, from: readonly [number, number]): Way {
  const lost: string[] = []
  let good = false
  const cells = HANDS.map((hand) => {
    const all = Array.from({ length: tries(hand) }, (_, i) => ride(w, toy, from, hand, i + 1)), got = all.filter((t) => t.in)
    const secs = got.map((t) => t.secs).sort((a, b) => a - b)[Math.floor(got.length / 2)], falls = all.reduce((n, t) => n + t.falls, 0)
    for (const [i, t] of all.entries()) if (!t.in) lost.push(`   ${toy.id} from ${name}, ${hand}, try ${i + 1}: ${t.end}`)
    if (hand === 'hands') good = got.length / all.length >= 0.9
    return `${got.length}/${all.length}${secs === undefined ? '' : ` ${secs.toFixed(1)} s`}${falls ? ` ${falls} f` : ''}`.padEnd(18)
  })
  return { line: `${`${toy.place}.${toy.id}, ${name}`.padEnd(44)}${cells.join('')}${toy.gives}`, good, lost }
}

const ways = TOYS.filter((t) => !only || `${t.place}.${t.id}`.startsWith(only)).flatMap((toy) => Object.entries(toy.from).map(([name, from]) => ({ toy, name, from })))
// As many at once as leave this machine two places for others; each builds the island for itself, which takes three seconds.
const HELPERS = Math.max(1, Math.min(4, availableParallelism() - 2, Math.ceil(ways.length / 2)))
if (part !== undefined) {
  const w = buildNow(bigCheese.map)
  // Whoever started them is gone: so are they.
  const alone = (): void => void (process.ppid === 1 && process.exit(1))
  for (const [i, { toy, name, from }] of ways.entries()) if (i % HELPERS === Number(part)) (alone(), console.log(JSON.stringify([i, way(w, toy, name, from)])))
} else {
  const done: Way[] = []
  await Promise.all(Array.from({ length: HELPERS }, (_, k) => new Promise<void>((ok, no) => {
    const child = spawn(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), only, many, loud, String(k)], { stdio: ['ignore', 'pipe', 'inherit'] })
    let said = ''
    child.stdout.on('data', (d) => void (said += d))
    child.on('close', (code) => {
      if (code) return no(new Error(`helper ${k} ended with ${code}`))
      for (const line of said.trim().split('\n')) if (line) { const [i, one] = JSON.parse(line) as [number, Way]; done[i] = one }
      ok()
    })
  })))
  console.log(`${'toy, and from where'.padEnd(44)}${HANDS.map((h) => h.padEnd(18)).join('')}gives`)
  for (const { line, lost } of done) console.log([line, ...(loud ? lost : [])].join('\n'))
  console.log(`nine of ten beginners are in it: ${done.filter((d) => d.good).length} of ${done.length} ways`)
}
