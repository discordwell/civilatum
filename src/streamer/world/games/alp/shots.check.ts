// tsx src/streamer/world/games/alp/shots.check.ts [seconds] [seed] [v]     SHAPE=0.46 a phone
// The ride by itself as a film (shots.ts): when one sees him from elsewhere, how long the same picture stays, and in how many pictures something hides him. `v` says each of them.
import { buildNow } from '../../land/build'
import { covers } from '../../film/covers'
import { create, step } from '../../ride'
import { eyeOf } from '../../ride/eye'
import { shareOf } from '../../ride/frame'
import { lentOf } from '../../ride/lent'
import type { Eye, State } from '../../types'
import { game, type Rules } from '.'

const [seconds = '300', seed = '1', v] = process.argv.slice(2), SHAPE = Number(process.env.SHAPE ?? 16 / 9), EVERY = 12
const w = buildNow(game.map), s: State = create(w, { seed: Number(seed), ride: 'wheel' }), r = (s.game = game.begin(s, w, 0)) as Rules, covered = covers(w, game), clock = (t: number): string => `${Math.floor(t / 3600)}:${(Math.floor(t / 6) / 10 % 60).toFixed(1).padStart(4, '0')}`
/** One stretch of the same picture: whose it is, from when to when, and of how many looks at it he was hidden in how many, how much at most, by what; how large he is. */
interface Part { who: string; from: number; to: number; looks: number; hid: number; most: number; by: string; near: number; share: number; where: string; eye: Eye }
const parts: Part[] = []
let own = 0, worst = 0, slowest = 0, total = 0
const who = (): string => (r.shot ? r.shot.kind : s.hang ? 'hangs' : s.fall ? 'falls' : r.struck && (r.struck.held || r.struck.view) && s.tick - r.struck.tick < 116 ? `bell ${r.struck.id}` : r.comes ? `bell ${r.comes.id}` : lentOf(s) || 'usual')
for (let t = 1; t <= Number(seconds) * 60; t++) {
  const keys = game.input!(r, s, w, game.bot(r, s, w))
  step(w, s, keys)
  const began = performance.now()
  game.step(r, s, w, keys)
  const took = performance.now() - began
  total += took
  slowest = Math.max(slowest, took)
  if (t % 2) continue
  const e = eyeOf(w, s, SHAPE, false, (from) => game.eye!(r, s, w, from, SHAPE)), is = who()
  let p = parts.at(-1)
  if (p?.who !== is) parts.push((p = { who: is, from: s.tick, to: s.tick, looks: 0, hid: 0, most: 0, by: '', near: 0, share: 0, where: s.ride.at.map(Math.round).join(), eye: e }))
  p.to = s.tick
  p.share = Math.max(p.share, shareOf(e, s) ?? 0)
  if (t % EVERY || t < 1200) continue
  const look = covered(s, e, SHAPE)
  p.looks++
  if (look.hid > 0.25) p.hid++
  if (look.hid > p.most) Object.assign(p, { most: look.hid, by: look.by })
  p.near = Math.max(p.near, look.near)
}
// What one sees as always, in one go: as long as nothing else has come for a second and a half.
let from = parts.find((p) => p.from > 1200)?.from ?? 0
const long: [number, number][] = []
for (const p of parts) if (p.from > 1200 && p.who !== 'usual' && p.to - p.from > 90) { long.push([from, p.from]); from = p.to }
long.push([from, s.tick])
own = long.reduce((n, [a, b]) => n + b - a, 0)
worst = Math.max(...long.map(([a, b]) => b - a))
if (v) for (const p of parts) if (p.to - p.from > 20) console.log(`${clock(p.from)} ${((p.to - p.from) / 60).toFixed(1).padStart(5)} s ${p.who.padEnd(14)} at ${p.where.padEnd(14)} he ${(p.share * 100).toFixed(0).padStart(3)}  ${p.hid ? `HIDDEN ${p.hid} of ${p.looks}, ${(p.most * 100).toFixed(0)} by ${p.by}` : p.most > 0.05 ? `hid ${(p.most * 100).toFixed(0)} by ${p.by}` : ''}${p.near > 0.12 ? ` near ${(p.near * 100).toFixed(0)}` : ''}`)
const seen = parts.filter((p) => p.from > 1200), films = seen.filter((p) => ['front', 'side', 'face', 'above', 'stands', 'other'].includes(p.who)), sum = (list: Part[], k: 'looks' | 'hid'): number => list.reduce((n, p) => n + p[k], 0)
console.log(`seed ${seed}: ${films.length} other views (${['front', 'side', 'face', 'above', 'stands', 'other'].map((k) => `${k} ${films.filter((p) => p.who === k).length}`).join(', ')}), cut short ${films.filter((p) => p.to - p.from < 110).length}; as always ${((own / (s.tick - 1200)) * 100).toFixed(0)} % of it, at the longest ${(worst / 60).toFixed(1)} s, longer than 15 s: ${long.filter(([a, b]) => b - a > 900).map(([a, b]) => `${clock(a)}-${clock(b)}`).join(' ') || 'never'}; hidden in ${sum(films, 'hid')} of ${sum(films, 'looks')} looks at those, ${sum(seen, 'hid')} of ${sum(seen, 'looks')} in all; the rules of the game ${(total / s.tick).toFixed(3)} ms a tick, ${slowest.toFixed(1)} at most`)
