// tsx src/streamer/world/games/alp/all.check.ts [tour] [played] [hands] [falls] [v] [of=<part of a name>]     left out: all four. SHAPE=0.46 a phone held upright.
// Is ALL of him in the picture: from the tips of the feelers of whoever sits on top down to where his cheese stands, as the painter draws him (film/figure.ts), five times a second? How much is free over, under and beside him, in points of a picture 900 high; how large he is; and after a fall
// where his eyes are and whether the whole of him, sitting, is in it. `tour`: the ride by itself, 400 s, seed 1. `played`: W held for 20 s from six places. `hands`: three hands from twelve places. `falls`: each kind of fall at six places. Less than a minute, in as many processes as there is room for.
import { spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'
import { Sink } from '../../../deadwatch/ending/mesh'
import { HANDS, PLACES, three } from '../../alp/three'
import { figureOf } from '../../film/figure'
import { buildNow } from '../../land/build'
import { lens } from '../../land/lens'
import { create, step } from '../../ride'
import { eyeOf } from '../../ride/eye'
import { beginFall } from '../../ride/fall'
import { lentOf } from '../../ride/lent'
import type { Fall, State, V3, World } from '../../types'
import { game, type Rules } from '.'

const SHAPE = Number(process.env.SHAPE ?? 16 / 9), HIGH = 900, WIDE = HIGH * SHAPE, EVERY = 12
/** So much is to be free over whoever sits highest, under his cheese, and to both sides of his face, in points; and so much of the height he takes at least, and for so many ticks he may be smaller. */
const FREE = { over: 54, under: 72, beside: 28 } as const, LEAST = 0.2, SMALL = 90
/** Where his eyes are when he sits there after a fall, from the top. */
const SITS = [0.5, 0.6] as const
interface Look { ride: string; tick: number; who: string; is: 'rides' | 'falls' | 'sits' | 'held'; over: number; under: number; left: number; right: number; high: number; eyes: number; small: number; top: 'him' | 'tops' }
type Job = { kind: 'tour' | 'played' | 'hands' | 'falls'; id: string; hand?: (typeof HANDS)[number]; fall?: Fall['kind']; seed: number }
const args = process.argv.slice(2), v = args.includes('v'), all_ = ['tour', 'played', 'hands', 'falls'] as const, asks = all_.filter((k) => args.includes(k)), kinds = asks.length ? asks : all_, of = args.find((a) => a.startsWith('of='))?.slice(3) ?? ''
const PLAYED = ['hens.in', 'hut.view', 'rocks.ice', 'rocks.view', 'wood.view', 'tree.view'] as const, FALLS: readonly Fall['kind'][] = ['tip', 'bonk', 'drop', 'thrown', 'squash', 'splash'], WHERE = ['yard.view', 'hens.trough', 'hens.in', 'meadow.view', 'rocks.view', 'brook.view'] as const
const jobs: Job[] = ([
  { kind: 'tour', id: 'start', seed: 1 }, ...PLAYED.map((id): Job => ({ kind: 'played', id, seed: 1 })), ...WHERE.flatMap((id, i) => FALLS.map((fall, k): Job => ({ kind: 'falls', id, fall, seed: i * 6 + k + 1 }))),
  ...PLACES.flatMap((id, i) => HANDS.map((hand, k): Job => ({ kind: 'hands', id, hand, seed: i * 3 + k + 1 }))),
] as Job[]).filter((j) => (kinds as readonly string[]).includes(j.kind) && `${j.kind} ${j.id} ${j.hand ?? j.fall ?? ''}`.includes(of))

function rides(w: World, { kind, id, hand, fall, seed }: Job): Look[] {
  const s: State = create(w, { seed, ride: 'wheel', ...(kind !== 'tour' && { at: w.spots[id]! }) }), r = (s.game = game.begin(s, w, 0)) as Rules, his = hand ? three(hand, seed) : null, out: Look[] = [], sinks = [new Sink(), new Sink()] as const
  const long = { tour: 400, played: 20, hands: 20, falls: 8 }[kind] * 60, name = `${kind} ${id}${hand ?? fall ? ` ${hand ?? fall}` : ''}`
  let small = 0
  for (let t = 1; t <= long; t++) {
    const keys = game.input!(r, s, w, kind === 'tour' ? game.bot(r, s, w) : his ? his.keys(w, s, r, t - 1) : kind === 'falls' ? { drive: t < 100 ? 1 : 0, lean: 0 } : { drive: 1, lean: 0 })
    if (!game.holds!(r, s)) step(w, s, keys)
    game.step(r, s, w, keys)
    if (fall && t === 100 && !s.fall) beginFall(w, s, fall)
    if (t % 2) continue
    const e = eyeOf(w, s, SHAPE, false, (own) => game.eye!(r, s, w, own, SHAPE))
    if (t % EVERY || r.first || r.title) continue
    const shot = lens(e, WIDE, HIGH), f = figureOf(w, s, shot, ...sinks)
    if (!f) continue
    const see = (l: readonly V3[]): { x: number; y: number }[] => l.map((p) => shot.see(p) ?? { x: -9e3, y: 9e3 }), him = see(f.him), /** In a fall his hats leave him, and it is he alone. */ tops = s.fall ? [] : see(f.tops), cheese = s.fall ? [] : see(f.cheese), body = [...him, ...tops, ...cheese]
    // (Of several thousand corners.)
    const least = (l: readonly { x: number; y: number }[], k: 'x' | 'y', sign: number): number => l.reduce((m, p) => Math.min(m, sign * p[k]), Infinity), top = least(body, 'y', 1), low = -least(body, 'y', -1), sits = !!s.fall && s.fall.still <= s.tick && s.tick < s.fall.up
    const high = (low - top) / HIGH
    small = !s.fall && high < LEAST ? small + EVERY : 0
    out.push({ ride: name, tick: t, who: `${lentOf(s) || 'own'}${r.shot ? ` ${r.shot.kind}` : ''}`, is: sits ? 'sits' : s.fall ? 'falls' : s.held || s.hang ? 'held' : 'rides', over: top, under: HIGH - low, left: least([...him, ...tops], 'x', 1), right: WIDE + least([...him, ...tops], 'x', -1), high, eyes: see([f.eyes])[0]!.y / HIGH, small, top: least(tops, 'y', 1) < least(him, 'y', 1) ? 'tops' : 'him' })
  }
  return out
}

if (process.env.RIDER) {
  const w = buildNow(game.map)
  process.on('message', (n: number) => process.send!(rides(w, jobs[n]!)))
  process.send!('ready')
} else {
  const looks: Look[] = []
  let next = 0, back = 0
  await Promise.all(Array.from({ length: Math.max(1, Math.min(Number(process.env.MANY ?? 7), availableParallelism() - 1, jobs.length)) }, () => new Promise<void>((done) => {
    const p = spawn(process.execPath, [...process.execArgv, ...process.argv.slice(1)], { env: { ...process.env, RIDER: '1' }, stdio: ['ignore', 'inherit', 'inherit', 'ipc'] })
    p.on('message', (said: 'ready' | Look[]) => { if (said !== 'ready') back++, looks.push(...said); if (next < jobs.length) p.send(next++); else p.kill() })
    p.on('close', () => done())
  })))
  if (back < jobs.length) console.log(`ONLY ${back} OF ${jobs.length} RIDES CAME BACK`)
  const is: Readonly<Record<string, (q: Look) => boolean>> = {
    'cut above': (q: Look) => q.over < 0, 'cut below': (q: Look) => q.under < 0, 'cut aside': (q: Look) => q.left < 0 || q.right < 0, [`under ${FREE.over} above`]: (q: Look) => q.over < FREE.over, [`under ${FREE.under} below`]: (q: Look) => q.under < FREE.under,
    [`under ${FREE.beside} aside`]: (q: Look) => q.left < FREE.beside || q.right < FREE.beside, 'small too long': (q: Look) => q.small > SMALL,
  }, names = Object.keys(is), pc = (l: readonly Look[], f: (q: Look) => boolean): string => `${((l.filter(f).length / Math.max(1, l.length)) * 100).toFixed(1)}%`
  const row = (title: string, l: readonly Look[]): void => { if (l.length) console.log(`${title.slice(0, 30).padEnd(31)}${String(l.length).padStart(5)}${names.map((n) => pc(l, is[n]!).padStart(16)).join('')}`) }
  console.log(`${''.padEnd(31)}looks${names.map((n) => n.padStart(16)).join('')}`)
  for (const kind of kinds) for (const how of ['rides', 'held', 'falls', 'sits'] as const) row(`${kind}, ${how}`, looks.filter((q) => q.ride.startsWith(kind) && q.is === how))
  console.log('')
  const upright = looks.filter((q) => q.is !== 'falls' && q.is !== 'sits')
  for (const who of [...new Set(upright.map((q) => q.who))].sort()) row(`  ${who}`, upright.filter((q) => q.who === who))
  // Of each fall the last look at him before he gets up.
  const ends = [...new Set(looks.filter((q) => q.is === 'sits').map((q) => q.ride))].filter((n) => !n.startsWith('tour')).map((n) => looks.filter((q) => q.ride === n && q.is === 'sits').at(-1)!)
  if (ends.length) console.log(`\nhe sits: of ${ends.length} falls all of him is in the last picture of ${ends.filter((q) => q.over >= 0 && q.under >= 0 && q.left >= 0 && q.right >= 0).length}, with room under him in ${ends.filter((q) => q.under >= FREE.under).length}; his eyes at ${SITS.map((k) => k * 100).join(' to ')} % of the height in ${ends.filter((q) => q.eyes >= SITS[0] && q.eyes <= SITS[1]).length}; middle ${(ends.map((q) => q.eyes).sort((a, b) => a - b)[ends.length >> 1]! * 100).toFixed(0)}`)
  const tell = (q: Look): string => `${q.ride.padEnd(26)}${String(q.tick).padStart(6)} ${q.is.padEnd(6)}${q.who.padEnd(18)} over ${q.over.toFixed(0).padStart(5)} (${q.top}) under ${q.under.toFixed(0).padStart(5)} beside ${Math.min(q.left, q.right).toFixed(0).padStart(5)}  high ${(q.high * 100).toFixed(0).padStart(3)}  eyes ${(q.eyes * 100).toFixed(0).padStart(3)}`
  if (v) { console.log(''); for (const q of looks.sort((a, b) => a.ride.localeCompare(b.ride) || a.tick - b.tick)) if ((q.is !== 'falls' && names.some((n) => is[n]!(q))) || (q.is === 'sits' && ends.includes(q))) console.log(tell(q)) }
}
