// tsx src/streamer/world/places/heap/way/way.check.ts [seeds] [act]: people go up the mountain in Big Cheese 1.0, from the doormat to the ring, with all that comes to them there: the
// acts, the tyres, the ball, the arrow. How often each falls and where, how often at the same spot, how much of what he has reached somebody takes from him, how long to the gate, and
// for how long after a fall he is not in the picture. Ten seeds take about a minute.
//   WHO=W,stranger,beginner,average,good,bot,'busy beginner',...   only these     V=1   every fall, tick by tick     BETA=1   the beta: a quarter less of a push, no arrow
import { spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'
import { fileURLToPath } from 'node:url'
import { bigCheese, bigCheeseBeta } from '../../../games/bigCheese'
import type { Rules } from '../../../games/bigCheese/rules'
import { begin as plays } from '../../../isle/first'
import { buildNow } from '../../../land/build'
import { lens } from '../../../land/lens'
import { create, eyeOf, step } from '../../../ride'
import { diceOf } from '../../../ride/dice'
import { heart } from '../../../ride/fall'
import { person, PEOPLE, type Who } from '../../../ride/people'
import type { Input, State, V3, World } from '../../../types'
import { gateOf } from '../gate'
import { onTrack } from '../ball'
import { ACTS, actAt, refereeOf } from './acts'
import { climbs, sees } from './hands'
import { beside, locate, ROUTE as t, yawOf } from './route'

const seeds = Number(process.argv[2] ?? 10), only = process.argv[3]
const act = ACTS.find((a) => a.id === only)
/** Before the doormat; there stands the ring, and in the beta what is stretched over it throws him back. */
const [FROM, END] = [14, 291]
const [from, to] = act ? [act.from - 3, Math.min(END, act.to + 2)] : [FROM, END]
const most = 60 * Number(process.env.MOST ?? (act ? 60 : 240))
/** The same spot: so many metres along the way, within so many seconds. And so much lower than his best something has taken from him. */
const SPOT = 12, SOON = 90, LOST = 12
/** So far back along the way he is somewhere else; and one look of the eye every so many ticks. */
const AWAY = 60, EACH = 3
const route = { points: t.at.map((p): [number, number] => [p[0], p[2]]), leaps: [], loop: false }

type Hands = (s: State) => Input
/** The two who have played it for the first time (the diaries of 2026-12-31): W all the time; every second or so a look, and then a key for as long as he guesses. Before his first fall he does
 * not know that he has to. */
function stranger(seed: number): Hands {
  const dice = diceOf(seed, 'stranger')
  let [look, key, till, fell, down] = [0, 0, 0, 0, false]
  return (s) => {
    if (s.fall && !down) fell++
    down = !!s.fall
    if (s.fall) return { drive: 1 }
    if (s.tick >= look) {
      look = s.tick + 55 + dice() * 45
      const off = fell ? sees(s, fell > 3) : null
      key = off && Math.abs(off) > 0.1 ? Math.sign(off) : 0
      till = s.tick + Math.min(40, Math.max(9, Math.abs(off ?? 0) * 60)) * (0.6 + 0.8 * dice())
    }
    return { drive: 1, lean: s.tick < till ? key : 0 }
  }
}
const hands: Record<string, (seed: number) => Hands> = {
  W: () => () => ({ drive: 1 }),
  stranger,
  bot: () => (s) => climbs(s) ?? { drive: 1 },
  ...Object.fromEntries((Object.keys(PEOPLE) as Who[]).flatMap((who) => ([false, 'keeps'] as const).map((busy) => [busy ? `busy ${who}` : who, (seed: number): Hands => {
    const me = person(who, seed, route, busy, (s) => sees(s, (refereeOf(s)?.falls[actAt(locate(s.ride.at)?.d ?? 0)] ?? 0) > 0))
    let fell = true
    return (s) => {
      // Set down again somewhere else, he looks where he is.
      if (fell && !s.fall && !s.held) {
        const d = locate(s.ride.at)?.d ?? 0
        me.at = Math.max(1, t.far.findIndex((f) => f > d + 3))
      }
      fell = !!s.fall || !!s.held
      return me(s)
    }
  }]))),
}
const DEFAULT = ['beginner', 'stranger', 'W', 'average', 'good']

interface Ride { seed: number; time: number; there: boolean; falls: { d: number; tick: number; act: string }[]; saves: number; spot: number; lost: number; back: number; /** How often he wanted off it, by the referee: these hands never do. */ off: number; taken: string; end: string; fallen: number; unseen: number; longest: number; hops: number; turned: number }
const world = process.env.PART ? buildNow(bigCheese.map) : (null as unknown as World)
const [W, H] = [1280, 720]

function climb(name: string, seed: number): Ride {
  const game = process.env.BETA ? bigCheeseBeta : bigCheese
  const s = create(world, { seed, ride: 'wheel', at: { at: beside(from) as V3, yaw: yawOf(onTrack(t, from).go) } })
  s.game = game.begin(s, world, 0)
  if (!process.env.BETA) plays(s, false)
  s.lit = true
  s.ride.v = 6
  const r = s.game as Rules, me = hands[name]!(seed)
  const out: Ride = { seed, time: 0, there: false, falls: [], saves: 0, spot: 0, lost: 0, back: 0, off: 0, taken: '', end: '', fallen: 0, unseen: 0, longest: 0, hops: 0, turned: 0 }
  let why = ''
  let [best, far, fell, since, unseen, held, left] = [-99, 0, false, 0, 0, '', -999]
  for (;;) {
    const keys = game.input!(r, s, world, me(s))
    if (!game.holds!(r, s)) step(world, s, keys)
    game.step(r, s, world, keys)
    for (const m of s.moments) if (m.tick === s.tick && m.kind === 'save') out.saves++
    const p = s.ride.at, here = locate(p)
    if (s.fall && !fell) {
      const d = here?.d ?? 0
      out.falls.push({ d, tick: s.tick, act: ACTS[actAt(d)]?.id ?? 'between' })
      out.spot = Math.max(out.spot, out.falls.filter((f) => Math.abs(f.d - d) <= SPOT && s.tick - f.tick <= SOON * 60).length)
      if (process.env.V) console.log(`${name} ${seed}: tick ${s.tick} falls (${s.fall.kind}) at ${d.toFixed(0)} m, ${here?.aside.toFixed(1)} aside`)
    }
    if (s.held && s.held !== held && process.env.V) console.log(`${name} ${seed}: tick ${s.tick} held by ${s.held} at ${here?.d.toFixed(0)} m`)
    ;[fell, held] = [!!s.fall, s.held ?? held]
    // What the eye makes of it: from the fall until a second after he rolls again, and all the time over the canvases.
    if (!process.env.BLIND && s.tick % EACH === 0) {
      const eye = eyeOf(world, s, W / H, false, (own) => game.eye!(r, s, world, own, W / H))
      if (s.fall || s.held === 'scruff') since = s.tick
      if (s.fall || (since && s.tick - since < 60)) {
        const him: V3 = s.fall ? heart(s) : [p[0], p[1] + 2.3, p[2]], at = lens(eye, W, H).see(him)
        const gone = !at || at.x < 20 || at.x > W - 20 || at.y < 14 || at.y > H - 14 || !!world.solid.ray(him, eye.at, false, true)
        out.fallen++
        out.unseen += Number(gone)
        if (process.env.V && !gone && unseen * EACH > 8) console.log(`${name} ${seed}: tick ${s.tick} he had not been in the picture for ${((unseen * EACH) / 60).toFixed(2)} s, ${why}, at ${here?.d.toFixed(0)} m, ${s.fall?.kind ?? s.held ?? 'he rolls'}`)
        why = !at ? 'behind the eye' : at.x < 20 || at.x > W - 20 || at.y < 14 || at.y > H - 14 ? `past its edge (${at.x.toFixed(0)}, ${at.y.toFixed(0)})` : 'behind something'
        unseen = gone ? unseen + 1 : 0
        out.longest = Math.max(out.longest, unseen)
      }
      const k = here ? actAt(here.d) : -1
      if (here && ACTS[k]?.id === 'bounce') {
        out.hops++
        const [x, z] = [eye.aim[0] - eye.at[0], eye.aim[2] - eye.at[2]], l = Math.hypot(x, z), g = Math.hypot(here.go[0], here.go[2])
        // Steeply down, or not along the road: then forward is not up in the picture.
        if (l < 0.6 * Math.abs(eye.at[1] - eye.aim[1]) || (x * here.go[0] + z * here.go[2]) / (l * g || 1) < 0.7) out.turned++
      }
    }
    const rolls = !s.fall && !s.held && s.ride.kind === 'wheel' && !s.ride.air
    const on = rolls && here && Math.abs(p[1] - here.at[1]) < 2.5 && Math.abs(here.aside) < 5
    if (rolls) {
      const [low, back] = [best - p[1], on ? far - here.d : here ? 0 : far]
      out.lost = Math.max(out.lost, low)
      if (process.env.V && back > 14 && back > out.back + 4) console.log(`${name} ${seed}: tick ${s.tick} ${back.toFixed(0)} m back, from ${far.toFixed(0)} m, last held by ${held || 'nobody'}`)
      out.back = Math.max(out.back, back)
      if (low > LOST || back > AWAY) {
        out.taken = `${held || 'nobody'}, ${(s.tick / 60).toFixed(0)} s, from ${far.toFixed(0)} m`
        out.end = `away (${out.taken})`
        break
      }
    }
    if (s.held === 'heap.way' && here && Math.abs(here.aside) > 12.5 && s.tick - left > 240) (left = s.tick), out.off++
    if (on) [best, far] = [Math.max(best, p[1]), Math.max(far, here.d)]
    if (gateOf(s)?.glide || gateOf(s)?.climb || gateOf(s)?.drum === s.tick || (act && here && here.d >= to && rolls)) {
      out.there = true
      break
    }
    if (s.tick > most) {
      out.end = `at ${here?.d.toFixed(0)} m${s.held ? ', held by ' + s.held : ''}`
      break
    }
  }
  out.time = s.tick / 60
  return out
}
const mean = (a: readonly number[]): number => a.reduce((x, y) => x + y, 0) / (a.length || 1)

function tells(name: string, all: readonly Ride[]): void {
  const up = all.filter((a) => a.there)
  const per = (id: string): string => mean(all.map((a) => a.falls.filter((f) => f.act === id).length)).toFixed(1)
  const spots = all.map((a) => a.spot), sum = (k: 'fallen' | 'unseen' | 'hops' | 'turned'): number => all.reduce((n, a) => n + a[k], 0)
  console.log(`${name.padEnd(14)} there ${up.length}/${seeds}${up.length ? ` in ${mean(up.map((a) => a.time)).toFixed(0)} s (${Math.min(...up.map((a) => a.time)).toFixed(0)} to ${Math.max(...up.map((a) => a.time)).toFixed(0)})` : ''}; falls ${mean(all.map((a) => a.falls.length)).toFixed(1)}: `
    + `${ACTS.map((a) => `${a.id} ${per(a.id)}`).join('  ')}  between ${per('between')}; saves ${mean(all.map((a) => a.saves)).toFixed(1)}
               at one spot: ${mean(spots).toFixed(1)}, at most ${Math.max(...spots)}; back along the way ${Math.max(...all.map((a) => a.back)).toFixed(0)} m at most, lower than his best ${Math.max(...all.map((a) => a.lost)).toFixed(1)} m; taken away ${all.filter((a) => a.taken).length}/${seeds}, thought to want off ${all.reduce((n, a) => n + a.off, 0)} times
               after a fall not in the picture ${((100 * sum('unseen')) / (sum('fallen') || 1)).toFixed(0)}% of the time, ${((Math.max(...all.map((a) => a.longest)) * EACH) / 60).toFixed(1)} s at most; over the canvases forward is not up ${((100 * sum('turned')) / (sum('hops') || 1)).toFixed(0)}% of the time`
    + (up.length < seeds ? `\n               not there: ${all.filter((a) => !a.there).map((a) => `${a.seed} ${a.end}`).join('; ')}` : ''))
}

const who = process.env.WHO?.split(',') ?? DEFAULT
/** A few seeds of one rider for each process: `part` is which. */
const FEW = 5, part = process.env.PART?.split(':')
if (part) process.stdout.write('\n' + JSON.stringify(Array.from({ length: Math.min(FEW, seeds - Number(part[1])) }, (_, i) => climb(part[0]!, Number(part[1]) + i + 1))))
else {
  const all = new Map(who.map((name) => [name, [] as Ride[]])), queue = who.flatMap((name) => Array.from({ length: Math.ceil(seeds / FEW) }, (_, i) => [name, i * FEW] as const))
  const next = async (): Promise<void> => {
    const job = queue.shift()
    if (!job) return
    const said = await new Promise<string>((done) => {
      const child = spawn(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), ...process.argv.slice(2)], { env: { ...process.env, PART: job.join(':') }, stdio: ['ignore', 'pipe', 'inherit'] })
      let text = ''
      child.stdout.on('data', (d) => (text += d))
      child.on('close', () => done(text))
    })
    const lines = said.trim().split('\n')
    if (lines.length > 1) console.log(lines.slice(0, -1).join('\n'))
    all.get(job[0])!.push(...(JSON.parse(lines.at(-1)!) as Ride[]))
    return next()
  }
  await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 1) }, next))
  for (const name of who) tells(name, all.get(name)!.sort((a, b) => a.seed - b.seed))
}
