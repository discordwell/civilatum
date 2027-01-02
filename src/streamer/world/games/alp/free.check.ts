// tsx src/streamer/world/games/alp/free.check.ts [tour] [played] [bells] [hands] [v]     left out: the first three. SAVE=<folder>: all looks as JSON, to lay before and after beside each other.
// Is he free? The lens as it runs, twice a second and more often where something happens: how much of a circle of 0.8 wheels round his head lies behind something; how near the lens stands to anything there is, whether the painter leaves that out or not; and what the painter has cut off
// while the rest of it is still there, a stump. `tour`: the ride by itself, 264 s, seed 1, out of which the forty-four pictures are (n is tick 360 n). `played`: W held for eight seconds at four places that two art directors have marked (2027-01-01). `bells`: from two seconds before each of
// the twelve rings until two and a half after it. `hands`: the three hands of alp/three.ts from twelve places, twenty seconds each. In as many processes as the machine has room for; the first three take half a minute.
import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { FROM, HANDS, keptFor, PLACES, three } from '../../alp/three'
import { bellsOf, middleOf, TWELVE } from '../../alp/bells'
import { covers } from '../../film/covers'
import { buildNow } from '../../land/build'
import { lens } from '../../land/lens'
import { create, step } from '../../ride'
import { clearingOf, eyeOf } from '../../ride/eye'
import { lined } from '../../ride/level'
import { lentOf } from '../../ride/lent'
import { meetsFor } from '../../ride/sight'
import type { Eye, State, V3, Wheel, World } from '../../types'
import { game, type Rules } from '.'

const SHAPE = Number(process.env.SHAPE ?? 16 / 9), DEG = 180 / Math.PI, WHEEL = 2
/** So much of the circle round his head may be behind something, and so near the lens may stand, in metres: a wheel and a half. */
const LETS = { round: 0.02, near: 1.5 * WHEEL, cut: 0.01 } as const
const PLAYED = ['rocks.view', 'hens.in', 'wood.view', 'tree.view'] as const
interface Look { ride: string; tick: number; who: string; is: string; round: number; by: string; far: number; what: string; cut: number; of: string; out: boolean; x: number; /** Something thin runs on behind his head. */ line: boolean }
interface Ridden { looks: Look[]; /** Degrees a second and metres a second, thirty times in each. */ turns: number[]; goes: number[]; /** How often the lens went round to his other side within a second. */ over: string[]; /** How often it has set out for somewhere else, and in how many ticks. */ sets: number; ticks: number; /** How often it was somewhere else all at once. */ cuts: number }
type Job = { kind: 'tour' | 'played' | 'bells' | 'hands'; id: string; hand?: (typeof HANDS)[number]; seed: number }

const args = process.argv.slice(2), v = args.includes('v'), asks = (['tour', 'played', 'bells', 'hands'] as const).filter((k) => args.includes(k)), kinds = asks.length ? asks : (['tour', 'played', 'bells'] as const), of = args.find((a) => a.startsWith('of='))?.slice(3) ?? ''
const jobs: Job[] = [
  ...(['tour'] as const).map((kind): Job => ({ kind, id: 'start', seed: 1 })), ...TWELVE.map((id): Job => ({ kind: 'bells', id, seed: 1 })),
  ...PLAYED.map((id): Job => ({ kind: 'played', id, seed: 1 })), ...PLACES.flatMap((id, i) => HANDS.map((hand, k): Job => ({ kind: 'hands', id, hand, seed: i * 3 + k + 1 }))),
].filter((j) => (kinds as readonly string[]).includes(j.kind) && `${j.kind} ${j.id} ${j.hand ?? ''}`.includes(of))
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]

