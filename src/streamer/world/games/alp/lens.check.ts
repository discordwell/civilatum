// tsx src/streamer/world/games/alp/lens.check.ts [seconds] [seed] [v]     SHAPE=0.46 a phone. All of the tour: 264 1 v
// Where the lens stands on the alp: the ride of the autopilot from the cellar on, as the test page rides it, looked at with the eye one plays with. For every sixth second of it (the pictures of ~/brief/refs/alp-tour are those: number n is tick 360 n, seed 1), and for
// all of it: where the horizon lies in the picture, how far down the lens looks, how much of the height he takes, how much of him is covered, what stands before the lens, and how fast it turns. `v` says each picture.
import { lens } from '../../land/lens'
import { buildNow } from '../../land/build'
import { covers } from '../../film/covers'
import { create, step } from '../../ride'
import { eyeOf } from '../../ride/eye'
import { shareOf } from '../../ride/frame'
import { lentOf } from '../../ride/lent'
import { skyline } from '../../ride/level'
import type { Eye, State, V3 } from '../../types'
import { pilots } from './shots'
import { game, type Rules } from '.'

const [seconds = '120', seed = '1', v] = process.argv.slice(2), SHAPE = Number(process.env.SHAPE ?? 16 / 9), DEG = 180 / Math.PI
const w = buildNow(game.map), s: State = create(w, { seed: Number(seed), ride: 'wheel' }), r = (s.game = game.begin(s, w, 0)) as Rules, covered = covers(w, game)
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }, f = (x: number, n = 1): string => x.toFixed(n).padStart(6)
/** From the top of the picture, 0 to 1, where the horizon is. */
const horizon = (e: Eye): number => { const d = sub(e.aim, e.at), down = -Math.atan2(d[1], Math.hypot(d[0], d[2])); return 0.5 - Math.tan(down) / Math.tan(e.wide / 2) / 2 }
const leans = (e: Eye): number => { const d = unit(sub(e.aim, e.at)), n = unit([-d[2], 0, d[0]]); return Math.asin(Math.max(-1, Math.min(1, (n[0] * e.up[0] + n[2] * e.up[2]) / Math.hypot(...e.up)))) * DEG }
/** Where the land's own edge against the sky is, in the middle of the picture. */
const sky = (e: Eye): number => { const d = sub(e.aim, e.at), down = -Math.atan2(d[1], Math.hypot(d[0], d[2])), line = skyline(w, e.at, Math.atan2(-d[2], d[0])); return 0.5 - Math.tan(down + Math.max(0, line)) / Math.tan(e.wide / 2) / 2 }
interface Seen { tick: number; sky: number; who: string; horizon: number; down: number; share: number; hid: number; by: string; near: number; what: string; turns: number; leans: number; moves: number; off: number; /** How far from the middle of the picture his head is, 1 at its edge. */ aside: number; fall: boolean; air: boolean }
const all: Seen[] = []
let was: Eye | null = null
const eye = (): Eye => eyeOf(w, s, SHAPE, false, (own) => game.eye!(r, s, w, own, SHAPE))
const say = (q: Seen): void => console.log(`${String(q.tick / 360).padStart(4)} ${String(q.tick).padStart(6)} ${q.who.padEnd(12)} horizon ${f(q.horizon * 100, 0)}  sky ${f(q.sky * 100, 0)}  down ${f(q.down)}  he ${f(q.share * 100, 0)}  hid ${f(q.hid * 100, 0)} ${q.hid > 0.02 ? q.by : '-'}  near ${f(q.near * 100, 0)} ${q.near > 0.05 ? q.what : '-'}  leans ${f(q.leans)}${q.fall ? '  falls' : ''}`)
for (let t = 1; t <= Number(seconds) * 60; t++) {
  const keys = game.input!(r, s, w, game.bot(r, s, w))
  // The lens of whoever plays, and not the film (shots.ts).
  pilots.delete(s)
  if (!game.holds!(r, s)) step(w, s, keys)
  game.step(r, s, w, keys)
  if (t % 2) continue
  const e = eye(), d = sub(e.aim, e.at), l = Math.hypot(...d)
  const turns = was ? Math.acos(Math.min(1, sub(e.aim, e.at).reduce((n, k, i) => n + k * sub(was!.aim, was!.at)[i]!, 0) / l / Math.hypot(...sub(was.aim, was.at)))) * DEG * 30 : 0, moves = was ? Math.hypot(...sub(e.at, was.at)) * 30 : 0
  const look = t % 8 === 0 ? covered(s, e, SHAPE) : null, prev = all.at(-1)
  was = e
  const at = s.fall?.him.at ?? [s.ride.at[0], s.ride.at[1] + 2.6, s.ride.at[2]], p = lens(e, 1000 * SHAPE, 1000).see(at), q: Seen = { aside: p ? Math.max(Math.abs(p.x / 500 / SHAPE - 1), Math.abs(p.y / 500 - 1)) : 9, tick: t, sky: sky(e), who: lentOf(s) || '-', horizon: horizon(e), down: -Math.atan2(d[1], Math.hypot(d[0], d[2])) * DEG, share: shareOf(e, s) ?? 0, hid: look?.hid ?? prev?.hid ?? 0, by: look?.by ?? prev?.by ?? '', near: look?.near ?? prev?.near ?? 0, what: look?.what ?? prev?.what ?? '', turns, leans: leans(e), moves, off: Math.hypot(...sub(e.at, [s.ride.at[0], s.ride.at[1] + 2.6, s.ride.at[2]])), fall: !!s.fall, air: !!(s.ride as { air?: number }).air }
  all.push(q)
  if (v && t % 360 === 0) say(q)
}
const plays = all.filter((q) => q.tick > 1100 && !q.fall), part = (list: readonly Seen[], is: (q: Seen) => boolean): string => `${((list.filter(is).length / Math.max(1, list.length)) * 100).toFixed(1)}%`
const range = (pick: (q: Seen) => number, list = plays): string => { const a = list.map(pick).sort((p, q) => p - q), at = (u: number): string => a[Math.min(a.length - 1, Math.floor(a.length * u))]!.toFixed(2); return `${at(0.05)} · ${at(0.5)} · ${at(0.95)} (most ${at(1)})` }
console.log(`\n${plays.length * 2} ticks of play; 5, 50 and 95 percent`)
console.log(`horizon from the top  ${range((q) => q.horizon)}   between 35 and 45: ${part(plays, (q) => q.horizon >= 0.345 && q.horizon <= 0.455)}   under 25: ${part(plays, (q) => q.horizon < 0.25)}`)
console.log(`the skyline           ${range((q) => q.sky)}   under 20: ${part(plays, (q) => q.sky < 0.2)}   under 10: ${part(plays, (q) => q.sky < 0.1)}`)
console.log(`looks down, degrees   ${range((q) => q.down)}   over 14: ${part(plays, (q) => q.down > 14.2)}`)
console.log(`he, of the height     ${range((q) => q.share)}   under 40: ${part(plays, (q) => q.share < 0.4)}   over 60: ${part(plays, (q) => q.share > 0.6)}`)
console.log(`covered               over 5%: ${part(plays, (q) => q.hid > 0.05)}   over 25%: ${part(plays, (q) => q.hid > 0.25)}`)
console.log(`before the lens       over 8%: ${part(plays, (q) => q.near > 0.08)}   over 20%: ${part(plays, (q) => q.near > 0.2)}`)
console.log(`turns, degrees a s    ${range((q) => q.turns)}   over 120: ${part(plays, (q) => q.turns > 120)}   leans at most ${Math.max(...plays.map((q) => Math.abs(q.leans))).toFixed(1)}`)
const spans = (is: (q: Seen) => boolean): string => { const out: [number, number][] = []; for (const q of plays) if (is(q)) { const l = out.at(-1); if (l && q.tick - l[1] < 12) l[1] = q.tick; else out.push([q.tick, q.tick]) } return out.sort((a, b) => b[1] - b[0] - a[1] + a[0]).slice(0, 12).map(([a, b]) => `${a}-${b}`).join(' ') }
console.log('when    looks down over 14:', spans((q) => q.down > 14.2), ' he over 75:', spans((q) => q.share > 0.75), ' horizon out of 30-50:', spans((q) => q.horizon < 0.3 || q.horizon > 0.5), ' covered over 5:', spans((q) => q.hid > 0.05), ' something large before the lens:', spans((q) => q.near > 0.12))
const fast = all.filter((q) => q.turns > 120)
if (fast.length) console.log('turns fastest at', [...new Set(fast.map((q) => Math.round(q.tick / 30) * 30))].slice(0, 24).join(' '))
console.log(`his head, from the middle  ${range((q) => q.aside)}   at the edge or out: ${part(plays, (q) => q.aside > 0.92)} ${spans((q) => q.aside > 0.92)}`)
console.log(`from his head, metres  ${range((q) => q.off)}   nearer than 3.5: ${part(plays, (q) => q.off < 3.5)}   jumps (over 60 m/s): ${[...new Set(all.filter((q) => q.moves > 60).map((q) => q.tick))].join(' ') || 'none'}`)
const why = new Map<string, number>()
for (const q of plays) if (q.hid > 0.05) why.set(q.by, (why.get(q.by) ?? 0) + 1); else if (q.near > 0.08) why.set(`near: ${q.what}`, (why.get(`near: ${q.what}`) ?? 0) + 1)
console.log('by', [...why].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, n]) => `${k} ${(n / 30).toFixed(1)}s`).join(' · '))
