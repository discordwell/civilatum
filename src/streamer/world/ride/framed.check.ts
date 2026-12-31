// node node_modules/tsx/dist/cli.mjs src/streamer/world/ride/eye.check.ts framed [minutes]     ONLY=way:ring,from:trail.gate only these rides and not the forty, LIST=1 each spell and where, SHAPE as in eye.check.ts
// The picture somebody holds: how much of its height he takes with his wheel and all that sits on him, whether the foot of the wheel and the tips of his ears are in it, where he stands and whether he
// looks into the wide side, and for how long an upright line grows out of his helmet or stands before his nose. Over the forty moments nobody has chosen, and over so many minutes of a beginner on the
// roads and of somebody who goes where he likes, with the rules of the game. He is asked as he is drawn: the bones of his ears, his nose and his cheese, as hero() hands them to the painter.
import { execFile } from 'node:child_process'
import { availableParallelism } from 'node:os'
import { promisify } from 'node:util'
import { add, atIn, cross, dot, len, mul, Sink, sub, unit } from '../../deadwatch/ending/mesh'
import { GAMES } from '../games'
import { hero } from '../hero'
import { cheeseOf, framesOf } from '../hero/bones'
import { topOf } from '../isle/tower'
import { buildNow } from '../land/build'
import { lens } from '../land/lens'
import { MAPS } from '../maps'
import type { Eye, Game, Input, State, V3, Wheel, World } from '../types'
import { create, step } from './engine'
import { eyeOf } from './eye'
import { lentOf } from './lent'
import { person } from './people'
import { postsOf } from './poles'
import { FEEL, wrap } from './tuning'

const SHAPE = Number(process.env.SHAPE ?? 1600 / 900), f = (x: number, n = 1): string => x.toFixed(n), pct = (n: number, of: number): string => `${f((n / (of || 1)) * 100)}%`
/** What it should be (units/cameraman.md): parts of the height; the most and least he takes, and the least room under his foot. */
export const WANTS = { least: 0.35, most: 0.57, never: 0.6, wide: 0.3, seconds: 2, foot: 0.05 }

export interface Pic { share: number; foot: number; ear: number; x: number; /** Which way his nose points in the picture: 1 to its right. */ looks: number; nose: V3; helmet: V3; tall: number }
const sink = new Sink()
/** Him with his wheel in the picture, in parts of its height and width; null where he is not drawn by his bones. */
export function picOf(w: World, s: State, e: Eye): Pic | null {
  const shot = lens(e, SHAPE * 900, 900)
  sink.clear()
  hero(sink, { ...s }, w, shot)
  const bones = framesOf(sink), wheel = cheeseOf(sink)
  if (!bones) return null
  const y = (p: V3): number => (shot.see(p)?.y ?? 9e3) / 900, head = bones[0]!, helmet = atIn(bones[1]!, [0, 0.6, 0]), nose = atIn(head, [0.96, -0.1, 0])
  // The rim of the wheel, and of each ear, all round; and the crown of whatever he has on his head.
  const rim = wheel ? Array.from({ length: 16 }, (_, i) => atIn(wheel, [Math.cos(i * 0.3927), Math.sin(i * 0.3927), 0])) : [bones[7]!.o, bones[8]!.o]
  const ears = [2, 3].flatMap((k) => Array.from({ length: 8 }, (_, i) => atIn(bones[k]!, [0.05, Math.sin(i * 0.785) * 0.44, Math.cos(i * 0.785) * 0.41])))
  const top = topOf(s), crown = s.hats.length || s.load ? [add(top.o, top.y, s.load?.tall ?? 0)] : []
  const all = [...rim, ...ears, helmet, ...(s.fall ? [] : crown)].map(y), [low, high] = [Math.max(...all), Math.min(...all)], mid = shot.see(head.o), tip = shot.see(add(head.o, head.x, 1)), looks = Math.sign((tip?.x ?? 0) - (mid?.x ?? 0))
  // Before his nose, or where his cheek ends when he has turned to us: what is behind his head one does not see.
  const across = unit(cross(unit(sub(e.aim, e.at)), e.up)), cheek = add(head.o, across, 0.6 * looks), before = dot(sub(nose, cheek), across) * looks > 0 ? nose : cheek
  return { share: low - high, foot: Math.max(...rim.map(y)), ear: Math.min(...ears.map(y), y(helmet), ...crown.map(y)), x: (mid?.x ?? -1e3) / (SHAPE * 900), looks, nose: before, helmet, tall: s.load?.tall ?? 0 }
}