function rides(w: World, { kind, id, hand, seed }: Job): Ridden {
  const bell = kind === 'bells' ? bellsOf(w).find((a) => a.bell.id === id)!.bell : null, from = bell ? FROM[id]! : id
  const s: State = create(w, { seed, ride: 'wheel', ...(kind !== 'tour' && { at: w.spots[from]! }) }), r = (s.game = bell ? game.begin(s, w, 0, keptFor(id)) : game.begin(s, w, 0)) as Rules, his = hand ? three(hand, seed) : null, covered = covers(w, game)
  const out: Ridden = { looks: [], turns: [], goes: [], over: [], sets: 0, ticks: 0, cuts: 0 }, name = `${kind} ${id}${hand ? ` ${hand}` : ''}`, long = kind === 'tour' ? 264 : kind === 'played' ? 8 : kind === 'hands' ? 20 : 400
  let wants: unknown = null, was: { e: Eye; side: number } | null = null, rang = 0, turned = { tick: -999, side: 0 }
  for (let t = 1; t <= long * 60 && (!rang || s.tick < rang + 150); t++) {
    const keys = game.input!(r, s, w, kind === 'tour' || bell ? game.bot(r, s, w) : his ? his.keys(w, s, r, t - 1) : { drive: 1, lean: 0 })
    if (!game.holds!(r, s)) step(w, s, keys)
    game.step(r, s, w, keys)
    if (bell && !rang && r.bells.includes(id)) rang = s.tick
    // To the bell he rides unseen.
    if (t % 2 || (bell && !rang && Math.hypot(...sub(middleOf(s, bell), s.ride.at)) > 40)) continue
    const e = eyeOf(w, s, SHAPE, false, (own) => game.eye!(r, s, w, own, SHAPE)), d = sub(e.aim, e.at), ride = s.ride as Wheel, side = Math.sign(Math.cos(ride.yaw) * (e.at[2] - ride.at[2]) + Math.sin(ride.yaw) * (e.at[0] - ride.at[0]))
    if (was) {
      const q = sub(was.e.aim, was.e.at)
      out.turns.push(Math.acos(Math.min(1, (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / Math.hypot(...d) / Math.hypot(...q))) * DEG * 30)
      out.goes.push(Math.hypot(...sub(e.at, was.e.at)) * 30)
      if (out.goes.at(-1)! > 75) out.cuts++
      if (side !== was.side && !s.fall) { if (t - turned.tick < 120 && turned.side !== side) out.over.push(`${name} ${t}`); turned = { tick: t, side } }
    }
    was = { e, side }
    const to = clearingOf(s)?.to
    if (to !== wants) out.sets++, (wants = to)
    out.ticks += 2
    if (t % (kind === 'tour' ? 30 : 12)) continue
    const { free } = covered(s, e, SHAPE, true)
    if (!free) continue
    const { head: at, ...is } = free, p = lens(e, 1000 * SHAPE, 1000).see(at)
    out.looks.push({ ride: name, tick: bell ? s.tick : t, who: lentOf(s) || '-', is: s.fall ? 'falls' : s.hang ? 'hangs' : s.held ? 'held' : ride.air ? 'flies' : ride.trouble ? 'danger' : 'rides', ...is, out: !p || p.x < 40 || p.x > 1000 * SHAPE - 40 || p.y < 40 || p.y > 960, x: p ? p.x / 1000 / SHAPE : -1, line: !s.fall && !s.hang && lined(s, meetsFor(w, s), e.at) })
  }
  // Of a bell only what is from two seconds before it on.
  if (bell) { out.looks = out.looks.filter((q) => rang && q.tick > rang - 120).map((q) => ({ ...q, tick: q.tick - rang })); if (!rang) out.over.push(`${name} NEVER RANG`) }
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
  const looks = all.flatMap((r) => r.looks), pc = (l: readonly Look[], is: (q: Look) => boolean): string => `${((l.filter(is).length / Math.max(1, l.length)) * 100).toFixed(1)}%`.padStart(7)
  const head = (q: Look): boolean => q.round <= LETS.round && !q.out, near = (q: Look): boolean => q.far < LETS.near, stump = (q: Look): boolean => q.cut > LETS.cut
  console.log(`${''.padEnd(22)}looks  head free   lens within ${LETS.near} m   nearer than 1.5   something cut off   he out of it   a line behind his head`)
  const row = (title: string, l: readonly Look[]): void => { if (l.length) console.log(`${title.padEnd(22)}${String(l.length).padStart(5)}   ${pc(l, head)}          ${pc(l, near)}           ${pc(l, (q) => q.far < 1.5)}             ${pc(l, stump)}        ${pc(l, (q) => q.out)}          ${pc(l, (q) => q.line)}`) }
  for (const kind of kinds) { const l = looks.filter((q) => q.ride.startsWith(kind)); row(kind, l); if (kind !== 'tour') for (const id of [...new Set(l.map((q) => q.ride.split(' ')[1]!))]) row(`  ${id}`, l.filter((q) => q.ride.split(' ')[1] === id)) }
  const tour = looks.filter((q) => q.ride.startsWith('tour') && q.tick % 60 === 0)
  if (tour.length) { row('tour, one a second', tour); row('  the forty-four', tour.filter((q) => q.tick % 360 === 0)) }
  const tally = (l: readonly string[]): string => [...l.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]).slice(0, 18).map(([k, n]) => `${k.slice(0, 30)} ${n}`).join(' · ') || 'nothing'
  console.log('\nbefore his head:', tally(looks.filter((q) => q.round > LETS.round).map((q) => q.by)), '\nat the lens:    ', tally(looks.filter(near).map((q) => q.what)), '\ncut off:        ', tally(looks.filter(stump).map((q) => q.of)), '\nwhose lens:     ', tally(looks.filter((q) => !head(q) || near(q)).map((q) => q.who)))
  for (const [title, l] of [['turns, degrees a s', all.flatMap((r) => r.turns)], ['goes, metres a s', all.flatMap((r) => r.goes)]] as const) { const a = [...l].sort((p, q) => p - q), at = (u: number): string => (a[Math.min(a.length - 1, Math.floor(a.length * u))] ?? NaN).toFixed(1); console.log(`${title.padEnd(20)} 50% ${at(0.5)}   95% ${at(0.95)}   99% ${at(0.99)}   99.9% ${at(0.999)}`) }
  console.log(`sets out for another place ${((all.reduce((n, r) => n + r.sets, 0) / all.reduce((n, r) => n + r.ticks, 0)) * 3600).toFixed(1)} times a minute, on the tour ${all.filter((r) => r.looks[0]?.ride.startsWith('tour')).map((r) => ((r.sets / r.ticks) * 3600).toFixed(1)).join()}; cuts ${((all.reduce((n, r) => n + r.cuts, 0) / all.reduce((n, r) => n + r.ticks, 0)) * 3600).toFixed(1)} times a minute`)
  console.log('to his other side and back within two seconds:', all.flatMap((r) => r.over).join(' · ') || 'never')
  const tell = (q: Look): string => `${q.ride.padEnd(20)} ${String(q.tick).padStart(6)} ${q.is.padEnd(6)} ${q.who.padEnd(13)} ${head(q) ? '      free' : q.out ? 'NOT IN IT ' : `HID ${(q.round * 100).toFixed(0).padStart(3)} ${q.by.slice(0, 26)}`}   ${near(q) ? `AT THE LENS ${q.far.toFixed(1)} ${q.what.slice(0, 26)}` : ''}   ${q.line ? 'LINE' : ''}   ${stump(q) ? `CUT ${(q.cut * 100).toFixed(1)} ${q.of.slice(0, 26)}` : ''}`
  if (v) { console.log(''); for (const q of looks) if (!head(q) || near(q) || stump(q) || q.line) console.log(tell(q)) }
  if (process.env.SAVE) writeFileSync(process.env.SAVE, JSON.stringify(looks))
}
