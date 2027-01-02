// tsx src/streamer/world/games/alp/glide.check.ts [film] [rides] [fine] [v] [of=<part of a name>]     left out: both, and five times a second; `fine`: ten times, two minutes. SAVE=<file>: all looks as JSON, to lay before and after beside each other.
// Does one see the lens at work? Five times a second over the whole film (the ride by itself from the cellar to the next morning, 605 s, seed 1, in PARTS) and over the twelve rides with W held that the art directors look at, twelve seconds each. Three things they ask of it (2027-01-02):
// nothing is ever half there, neither cut off nor on its way to or from nothing like glass; no cut without a reason: 1.5 s from one to the next, on the same side of the way he rolls, his place in the picture not moved by a third of its width, nothing while he is in the air nor 0.65 s after that;
// and his near eye is sharp, and what lies round it, nose, mouth and the other eye. And what it costs: how much of him is hidden by what stands there whole, and for how long.
import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { add, len, Sink, sub } from '../../../deadwatch/ending/mesh'
import { focusOf, opened, softly } from '../../draw/focus'
import { viewOf } from '../../draw/eye'
import { covers } from '../../film/covers'
import { figureOf } from '../../film/figure'
import { framesOf } from '../../hero/bones'
import { buildNow } from '../../land/build'
import { lens } from '../../land/lens'
import { create, step } from '../../ride'
import { eyeOf } from '../../ride/eye'
import { lentOf } from '../../ride/lent'
import type { Eye, State, V3, Wheel, World } from '../../types'
import { game, type Rules } from '.'

const SHAPE = 16 / 9, HIGH = 900, EVERY = process.argv.includes('fine') ? 6 : 12, PARTS = 7, LONG = 66 * 550, RIDES = [['yard.view', 0], ['brook.view', 0], ['edge.view', 0], ['wood.view', 0], ['garden.gate', 0.35], ['meadow.view', 0.35], ['rocks.ice', 0.35], ['hens.in', 0.35], ['rocks.view', 0.58], ['tree.view', 0.58], ['hut.view', 0.7], ['edge.view', 0.7]] as const
/** So much of him may be behind something, and for so many looks; and a cut is a jump of more metres than that in two ticks, beyond what he goes himself. */
const LETS = { hid: 0.12, much: 0.4, looks: 3, near: 0.16, far: 1 } as const, JUMP = 1.6
/** What he may not do: in ticks, from the left edge of the picture to its right, and how long after he has landed. */
const CUT = { apart: 90, moves: 1 / 3, lands: 39 } as const
interface Look { ride: string; tick: number; who: string; is: string; /** As it is drawn: how much of him is hidden and by what; what is half there, and how much of the picture that is. */ hid: number; by: string; half: number; of: string; /** How much of the picture the largest thing nearer than he is takes, on one side of him; and how near the nearest is to the lens. */ near: number; what: string; far: number; close: string; /** By how many points of a picture 900 high his near eye is blurred, and the tip of his nose. */ eye: number; nose: number; /** So much is free over whoever sits highest, in the same points. */ over: number }
interface Cut { ride: string; tick: number; from: string; to: string; /** Ticks since the last one. */ since: number; over: boolean; moves: number; grows: number; air: boolean; cause: string }
interface Ridden { looks: Look[]; cuts: Cut[] }
type Job = { id: string; part?: number; hour?: number }
const args = process.argv.slice(2), v = args.includes('v'), asks = (['film', 'rides'] as const).filter((k) => args.includes(k)), kinds: readonly string[] = asks.length ? asks : ['film', 'rides'], of = args.find((a) => a.startsWith('of='))?.slice(3) ?? ''
const nameOf = ({ id, part, hour }: Job): string => (part !== undefined ? `film ${part}` : `rides ${id}${hour ? ` at ${hour}` : ''}`)
const jobs = ([...Array.from({ length: PARTS }, (_, part) => ({ id: 'start', part })).reverse(), ...RIDES.map(([id, hour]) => ({ id, hour }))] as Job[]).filter((j) => kinds.includes(nameOf(j).split(' ')[0]!) && nameOf(j).includes(of))

