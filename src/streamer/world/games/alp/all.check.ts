// tsx src/streamer/world/games/alp/all.check.ts [tour] [played] [hands] [falls] [v] [of=<part of a name>]     left out: all four. SHAPE=0.46 a phone held upright.
// Is ALL of him in the picture: from the tips of the feelers of whoever sits on top down to where his cheese stands, as the painter draws him (film/figure.ts), five times a second? How much is free over, under and beside him, in points of a picture 900 high; how large he is; and after a fall
// where his eyes are and whether the whole of him, sitting, is in it. And as two art directors asked it of every picture (2027-01-02): does one see an eye of his, has he turned his face to the lens, is his wheel more than its tread, and is his outline free, or does something with a hard edge run
// through a box round his head and his hats (film/outline.ts)? `tour`: the ride by itself from the cellar to the next morning, 605 s, seed 1, in PARTS; of it also sixty-six pictures, as the art directors get them (n is tick 550 n), and the minutes from 40 to 58 of those. `played`: W held for 20 s in the twelve rides they look at, at their hour. `hands`: three hands from twelve places. `falls`: each kind of
// fall at six places. About a minute, in as many processes as there is room for.
import { spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'
import { add, Sink } from '../../../deadwatch/ending/mesh'
import { HANDS, PLACES, three } from '../../alp/three'
import { figureOf } from '../../film/figure'
import { outlines } from '../../film/outline'
import { framesOf } from '../../hero/bones'
import { faceOf } from '../../hero/seen'
import { buildNow } from '../../land/build'
import { lens } from '../../land/lens'
import { create, step } from '../../ride'
import { eyeOf } from '../../ride/eye'
import { beginFall } from '../../ride/fall'
import { lentOf } from '../../ride/lent'
import { cheeseOf } from '../../ride/skid'
import { wrap } from '../../ride/tuning'
import type { Fall, State, V3, World } from '../../types'
import { game, type Rules } from '.'

const SHAPE = Number(process.env.SHAPE ?? 16 / 9), HIGH = 900, WIDE = HIGH * SHAPE, EVERY = 12
/** So much is to be free over whoever sits highest, under his cheese, and to both sides of his face, in points; and so much of the height he takes at least, and for so many ticks he may be smaller. */
const FREE = { over: 54, under: 72, beside: 28 } as const, LEAST = 0.2, SMALL = 90
/** So much of an eye has to be seen; so far his nose may point past the lens, and so near to the way he rolls it may stand, in degrees; so long an edge through the box round his head is none yet, as a part of the way across it; and for so many ticks he may be turned away. */
const FACE = { eye: 0.5, nose: 75, tread: 25, edge: 0.3, away: 48 } as const, DEG = 180 / Math.PI
/** Where his eyes are when he sits there after a fall, from the top. */
const SITS = [0.5, 0.6] as const
interface Look { ride: string; tick: number; who: string; is: 'rides' | 'falls' | 'sits' | 'held'; over: number; under: number; left: number; right: number; high: number; eyes: number; small: number; top: 'him' | 'tops'; /** How much of the eye one sees best, 0 to 1; how far his nose points past the lens and how far beside the way he rolls that stands, in degrees; for so many ticks he has been turned away; how long the edges round his head are, and whose. */ eye: number; nose: number; tread: number; away: number; edge: number; what: string; /** In a fall: how much is free over his helmet, wherever that is, and whether his cheese is in the picture, to its middle. */ lid: number; cheese: boolean }
type Job = { kind: 'tour' | 'played' | 'hands' | 'falls'; id: string; /** Which part of the long ride it looks at, and the hour of a short one. */ part?: number; hour?: number; hand?: (typeof HANDS)[number]; fall?: Fall['kind']; seed: number }
const args = process.argv.slice(2), v = args.includes('v'), all_ = ['tour', 'played', 'hands', 'falls'] as const, asks = all_.filter((k) => args.includes(k)), kinds = asks.length ? asks : all_, of = args.find((a) => a.startsWith('of='))?.slice(3) ?? ''
const PARTS = 8, LONG = 66 * 550, PLAYED = [['yard.view', 0], ['brook.view', 0], ['edge.view', 0], ['wood.view', 0], ['garden.gate', 0.35], ['meadow.view', 0.35], ['rocks.ice', 0.35], ['hens.in', 0.35], ['rocks.view', 0.58], ['tree.view', 0.58], ['hut.view', 0.7], ['edge.view', 0.7]] as const, FALLS: readonly Fall['kind'][] = ['tip', 'bonk', 'drop', 'thrown', 'squash', 'splash'], WHERE = ['yard.view', 'hens.trough', 'hens.in', 'meadow.view', 'rocks.view', 'brook.view'] as const
const jobs: Job[] = ([
  ...Array.from({ length: PARTS }, (_, part): Job => ({ kind: 'tour', id: 'start', part, seed: 1 })), ...PLAYED.map(([id, hour]): Job => ({ kind: 'played', id, hour, seed: 1 })), ...WHERE.flatMap((id, i) => FALLS.map((fall, k): Job => ({ kind: 'falls', id, fall, seed: i * 6 + k + 1 }))),
  ...PLACES.flatMap((id, i) => HANDS.map((hand, k): Job => ({ kind: 'hands', id, hand, seed: i * 3 + k + 1 }))),
] as Job[]).filter((j) => (kinds as readonly string[]).includes(j.kind) && `${j.kind} ${j.id} ${j.hand ?? j.fall ?? ''}`.includes(of))

function rides(w: World, { kind, id, hand, fall, seed, part = 0, hour }: Job): Look[] {
  const s: State = create(w, { seed, ride: 'wheel', ...(kind !== 'tour' && { at: w.spots[id]! }) }), r = (s.game = game.begin(s, w, 0)) as Rules, his = hand ? three(hand, seed) : null, out: Look[] = [], sinks = [new Sink(), new Sink()] as const, free = outlines(w)
  const long = kind === 'tour' ? ((part + 1) * LONG) / PARTS : { played: 20, hands: 20, falls: 8 }[kind] * 60, name = `${kind} ${id}${hour ? ` at ${hour}` : ''}${hand ?? fall ? ` ${hand ?? fall}` : ''}`
  // Of its own part of the long ride it looks at all, and from ten seconds before that on the lens goes along.
  const from = (part * LONG) / PARTS
  let small = 0, away = 0
  if (hour) r.hour = hour
  for (let t = 1; t <= long; t++) {
    const keys = game.input!(r, s, w, kind === 'tour' ? game.bot(r, s, w) : his ? his.keys(w, s, r, t - 1) : kind === 'falls' ? { drive: t < 100 ? 1 : 0, lean: 0 } : { drive: 1, lean: 0 })
    if (!game.holds!(r, s)) step(w, s, keys)
    game.step(r, s, w, keys)
    if (fall && t === 100 && !s.fall) beginFall(w, s, fall)
    if (t % 2 || t < from - 600) continue
    const e = eyeOf(w, s, SHAPE, false, (own) => game.eye!(r, s, w, own, SHAPE))
    if ((t % EVERY && (kind !== 'tour' || t % 550)) || t <= from || r.first || r.title) continue
    const shot = lens(e, WIDE, HIGH), f = figureOf(w, s, shot, ...sinks)
    if (!f) continue
    const see = (l: readonly V3[]): { x: number; y: number }[] => l.map((p) => shot.see(p) ?? { x: -9e3, y: 9e3 }), him = see(f.him), /** In a fall his hats leave him, and it is he alone. */ tops = s.fall ? [] : see(f.tops), tops_ = s.fall ? [] : f.tops, cheese = s.fall ? [] : see(f.cheese), body = [...him, ...tops, ...cheese]
    // (Of several thousand corners.)
    const least = (l: readonly { x: number; y: number }[], k: 'x' | 'y', sign: number): number => l.reduce((m, p) => Math.min(m, sign * p[k]), Infinity), top = least(body, 'y', 1), low = -least(body, 'y', -1), sits = !!s.fall && s.fall.still <= s.tick && s.tick < s.fall.up
    const high = (low - top) / HIGH
    small = !s.fall && high < LEAST ? small + EVERY : 0
    const bones = framesOf(sinks[0])!, face = faceOf(bones, e.at), nose = Math.acos(Math.max(-1, Math.min(1, face.to))) * DEG, beside = Math.abs(wrap(Math.atan2(s.ride.at[2] - e.at[2], e.at[0] - s.ride.at[0]) - s.ride.yaw)) * DEG, edge = free(s, e, SHAPE, sinks[0], tops_)
    const it = s.fall ? cheeseOf(s, s.fall).at : s.ride.at
    away = nose > FACE.nose ? away + EVERY : 0
    out.push({ ride: name, tick: t, who: `${lentOf(s) || 'own'}${r.shot ? ` ${r.shot.kind}` : ''}`, is: sits ? 'sits' : s.fall ? 'falls' : s.held || s.hang ? 'held' : 'rides', over: top, under: HIGH - low, left: least([...him, ...tops], 'x', 1), right: WIDE + least([...him, ...tops], 'x', -1), high, eyes: see([f.eyes])[0]!.y / HIGH, small, top: least(tops, 'y', 1) < least(him, 'y', 1) ? 'tops' : 'him', eye: Math.max(...face.eyes), nose, tread: s.fall ? 90 : Math.min(beside, 180 - beside), away, edge: edge?.long ?? 0, what: edge?.what ?? '', lid: see([add(bones[1]!.o, [0, 0.55, 0])])[0]!.y, cheese: see([it])[0]!.x > 0 && see([it])[0]!.x < WIDE && see([it])[0]!.y > 0 && see([it])[0]!.y < HIGH })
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
  }, sees: Readonly<Record<string, (q: Look) => boolean>> = {
    'an eye': (q) => q.eye >= FACE.eye, 'turned away': (q) => q.nose > FACE.nose, 'for long': (q) => q.away > FACE.away, 'on the tread': (q) => q.tread < FACE.tread, 'an edge there': (q) => q.edge > FACE.edge, 'an eye, and free': (q) => q.eye >= FACE.eye && q.edge <= FACE.edge,
  }, names = Object.keys(is), faces = Object.keys(sees), pc = (l: readonly Look[], f: (q: Look) => boolean): string => `${((l.filter(f).length / Math.max(1, l.length)) * 100).toFixed(1)}%`
  const row = (title: string, l: readonly Look[]): void => { if (l.length) console.log(`${title.slice(0, 30).padEnd(31)}${String(l.length).padStart(5)}${names.map((n) => pc(l, is[n]!).padStart(16)).join('')}`) }
  console.log(`${''.padEnd(31)}looks${names.map((n) => n.padStart(16)).join('')}`)
  for (const kind of kinds) for (const how of ['rides', 'held', 'falls', 'sits'] as const) row(`${kind}, ${how}`, looks.filter((q) => q.ride.startsWith(kind) && q.is === how))
  console.log('')
  const upright = looks.filter((q) => q.is !== 'falls' && q.is !== 'sits')
  for (const who of [...new Set(upright.map((q) => q.who))].sort()) row(`  ${who}`, upright.filter((q) => q.who === who))
  const tell_ = (title: string, l: readonly Look[]): void => { if (l.length) console.log(`${title.slice(0, 30).padEnd(31)}${String(l.length).padStart(5)}${faces.map((n) => pc(l, sees[n]!).padStart(18)).join('')}`) }
  console.log(`\n${''.padEnd(31)}looks${faces.map((n) => n.padStart(18)).join('')}`)
  const film = looks.filter((q) => q.ride.startsWith('tour'))
  tell_('the sixty-six', film.filter((q) => q.tick % 550 === 0))
  tell_('from 40 to 58 of them', film.filter((q) => q.tick >= 40 * 550 && q.tick <= 58 * 550))
  for (const kind of kinds) { const l = looks.filter((q) => q.ride.startsWith(kind)); tell_(kind, l); for (const how of ['rides', 'held', 'falls', 'sits'] as const) tell_(`  ${how}`, l.filter((q) => q.is === how)) }
  for (const id of [...new Set(looks.filter((q) => q.ride.startsWith('played')).map((q) => q.ride))]) tell_(`  ${id.slice(7)}`, looks.filter((q) => q.ride === id))
  for (const who of [...new Set(upright.map((q) => q.who))].sort()) tell_(`  ${who}`, upright.filter((q) => q.who === who))
  console.log('edges round his head:', [...looks.filter(sees['an edge there']!).reduce((m, q) => m.set(q.what, (m.get(q.what) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]).slice(0, 24).map(([k, n]) => `${k} ${n}`).join(' · '))
  const all = looks.filter((q) => q.is === 'falls' || q.is === 'sits')
  if (all.length) console.log(`\nof ${all.length} looks at a fall: his helmet is cut off in ${pc(all, (q) => q.lid < 0)}, his cheese is out of it in ${pc(all, (q) => !q.cheese)}`)
  // Of each fall the last look at him before he gets up.
  const ends = [...new Set(looks.filter((q) => q.is === 'sits').map((q) => q.ride))].filter((n) => !n.startsWith('tour')).map((n) => looks.filter((q) => q.ride === n && q.is === 'sits').at(-1)!)
  if (ends.length) console.log(`\nhe sits: of ${ends.length} falls all of him is in the last picture of ${ends.filter((q) => q.over >= 0 && q.under >= 0 && q.left >= 0 && q.right >= 0).length}, with room under him in ${ends.filter((q) => q.under >= FREE.under).length}; his eyes at ${SITS.map((k) => k * 100).join(' to ')} % of the height in ${ends.filter((q) => q.eyes >= SITS[0] && q.eyes <= SITS[1]).length}; middle ${(ends.map((q) => q.eyes).sort((a, b) => a - b)[ends.length >> 1]! * 100).toFixed(0)}`)
  const tell = (q: Look): string => `${q.ride.padEnd(26)}${String(q.tick).padStart(6)} ${q.is.padEnd(6)}${q.who.padEnd(18)} over ${q.over.toFixed(0).padStart(5)} (${q.top}) under ${q.under.toFixed(0).padStart(5)} beside ${Math.min(q.left, q.right).toFixed(0).padStart(5)}  high ${(q.high * 100).toFixed(0).padStart(3)}  eyes ${(q.eyes * 100).toFixed(0).padStart(3)}  eye ${q.eye.toFixed(1)} nose ${q.nose.toFixed(0).padStart(3)} tread ${q.tread.toFixed(0).padStart(2)}${q.edge > FACE.edge ? ` EDGE ${q.edge.toFixed(1)} ${q.what}` : ''}`
  if (v) { console.log(''); for (const q of looks.sort((a, b) => a.ride.localeCompare(b.ride) || a.tick - b.tick)) if ((q.is !== 'falls' && names.some((n) => is[n]!(q))) || (q.is === 'sits' && ends.includes(q)) || !sees['an eye, and free']!(q) || q.tick % 550 === 0) console.log(tell(q)) }
}