/** He alone, from his soles to the tips of his ears, in parts of the height; how far his face is turned to whoever looks, 1 all of it. */
export function aloneOf(w: World, s: State, e: Eye): { share: number; to: number } | null {
  const shot = lens(e, SHAPE * 900, 900)
  sink.clear()
  hero(sink, { ...s }, w, shot)
  const bones = framesOf(sink)
  if (!bones) return null
  const head = bones[0]!, ears = [2, 3].flatMap((k) => Array.from({ length: 8 }, (_, i) => atIn(bones[k]!, [0.05, Math.sin(i * 0.785) * 0.44, Math.cos(i * 0.785) * 0.41])))
  const all = [...ears, atIn(head, [0, 0.5, 0]), atIn(head, [0, -0.5, 0]), atIn(bones[4]!, [0, -0.5, 0]), bones[7]!.o, bones[8]!.o].map((p) => (shot.see(p)?.y ?? 9e3) / 900)
  return { share: Math.max(...all) - Math.min(...all), to: dot(unit(head.x), unit(sub(e.at, head.o))) }
}

/** Metres to whatever one sees in a small field of the picture, column by column: the solid world, and what stands there in many copies. */
const FIELD = { cols: 25, rows: 7, near: 0.075, high: 0.11 }
const FAR = 140
/** An upright line in the field `at` a point of him: seen past his nose, or over his helmet. How far beside the point it is, in parts of the height; null for none. */
export function lineBy(w: World, e: Eye, at: V3, over: boolean, looks: number): number | null {
  const ahead = unit(sub(e.aim, e.at)), right = unit(cross(ahead, e.up)), up = cross(right, ahead), d = sub(at, e.at), far = dot(d, ahead), high = 2 * Math.tan(e.wide / 2)
  const [x0, y0] = [dot(d, right) / far / high, dot(d, up) / far / high], deep: number[][] = []
  for (let i = 0; i < FIELD.cols; i++) deep.push(Array.from({ length: FIELD.rows }, (_, j) => {
    const u = i / (FIELD.cols - 1), v = j / (FIELD.rows - 1)
    const x = x0 + (over ? (u - 0.5) * FIELD.near : looks * (0.008 + u * FIELD.near)), y = y0 + (over ? 0.02 + v * FIELD.high : (v - 0.45) * FIELD.high)
    const way = unit(add(add(ahead, right, x * high), up, y * high)), from = add(e.at, way, far + 1.4), hit = w.solid.ray(from, add(from, way, FAR), false, false)
    return hit ? len(sub(hit.at, e.at)) : FAR * 4
  }))
  // What is not solid no ray finds: each of those by itself, its two edges.
  let best: number | null = null
  for (const p of postsOf(w)) {
    const at_ = (h: number): { x: number; y: number; far: number } => { const q = sub([p.x, h, p.z], e.at), deep = dot(q, ahead); return { x: dot(q, right) / deep / high - x0, y: dot(q, up) / deep / high - y0, far: deep } }
    const [a, b] = [at_(p.low), at_(p.high)], r = p.r / Math.max(1, a.far) / high, [low, top] = over ? [0.02, 0.02 + FIELD.high] : [-0.45 * FIELD.high, 0.55 * FIELD.high]
    if (a.far < far + 1 || a.far > FAR || a.y > low + 0.03 || b.y < top - 0.03) continue
    for (const x of [a.x - r, a.x + r]) { const by = over ? Math.abs(x) : x * looks - 0.008; if (by >= 0 && by < (over ? FIELD.near / 2 : FIELD.near)) best = Math.min(best ?? 9, by) }
  }
  // From one column to the next it is suddenly nearer or farther, in most of the rows, and at most one column off from row to row.
  for (let i = 1; i < FIELD.cols; i++) {
    let rows = 0
    for (let j = 0; j < FIELD.rows; j++) if ([i - 1, i, i + 1].some((k) => k > 0 && k < FIELD.cols && Math.max(deep[k]![j]!, deep[k - 1]![j]!) > 1.3 * Math.min(deep[k]![j]!, deep[k - 1]![j]!))) rows++
    if (rows < FIELD.rows - 1) continue
    const by = over ? Math.abs(i / (FIELD.cols - 1) - 0.5) * FIELD.near : (i / (FIELD.cols - 1)) * FIELD.near
    best = Math.min(best ?? 9, by)
  }
  return best
}

