// tsx src/streamer/world/games/alp/frame.check.ts [seconds=40] [v] [of=<part of a place's name, or tour>] [hand=w]     SHAPE=0.46 a phone held upright. SAVE=<folder>: the looks that are out, as JSON, to lay before and after beside each other.
// Where he stands in the picture on the alp, twice a second: his eyes, where his wheel touches the ground, his middle, how large he is from his helmet to the ground, along him, as a part of the height, and how much room is under it; how far down the lens looks and how it leans; and how
// much of the picture the largest thing beside him takes that is nearer than he is. Three hands from twelve places (alp/three.ts), and the ride by itself out of which the forty-four pictures are taken (picture n is tick 360 n, seed 1). And thirty times a second how fast it turns.
// It rides in as many processes as the machine has room for (at most MANY=7), and takes less than a minute.
import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { add, atIn, dot, mul, Sink, sub, unit } from '../../../deadwatch/ending/mesh'
import { PLACES, HANDS, three } from '../../alp/three'
import { covers } from '../../film/covers'
import { hero } from '../../hero'
import { framesOf } from '../../hero/bones'
import { buildNow } from '../../land/build'
import { lens } from '../../land/lens'
import { create, step } from '../../ride'
import { eyeOf } from '../../ride/eye'
import { composedFor, GIVE } from '../../ride/compose'
import { lentOf } from '../../ride/lent'
import type { Eye, State, V3, Wheel, World } from '../../types'
import { pilots } from './shots'
import { game, type Rules } from '.'

const args = process.argv.slice(2), opt = (k: string): string => args.find((a) => a.startsWith(`${k}=`))?.slice(k.length + 1) ?? '', seconds = Number(args.find((a) => /^\d+$/.test(a)) ?? 40), v = args.includes('v')
const SHAPE = Number(process.env.SHAPE ?? 16 / 9), DEG = 180 / Math.PI

/** One look. Parts of the picture, from its top and from its left. `is`: what he is about: rides, flies, near tipping over; or somebody else has him or the lens. */
interface Look { ride: string; tick: number; is: 'rides' | 'flies' | 'danger' | 'falls' | 'taken'; who: string; eyes: number; sole: number; mid: number; high: number; down: number; leans: number; near: number; what: string; hid: number; by: string; tall: number; grade: number; at: V3; turned: boolean }
interface Ridden { looks: Look[]; turns: number[]; zooms: number[]; slides: number[]; /** Where it went too fast; and how often it turned one way and, within three quarters of a second, back. */ fast: string[]; back: number }

function rides(w: World, id: string, hand: (typeof HANDS)[number] | 'tour', long: number, seed: number): Ridden {
  const s: State = create(w, { seed, ride: 'wheel', ...(hand !== 'tour' && { at: w.spots[id]! }) }), r = (s.game = game.begin(s, w, 0)) as Rules, his = hand === 'tour' ? null : three(hand, seed), covered = covers(w, game), sink = new Sink()
  const out: Ridden = { looks: [], turns: [], zooms: [], slides: [], fast: [], back: 0 }
  let told = -99, swung = { way: 0, tick: -99 }
  let was: { e: Eye; x: number; y: number } | null = null
  for (let t = 1; t <= long * 60; t++) {
    const i = game.input!(r, s, w, his ? his.keys(w, s, r, t - 1) : game.bot(r, s, w))
    // The lens of whoever plays, and not the film (shots.ts).
    pilots.delete(s)
    if (!game.holds!(r, s)) step(w, s, i)
    game.step(r, s, w, i)
    if (t % 2) continue
    const e = eyeOf(w, s, SHAPE, false, (own) => game.eye!(r, s, w, own, SHAPE)), shot = lens(e, 1000 * SHAPE, 1000), d = sub(e.aim, e.at), ride = s.ride as Wheel, who = lentOf(s)
    const taken = !!s.held || !!s.hang || !!s.rail || !!r.first || who === 'game' || !!e.both, is = s.fall ? 'falls' : taken ? 'taken' : ride.air > 3 ? 'flies' : ride.trouble ? 'danger' : 'rides'
    const mid = shot.see(s.fall?.him.at ?? add(ride.at, mul(ride.up, 1.9))), now = mid && { e, x: mid.x / 1000, y: mid.y / 1000 }
    if (was && now && !s.held && !s.fall) {
      out.turns.push(Math.acos(Math.min(1, dot(unit(d), unit(sub(was.e.aim, was.e.at))))) * DEG * 30)
      const way = Math.sign((d[2] * (was.e.aim[0] - was.e.at[0]) - d[0] * (was.e.aim[2] - was.e.at[2])))
      if (out.turns.at(-1)! > 40) { if (way !== swung.way && t - swung.tick < 45) out.back++; swung = { way, tick: t } }
      out.zooms.push(Math.abs(e.wide - was.e.wide) * DEG * 30)
      out.slides.push(Math.hypot(now.x - was.x, now.y - was.y) * 30)
      if ((out.turns.at(-1)! > 125 || out.zooms.at(-1)! > 60) && t - told > 30) { told = t; out.fast.push(`${id} ${hand} ${t}: turns ${out.turns.at(-1)!.toFixed(0)} opens ${out.zooms.at(-1)!.toFixed(0)} ${is} ${who}`) }
    }
    was = now
    if (t % 30) continue
    sink.clear()
    hero(sink, s, w, shot)
    const f = framesOf(sink), foot = shot.see(s.fall ? add(s.fall.him.at, [0, -0.6, 0]) : ride.at)
    if (!f || !foot || !mid) continue
    const [a, b] = [-1, 1].map((k) => shot.see(atIn(f[0]!, [0.49, 0, k * 0.36]))), top = shot.see(add(f[1]!.o, [0, 0.5, 0]))
    if (!a || !b || !top) continue
    const c = covered(s, e, SHAPE), n = unit([-d[2], 0, d[0]]), eyes = (a.y + b.y) / 2000
    out.looks.push({
      ride: `${id} ${hand}`, tick: t, is, who: who || '-', eyes, sole: foot.y / 1000, mid: (mid.x / 1000 + (a.x + b.x) / 2000) / 2 / SHAPE, high: Math.hypot(foot.x - top.x, foot.y - top.y) / 1000, down: -Math.atan2(d[1], Math.hypot(d[0], d[2])) * DEG,
      leans: Math.asin(Math.max(-1, Math.min(1, dot(n, e.up) / Math.hypot(...e.up)))) * DEG, near: c.near, what: c.what, hid: c.hid, by: c.by, tall: s.load?.tall ?? 0,
      grade: Math.atan((ride.up[0] * Math.cos(ride.yaw) - ride.up[2] * Math.sin(ride.yaw)) / -Math.max(0.3, ride.up[1])) * DEG, at: ride.at.map(Math.round) as unknown as V3, turned: Math.cos(ride.yaw) * n[0] - Math.sin(ride.yaw) * n[2] < 0,
    })
  }
  return out
}