const sink = new Sink()
/** What the lens holds sharp of his face, as the painter works it out (draw/focus.ts); and the sky over whoever is on top. */
function sharp(w: World, s: State, e: Eye): { eye: number; nose: number; over: number } {
  const shot = lens(e, HIGH * SHAPE, HIGH), it = figureOf(w, s, shot, sink), view = viewOf(e, SHAPE), focus = it && focusOf(view, e, s, sink), head = framesOf(sink)?.[0]
  const over = it ? Math.min(...[...it.him, ...(s.fall ? [] : it.tops)].map((p) => shot.see(p)?.y ?? 9e3)) : 9e3
  if (!head || !e.on) return { eye: 0, nose: 0, over }
  const at = opened(HIGH, view.high, len(sub(e.on, e.at)), (e.soft ?? 0.34) + (e.softer ?? 0), !!e.near && !e.both, focus), deep = (x: number, y: number, z: number): number => { const p = [0, 1, 2].map((k) => head.o[k]! + head.x[k]! * x + head.y[k]! * y + head.z[k]! * z - e.at[k]!); return p[0]! * view.ahead[0] + p[1]! * view.ahead[1] + p[2]! * view.ahead[2] }
  return { eye: softly(at, Math.min(deep(0.55, 0, 0.36), deep(0.55, 0, -0.36))), nose: softly(at, deep(0.96, -0.1, 0)), over }
}
function rides(w: World, job: Job): Ridden {
  const { id, part, hour } = job, s: State = create(w, { seed: 1, ride: 'wheel', ...(part === undefined && { at: w.spots[id]! }) }), r = (s.game = game.begin(s, w, 0)) as Rules, ride = nameOf(job), out: Ridden = { looks: [], cuts: [] }
  const from = part === undefined ? 0 : (part * LONG) / PARTS, to = part === undefined ? 720 : ((part + 1) * LONG) / PARTS, drawn = covers(w, game)
  let was: { e: Eye; at: V3; side: number; who: string } | null = null, last = -9999, lands = -9999
  if (hour) r.hour = hour
  for (let t = 1; t <= to; t++) {
    const keys = game.input!(r, s, w, part !== undefined ? game.bot(r, s, w) : { drive: 1, lean: 0 })
    if (!game.holds!(r, s)) step(w, s, keys)
    game.step(r, s, w, keys)
    const wheel = s.ride as Wheel
    if (wheel.air > 6) lands = s.tick
    // The lens goes along from ten seconds before.
    if (t % 2 || t < from - 600) continue
    const e = eyeOf(w, s, SHAPE, false, (own) => game.eye!(r, s, w, own, SHAPE)), at = s.fall ? s.fall.him.at : s.ride.at, who = `${lentOf(s) || 'own'}${r.shot ? ` ${r.shot.kind}` : ''}`, a = sub(e.at, at), off = (-a[0] * Math.sin(s.ride.yaw) - a[2] * Math.cos(s.ride.yaw)) / (Math.hypot(a[0], a[2]) || 1), /** (Right before him or behind him it is on neither.) */ side = Math.abs(off) < 0.26 ? 0 : Math.sign(off)
    if (was && t > from) {
      const gone = len(sub(sub(e.at, was.e.at), sub(at, was.at)))
      if (gone > JUMP) {
        const [p, q] = [lens(was.e, HIGH * SHAPE, HIGH), lens(e, HIGH * SHAPE, HIGH)].map((l, i) => l.see(add(i ? at : was!.at, [0, 2, 0]))), x = (k: typeof p): number => (k ? k.x / HIGH / SHAPE : 9)
        out.cuts.push({ ride, tick: t, from: was.who, to: who, since: t - last, over: side * was.side < 0, moves: Math.abs(x(p) - x(q)), grows: p && q ? (p.far * Math.tan(was.e.wide / 2)) / (q.far * Math.tan(e.wide / 2)) : 0, air: s.tick - lands < CUT.lands && !s.fall, cause: s.fall ? 'falls' : s.held || s.hang ? 'held' : '' })
        last = t
      }
    }
    was = { e, at, side, who }
    if (t % EVERY || t <= from || r.first || r.title) continue
    const a_ = drawn(s, e, SHAPE, true), cut = a_.free?.cut ?? 0, fades = a_.fades ?? 0
    out.looks.push({ ride, tick: t, who, is: s.fall ? 'falls' : s.held || s.hang ? 'held' : 'rides', hid: a_.hid, by: a_.by, half: Math.max(cut, fades), of: cut > fades ? `cut ${a_.free!.of}` : `glass ${a_.pale}`, near: a_.near, what: a_.what, far: a_.free?.far ?? 9, close: a_.free?.what ?? '', ...sharp(w, s, e) })
  }
  return out
}