const quiet = (s: State): boolean => s.ride.kind === 'wheel' && !s.fall && !s.hang && !s.held && !s.rail && !s.foot && !(s.ride as Wheel).trouble
interface Tally { n: number; under: number; small: number; right: number; big: number; never: number; foot: number; ear: number; x: number[]; into: number; nose: number; helmet: number; looks: number; spells: number; long: number; lines: number; sides: number; by: Map<string, number> }
const tally = (): Tally => ({ n: 0, under: 0, small: 0, right: 0, big: 0, never: 0, foot: 0, ear: 0, x: [], into: 0, nose: 0, helmet: 0, looks: 0, spells: 0, long: 0, lines: 0, sides: 0, by: new Map() })
function count(t: Tally, p: Pic, whose: string): string {
  t.n++
  t.x.push(p.x)
  if ((p.x - 0.5) * p.looks < 0.03) t.into++
  if (p.share < WANTS.wide) t.under++
  else if (p.share < WANTS.least) t.small++
  else if (p.share <= WANTS.most) t.right++
  else if (p.share <= WANTS.never) t.big++
  else t.never++
  if (p.foot > 1 - WANTS.foot) t.foot++
  if (p.ear < 0.01) t.ear++
  const wrong = [p.share < WANTS.wide && 'small', p.share > WANTS.never && 'large', p.foot > 1 - WANTS.foot && 'foot', p.ear < 0.01 && 'ear'].filter(Boolean).join(' ')
  if (wrong) t.by.set(`${wrong}: ${whose}`, (t.by.get(`${wrong}: ${whose}`) ?? 0) + 1)
  return wrong
}
const tell = (name: string, t: Tally): void => {
  const x = [...t.x].sort((a, b) => a - b), at = (u: number): string => f(x[Math.min(x.length - 1, Math.floor(x.length * u))] ?? 0, 2)
  console.log(`${name}: he takes 35 to 57% of the height in ${pct(t.right, t.n)}, 30 to 35 in ${pct(t.small, t.n)}, under 30 in ${pct(t.under, t.n)} (${t.long} times for longer than ${WANTS.seconds} s), 57 to 60 in ${pct(t.big, t.n)}, over 60 in ${pct(t.never, t.n)}`)
  console.log(`   the foot is nearer than a twentieth to the lower edge in ${pct(t.foot, t.n)}, an ear or the top cut off in ${pct(t.ear, t.n)}; he stands at ${at(0.5)} of the width (${at(0.1)} to ${at(0.9)}) and looks into the wide side in ${pct(t.into, t.n)}`)
  console.log(`   an upright line right before his nose in ${pct(t.nose, t.looks)}, over his helmet in ${pct(t.helmet, t.looks)}; for longer than 0.7 s ${t.lines} times; over to his other side while he steers ${t.sides} times`)
  console.log(`   ${[...t.by].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, n]) => `${k} ${pct(n, t.n)}`).join('; ')}`)
}

type Bot = (s: State) => Input
/** With the rules of the game, tick by tick. */
export function play(w: World, game: Game<unknown>, at: World['spots'][string], keys?: Bot): { s: State; go(): void; eye(): Eye } {
  const s = create(w, { seed: 1, ride: 'wheel', at, bugs: [], found: [] })
  s.feel = { ...FEEL }
  s.game = game.begin(s, w, 0)
  return { s, eye: () => eyeOf(w, s, SHAPE, false, game.eye && ((own) => game.eye!(s.game, s, w, own, SHAPE))), go() {
    const key = keys?.(s) ?? game.bot(s.game, s, w), input = game.input?.(s.game, s, w, key) ?? key
    if (!game.holds?.(s.game, s)) step(w, s, input)
    game.step(s.game, s, w, input)
  } }
}