const jobs: [string, (typeof HANDS)[number] | 'tour', number][] = [['start', 'tour', 264], ...PLACES.flatMap((p) => HANDS.map((h): [string, (typeof HANDS)[number], number] => [p, h, seconds]))]
const mine = jobs.filter(([id, hand]) => `${id} ${hand}`.includes(opt('of')) && (!opt('hand') || hand === opt('hand')))
if (process.env.RIDER) {
  const w = buildNow(game.map)
  process.on('message', (n: number) => { const [id, hand, long] = mine[n]!; process.send!(rides(w, id, hand, long, hand === 'tour' ? 1 : jobs.indexOf(mine[n]!) + 1)) })
  process.send!('ready')
} else {
  // Whoever is free takes the next one; the long one goes first.
  const all: Ridden[] = []
  let next = 0
  await Promise.all(Array.from({ length: Math.max(1, Math.min(Number(process.env.MANY ?? 7), availableParallelism() - 1, mine.length)) }, () => new Promise<void>((done) => {
    const p = spawn(process.execPath, [...process.execArgv, ...process.argv.slice(1)], { env: { ...process.env, RIDER: '1' }, stdio: ['ignore', 'inherit', 'inherit', 'ipc'] })
    p.on('message', (said: 'ready' | Ridden) => { if (said !== 'ready') all.push(said); if (next < mine.length) p.send(next++); else p.kill() })
    p.on('close', () => done())
  })))
  if (all.length < mine.length) console.log(`ONLY ${all.length} OF ${mine.length} RIDES CAME BACK`)
  const looks = all.flatMap((r) => r.looks), pc = (n: number, of: number): string => `${((n / Math.max(1, of)) * 100).toFixed(1)}%`.padStart(6), at = (l: readonly number[], u: number): number => l[Math.min(l.length - 1, Math.floor(l.length * u))] ?? NaN
  const C = composedFor(SHAPE)
  const within = (k: number, [low, high]: readonly [number, number], give = GIVE): boolean => k >= low - give && k <= high + give
  /** Left of the middle, or as far right of it. */
  const side = (q: Look): number => (q.mid > 0.5 ? 1 - q.mid : q.mid)
  const good = {
    eyes: (q: Look) => within(q.eyes, C.eyes), sole: (q: Look) => within(q.sole, C.sole), middle: (q: Look) => within(side(q), C.mid), height: (q: Look) => within(q.high, [C.high[0], q.is === 'rides' ? C.high[1] : C.react]),
    'room under': (q: Look) => 1 - q.sole >= C.under, down: (q: Look) => q.down <= C.down + 0.5, lean: (q: Look) => Math.abs(q.leans) <= C.leans + 0.1,
  }, names = Object.keys(good) as (keyof typeof good)[], whole = (q: Look): boolean => names.every((k) => good[k](q))
  const table = (title: string, rows: readonly (readonly [string, readonly Look[]])[]): void => {
    console.log(`\n${title.padEnd(22)}looks  ${names.map((n) => n.padStart(10)).join('')}       all   beside>5% >10%  hid>5%`)
    for (const [id, l] of rows) if (l.length) console.log(`${id.padEnd(22)}${String(l.length).padStart(5)}  ${names.map((n) => pc(l.filter(good[n]).length, l.length).padStart(10)).join('')}    ${pc(l.filter(whole).length, l.length)}   ${pc(l.filter((q) => q.near > 0.05).length, l.length)} ${pc(l.filter((q) => q.near > 0.1).length, l.length)}  ${pc(l.filter((q) => q.hid > 0.05).length, l.length)}`)
  }
  const ordinary = looks.filter((q) => q.is === 'rides'), own = ordinary.filter((q) => q.who === '-')
  table(`within, give or take ${GIVE * 100}`, [['riding', ordinary], ['  his own lens', own], ['  a place\'s lens', ordinary.filter((q) => q.who !== '-')], ['  uphill over 5', own.filter((q) => q.grade > 5)], ['  downhill over 5', own.filter((q) => q.grade < -5)], ['  somebody on him', own.filter((q) => q.tall > 0)], ['near tipping', looks.filter((q) => q.is === 'danger')], ['in the air', looks.filter((q) => q.is === 'flies')], ['falls', looks.filter((q) => q.is === 'falls')], ['somebody has him', looks.filter((q) => q.is === 'taken')]])
  table('by place', [...new Set(ordinary.map((q) => q.ride.split(' ')[0]!))].map((p) => [p, ordinary.filter((q) => q.ride.startsWith(p))] as const))
  const spread = (title: string, pick: (q: Look) => number, l = own): void => { const a = l.map(pick).sort((p, q) => p - q); console.log(`${title.padEnd(22)}${[0.01, 0.05, 0.25, 0.5, 0.75, 0.95, 0.99].map((u) => at(a, u).toFixed(a.some((k) => Math.abs(k) > 3) ? 1 : 3).padStart(8)).join('')}`) }
  console.log(`\n${'his own lens, riding'.padEnd(22)}${['1%', '5%', '25%', '50%', '75%', '95%', '99%'].map((h) => h.padStart(8)).join('')}`)
  spread('eyes', (q) => q.eyes), spread('sole', (q) => q.sole), spread('middle', side), spread('helmet to ground', (q) => q.high), spread('down, degrees', (q) => q.down), spread('leans, degrees', (q) => Math.abs(q.leans)), spread('beside him, near', (q) => q.near)
  for (const [title, l] of [['turns, degrees a s', all.flatMap((r) => r.turns)], ['opens, degrees a s', all.flatMap((r) => r.zooms)], ['he slides, heights a s', all.flatMap((r) => r.slides)]] as const) { const a = [...l].sort((p, q) => p - q); console.log(`${title.padEnd(23)}50% ${at(a, 0.5).toFixed(2)}   95% ${at(a, 0.95).toFixed(2)}   99% ${at(a, 0.99).toFixed(2)}   99.9% ${at(a, 0.999).toFixed(2)}   most ${at(a, 1).toFixed(2)}`) }
  console.log(`turns back at once       ${((all.reduce((n, r) => n + r.back, 0) / all.reduce((n, r) => n + r.turns.length, 0)) * 1800).toFixed(1)} times a minute`)
  console.log('too fast at', all.flatMap((r) => r.fast).join(' · ') || 'nothing')
  const tally = (l: readonly string[]): string => [...l.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]).slice(0, 16).map(([k, n]) => `${k.slice(0, 40)} ${n}`).join(' · ')
  console.log('\nbeside him, over 5%:', tally(ordinary.filter((q) => q.near > 0.05).map((q) => q.what)))
  console.log('he is covered by:   ', tally(ordinary.filter((q) => q.hid > 0.05).map((q) => q.by)))
  console.log('out, with the lens: ', tally(ordinary.filter((q) => !whole(q)).map((q) => q.who)))
  const tell = (q: Look): string => `${q.ride.padEnd(18)} ${String(q.tick).padStart(6)} ${q.is.padEnd(6)} ${q.who.padEnd(13)} eyes ${(q.eyes * 100).toFixed(0).padStart(3)} sole ${(q.sole * 100).toFixed(0).padStart(3)} mid ${(q.mid * 100).toFixed(0).padStart(3)} high ${(q.high * 100).toFixed(0).padStart(3)} down ${q.down.toFixed(1).padStart(5)} leans ${q.leans.toFixed(1).padStart(5)} grade ${q.grade.toFixed(0).padStart(3)} near ${(q.near * 100).toFixed(0).padStart(2)} ${q.near > 0.05 ? q.what.slice(0, 30) : ''} ${q.hid > 0.05 ? `hid ${(q.hid * 100).toFixed(0)} ${q.by.slice(0, 24)}` : ''} at ${q.at}${names.filter((n) => !good[n](q)).map((n) => ` !${n}`).join('')}`
  const tour = looks.filter((q) => q.ride === 'start tour' && q.tick % 360 === 0)
  if (tour.length) { console.log('\nthe pictures of the tour'); for (const q of tour) console.log(String(q.tick / 360).padStart(3), tell(q)) }
  if (v) { console.log('\nout, while he rides'); for (const q of ordinary) if (!whole(q) || q.near > 0.08) console.log(tell(q)) }
  if (process.env.SAVE) writeFileSync(process.env.SAVE, JSON.stringify(looks))
}