if (process.env.RIDER) {
  const w = buildNow(game.map)
  process.on('message', (n: number) => process.send!(rides(w, jobs[n]!)))
  process.send!('ready')
} else {
  const all: Ridden[] = []
  let next = 0
  await Promise.all(Array.from({ length: Math.max(1, Math.min(Number(process.env.MANY ?? 7), availableParallelism() - 1, jobs.length)) }, () => new Promise<void>((done) => {
    const p = spawn(process.execPath, [...process.execArgv, ...process.argv.slice(1)], { env: { ...process.env, RIDER: '1' }, stdio: ['ignore', 'inherit', 'inherit', 'ipc'] })
    p.on('message', (said: 'ready' | Ridden) => { if (said !== 'ready') all.push(said); if (next < jobs.length) p.send(next++); else p.kill() })
    p.on('close', () => done())
  })))
  if (all.length < jobs.length) console.log(`ONLY ${all.length} OF ${jobs.length} RIDES CAME BACK`)
  const looks = all.flatMap((r) => r.looks).sort((a, b) => a.ride.split(' ')[0]!.localeCompare(b.ride.split(' ')[0]!) || (a.ride.startsWith('film') ? a.tick - b.tick : a.ride.localeCompare(b.ride) || a.tick - b.tick)), cuts = all.flatMap((r) => r.cuts).sort((a, b) => a.ride.split(' ')[0]!.localeCompare(b.ride.split(' ')[0]!) || a.tick - b.tick)
  const pc = (l: readonly Look[], is: (q: Look) => boolean): string => `${((l.filter(is).length / Math.max(1, l.length)) * 100).toFixed(1)}%`.padStart(8)
  const tally = (l: readonly string[]): string => [...l.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]).slice(0, 24).map(([k, n]) => `${k.slice(0, 34)} ${n}`).join(' · ') || 'nothing'
  /** How many stretches of looks there are in which that is so, and how long the longest is, in seconds. */
  const runs = (l: readonly Look[], is: (q: Look) => boolean): { n: number; most: number } => { let [n, most, run] = [0, 0, 0], before: Look | null = null; for (const q of l) { run = is(q) ? (before && before.ride.split(' ')[0] === q.ride.split(' ')[0] && q.tick - before.tick === EVERY && run ? run + 1 : 1) : 0; if (run === LETS.looks + 1) n++; most = Math.max(most, run); before = q } return { n, most: (most * EVERY) / 60 } }
  console.log(`${''.padEnd(24)}looks   half there   hidden >${LETS.hid * 100}%   >${LETS.much * 100}%   longer than 0.3 s, most    something near takes >${LETS.near * 100}%   longer, most   within ${LETS.far} m of the lens`)
  const row = (title: string, l: readonly Look[]): void => { if (!l.length) return; const a = runs(l, (q) => q.hid > LETS.much), b = runs(l, (q) => q.near > LETS.near); console.log(`${title.padEnd(24)}${String(l.length).padStart(5)}   ${pc(l, (q) => q.half > 0.002)}     ${pc(l, (q) => q.hid > LETS.hid)}   ${pc(l, (q) => q.hid > LETS.much)}    ${String(a.n).padStart(4)} ${a.most.toFixed(1).padStart(5)} s                   ${pc(l, (q) => q.near > LETS.near)}       ${String(b.n).padStart(4)} ${b.most.toFixed(1).padStart(5)} s     ${pc(l, (q) => q.far < LETS.far)}`) }
  for (const kind of kinds) { const l = looks.filter((q) => q.ride.startsWith(kind)); row(kind, l); if (kind === 'rides') for (const id of [...new Set(l.map((q) => q.ride))]) row(`  ${id.slice(6)}`, l.filter((q) => q.ride === id)) }
  for (const who of [...new Set(looks.map((q) => q.who))].sort()) row(`    ${who}`, looks.filter((q) => q.who === who))
  console.log('\nhalf there:    ', tally(looks.filter((q) => q.half > 0.002).map((q) => q.of)), '\nhides him:     ', tally(looks.filter((q) => q.hid > LETS.hid).map((q) => q.by)), '\nfills it:      ', tally(looks.filter((q) => q.near > LETS.near).map((q) => q.what)), '\nat the lens:   ', tally(looks.filter((q) => q.far < LETS.far).map((q) => q.close)))
  console.log(`\nhis near eye is blurred by more than a point in ${pc(looks, (q) => q.eye > 1).trim()} of all looks, most ${Math.max(...looks.map((q) => q.eye)).toFixed(1)}; the tip of his nose in ${pc(looks, (q) => q.nose > 1).trim()}, most ${Math.max(...looks.map((q) => q.nose)).toFixed(1)}; less than 50 points are free over the topmost in ${pc(looks.filter((q) => q.is === 'rides'), (q) => q.over < 50).trim()} while he rides`)
  const bad = (c: Cut): string[] => [...(c.since < CUT.apart ? [`${(c.since / 60).toFixed(1)} s after another`] : []), ...(c.over && !c.cause ? ['to his other side'] : []), ...(c.moves > CUT.moves && !c.cause ? ['he jumps in the picture'] : []), ...(c.air ? ['before he has landed'] : [])]
  for (const kind of kinds) { const l = cuts.filter((c) => c.ride.startsWith(kind)), n = (is: (c: Cut) => boolean): number => l.filter(is).length; console.log(`\n${kind}: ${l.length} cuts; within 1.5 s of another ${n((c) => c.since < CUT.apart)}, to his other side ${n((c) => c.over && !c.cause)}, he jumps in the picture ${n((c) => c.moves > CUT.moves && !c.cause)}, before he has landed ${n((c) => c.air)}; none of these ${n((c) => !bad(c).length)}`) }
  if (v) {
    for (const c of cuts) console.log(`${c.ride.padEnd(26)}${String(c.tick).padStart(6)}  ${c.from.padEnd(16)} -> ${c.to.padEnd(16)} x${c.grows.toFixed(2)} moves ${c.moves.toFixed(2)} ${c.cause.padEnd(5)} ${bad(c).join(', ')}`)
    for (const q of looks) if (q.half > 0.002 || q.hid > LETS.hid || q.near > LETS.near || q.far < LETS.far) console.log(`${q.ride.padEnd(26)}${String(q.tick).padStart(6)} ${q.is.padEnd(6)}${q.who.padEnd(14)} ${q.half > 0.002 ? `HALF ${(q.half * 100).toFixed(1).padStart(4)} ${q.of.slice(0, 34)}` : ''} ${q.hid > LETS.hid ? `HID ${(q.hid * 100).toFixed(0)} ${q.by.slice(0, 30)}` : ''}   ${q.near > LETS.near ? `NEAR ${(q.near * 100).toFixed(0)} ${q.what.slice(0, 30)}` : ''} ${q.far < LETS.far ? `LENS ${q.far.toFixed(1)} ${q.close.slice(0, 30)}` : ''}`)
  }
  if (process.env.SAVE) writeFileSync(process.env.SAVE, JSON.stringify({ looks, cuts }))
}