/** Where they ride: a beginner along a road (`way:`), somebody who goes where he likes from a spot (`from:`). */
const RIDES = ['way:ring', 'way:gully', 'way:flips.tour', 'way:heap.wide', 'way:coast.along', 'from:ring.bell', 'from:trail.gate', 'from:exit.gate', 'from:coast.gate', 'from:rally.gate']
interface Ridden { all: Omit<Tally, 'by'> & { by: [string, number][] }; spells: string[] }

/** Somebody at the keys, there. */
export function keysOf(w: World, game: Game<unknown>, name: string): ReturnType<typeof play> {
  const [how, id] = name.split(':') as [string, string]
  if (how === 'way') {
    const way = w.ways[id]!, every = way.points.filter((_, i) => i % Math.max(1, Math.round(way.points.length / (way.loop ? 110 : 50))) === 0 || i === way.points.length - 1), [a, b] = [every[0]!, every[1]!]
    return play(w, game, { at: [a[0], a[1] + 0.5, a[2]], yaw: Math.atan2(-(b[2] - a[2]), b[0] - a[0]) }, person('beginner', 1, { points: every.map((p): readonly [number, number] => [p[0], p[2]]), leaps: [], loop: !!way.loop }))
  }
  let n = id.length * 7919 + 13, key: Input = {}, left = 0
  const dice = (): number => (n = (Math.imul(22695477, n) + 1) >>> 0) / 4294967296
  return play(w, game, w.spots[id]!, () => {
    if (left-- <= 0) [key, left] = [{ drive: dice() < 0.92 ? 1 : -1, lean: dice() < 0.55 ? 0 : dice() < 0.5 ? 1 : -1, jump: dice() < 0.08 }, 15 + dice() * 60]
    return key
  })
}
/** One ride, so many ticks long. */
function ridden(w: World, game: Game<unknown>, name: string, ticks: number): Ridden {
  const all = tally(), spells: string[] = [], EVERY = 6, run = keysOf(w, game, name)
  const was: [number, number][] = []
  let [small, line, off, side, held] = [0, 0, 0, -99, 0]
  for (let i = 0; i < ticks; i++) {
    run.go()
    const e = run.eye(), { s } = run
    // Over to his other side while he goes on steering: the eye has gone round him in the last 0.6 s, and not only he has turned under it.
    held = s.input.lean && !s.fall && !s.held && !s.rail ? held + 1 : 0
    was.push([Math.atan2(e.at[2] - s.ride.at[2], s.ride.at[0] - e.at[0]), s.ride.yaw])
    if (was.length > 36) was.shift()
    const [[e0, y0], [e1, y1]] = [was[0]!, was.at(-1)!], [from, to] = [wrap(e0 - y0), wrap(e1 - y1)]
    if (held > 36 && i - side > 60 && from * to < 0 && Math.min(Math.abs(from), Math.abs(to)) > 0.12 && Math.abs(wrap(e1 - e0)) > Math.abs(wrap(y1 - y0)) + 0.35) { all.sides++; side = i; spells.push(`over to his other side while he steers at ${s.ride.at.map((q) => f(q, 0)).join(' ')} tick ${s.tick} on ${name}, ${lentOf(s) || 'his own'}`) }
    if (i % EVERY) continue
    const p = quiet(s) ? picOf(w, s, e) : null
    if (!p) { small = line = 0; continue }
    const whose = lentOf(s) || 'his own', here = `at ${s.ride.at.map((q) => f(q, 0)).join(' ')} tick ${s.tick} on ${name}, ${whose}`
    const wrong = count(all, p, whose)
    off = wrong ? off + 1 : 0
    if (off === 6) spells.push(`${wrong} (${f(p.share * 100, 0)}%, foot ${f(p.foot, 2)}, lens ${f(e.wide, 2)}, ${f(len(sub(e.at, s.ride.at)))} m off, ${f(s.ride.v)} m/s${s.ride.air ? ', in the air' : ''}) ${here}`)
    if (p.share >= WANTS.wide) small = 0
    else if (++small === Math.ceil((WANTS.seconds * 60) / EVERY) + 1) { all.long++; spells.push(`small for 2 s ${here}`) }
    if (i % (EVERY * 2)) continue
    const nose = lineBy(w, e, p.nose, false, p.looks), helmet = lineBy(w, e, p.helmet, true, p.looks)
    all.looks++
    if (nose !== null) all.nose++
    if (helmet !== null) all.helmet++
    line = nose !== null || helmet !== null ? line + 1 : 0
    if (line === 4) { all.lines++; spells.push(`line at his ${nose !== null ? 'nose' : 'helmet'} ${here}, ${f(s.ride.v)} m/s`) }
  }
  return { all: { ...all, by: [...all.by] }, spells }
}

const DONE = 'RIDDEN '
export async function framed(minutes: number): Promise<void> {
  const one = process.env.ONE, game = (await GAMES.bigCheese!())! as Game<unknown>, w = buildNow(MAPS.island!)
  if (one) return console.log(DONE + JSON.stringify(ridden(w, game, one, minutes * 3600)))
  const rides = process.env.ONLY ? process.env.ONLY.split(',') : RIDES, share = minutes / rides.length, waits = [...rides], all = tally(), spells: string[] = []
  // Each ride is a program of its own, for all of them together take ten minutes otherwise.
  const rider = async (): Promise<void> => {
    for (let name = waits.shift(); name; name = waits.shift()) {
      const { stdout } = await promisify(execFile)(process.execPath, [...process.execArgv, ...process.argv.slice(1, 2), 'framed', String(share)], { env: { ...process.env, ONE: name }, maxBuffer: 1e8 })
      const r = JSON.parse(stdout.split('\n').find((l) => l.startsWith(DONE))!.slice(DONE.length)) as Ridden
      for (const k of ['n', 'under', 'small', 'right', 'big', 'never', 'foot', 'ear', 'into', 'nose', 'helmet', 'looks', 'spells', 'long', 'lines', 'sides'] as const) all[k] += r.all[k]
      all.x.push(...r.all.x)
      for (const [k, n] of r.all.by) all.by.set(k, (all.by.get(k) ?? 0) + n)
      spells.push(...r.spells)
    }
  }
  const riders = minutes ? Promise.all(Array.from({ length: Math.min(rides.length, Math.max(1, availableParallelism() >> 1)) }, rider)) : null
  if (!process.env.ONLY) forty(w, game)
  await riders
  if (!minutes) return
  tell(`${f(minutes, 0)} minutes of a beginner`, all)
  if (process.env.LIST) console.log(spells.join('\n'))
}

function forty(w: World, game: Game<unknown>): void {
  const all = tally()
  let n = 0
  for (const g of Object.keys(w.spots).filter((k) => /^[^.]+\.gate$/.test(k))) {
    const run = play(w, game, w.spots[g]!)
    run.eye()
    for (let i = 1; i <= 5; i++) {
      for (let k = 0; k < 240; k++) run.go()
      const e = run.eye(), p = picOf(w, run.s, e), name = `${String(++n).padStart(2, '0')}-${g.split('.')[0]}-${i * 4}s`
      if (!p) { console.log(name, 'is not drawn by his bones'); continue }
      const still = quiet(run.s), nose = still ? lineBy(w, e, p.nose, false, p.looks) : null, helmet = still ? lineBy(w, e, p.helmet, true, p.looks) : null, wrong = still ? count(all, p, lentOf(run.s) || 'his own') : ''
      if (still) { all.looks++; if (nose !== null) all.nose++; if (helmet !== null) all.helmet++ }
      console.log(`${name.padEnd(17)} ${f(p.share * 100, 0).padStart(3)}% high, foot ${f(p.foot, 2)}, ear ${f(p.ear, 2)}, at ${f(p.x, 2)} looks ${p.looks > 0 ? 'right' : 'left '}, lens ${f(e.wide, 2)}, ${f(len(sub(e.at, run.s.ride.at)))} m off, ${(lentOf(run.s) || 'his own').padEnd(13)} ${wrong}${nose !== null ? ` LINE AT HIS NOSE ${f(nose * 900, 0)} px` : ''}${helmet !== null ? ` LINE OVER HIS HELMET ${f(helmet * 900, 0)} px` : ''}${still ? '' : ' (not riding)'}`)
    }
  }
  tell('the forty', all)
}
