// tsx src/streamer/world/alp/folk/face.check.ts [v] [seconds] [name]: whose picture is it? The autopilot's ride from the cellar door on, as far as it goes (default 176 s), from the eye one plays with. In every picture with somebody on his
// hats or on the way up there: does he lie before one of the mouse's eyes, is he in one of his ears, does he turn his back to us, and how large is he beside him? And does he ever jump from one tick to the next: getting on, up there, thrown, getting off? What is drawn is asked, corner by corner, and not the pose. `v`: every picture in which an eye is not free.
// With a name only this one is asked, from where he waits: he gets on, rides along for six seconds, and falls off with him. `hats=felt,snail`: with these on his head.
import { add, cross, dot, FLOATS, len, mul, Sink, sub, unit } from '../../../deadwatch/ending/mesh'
import { game } from '../../games/alp'
import { fleshed, found, lengthOf } from '../../cast/craft/flesh'
import { framesOf } from '../../hero/bones'
import { hero, type HeroFrames } from '../../hero'
import { liftsOf, meOf, riders } from '../../isle/lift'
import { buildNow } from '../../land/build'
import { lens } from '../../land/lens'
import { create, eyeOf, step } from '../../ride'
import { beginFall } from '../../ride/fall'
import type { Eye, Frame, State, V3 } from '../../types'

const args = process.argv.slice(2), loud = args.includes('v'), seconds = Number(args.find((a) => /^\d+$/.test(a)) ?? 176), only = args.find((a) => /^[a-z]{2,}$/.test(a)), worn = args.find((a) => a.startsWith('hats='))?.slice(5).split(',') ?? [], w = buildNow(game.map), lifts = liftsOf(w).filter((a) => !only || a.id === only)
/** Where on his skull (hero/face.check.ts) an eye is, how large, and the points of it that are asked. */
const DOTS = [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]] as const
function eyesOf(head: Frame, at: V3): V3[][] {
  const k = len(head.x)
  return [-1, 1].map((side) => {
    const c = add(add(head.o, head.x, 0.49), head.z, side * 0.36), n = unit(sub(at, c)), x = unit(cross([0, 1, 0], n)), y = cross(n, x)
    return DOTS.map(([a, b]) => add(add(add(c, n, 0.18 * k * Math.sqrt(1 - a * a - b * b)), x, a * 0.18 * k), y, b * 0.18 * k))
  })
}
/** Does one of these triangles lie between the two? */
function covers(d: Float32Array, n: number, from: V3, to: V3): boolean {
  const way = sub(to, from)
  for (let i = 0; i < n; i += 3 * FLOATS) {
    const p = (k: number): V3 => [d[i + k * FLOATS]!, d[i + k * FLOATS + 1]!, d[i + k * FLOATS + 2]!], a = p(0), e1 = sub(p(1), a), e2 = sub(p(2), a), h = cross(way, e2), det = dot(e1, h)
    if (Math.abs(det) < 1e-12) continue
    const s = sub(from, a), u = dot(s, h) / det, q = cross(s, e1), v = dot(way, q) / det, t = dot(e2, q) / det
    if (u >= 0 && v >= 0 && u + v <= 1 && t > 0 && t < 0.995) return true
  }
  return false
}
interface Told { ear: number; /** Pictures in which somebody looks away from the eye, once he has sat for a second. */ back: number; pictures: number; hidden: number; faces: number; worst: number; sat: number; high: number; wide: number }
/** From his soles to the crown of his helmet, and from the edge of one ear to that of the other. */
const him = { high: 0, ears: 0 }
const told = new Map<string, Told>(), one = new Sink(), his = new Sink()
/** How far anybody was at the most from where he had been a tick before, on the ground, beside the mouse or beside his helmet (which goes down by most of a metre as he lands), whichever is least; and when. */
const jumps = new Map<string, { far: number; when: string }>(), slices = new Map<string, { far: number; when: string }>(), was = new Map<string, { at: V3; beside: V3; over: V3 }>(), GOES = ['hops', 'rides', 'flies', 'leaves', 'sits', 'runs']
function jumping(s: State): void {
  const moving = lifts.filter(({ id }) => GOES.includes(meOf(s, id)?.does ?? ''))
  for (const id of was.keys()) if (!moving.some((a) => id.startsWith(a.id))) was.delete(id)
  if (!moving.length) return
  const shot = lens(eye, 1280, 720), frames: HeroFrames = {}
  his.clear()
  const top = hero(his, s, w, shot, frames)
  for (const a of moving) {
    const me = meOf(s, a.id)!
    one.clear()
    if (me.does === 'rides' || me.climbs) riders(one, { ...w, actors: [a] }, s, shot, top, frames)
    else a.draw(me, one, s, shot, w)
    if (!one.n) continue
    // He himself goes to the card as the bones of a figure (cast/craft/figure.ts), his slice of wood as triangles.
    const his: V3[] = [], other: V3[] = []
    for (let i = 0; i < one.n;) {
      const f = found(one.data, i), d = f ? f.bones : one.data, step = f ? 12 : FLOATS, from = f ? 0 : i, to = f ? f.bones.length : i + FLOATS
      for (let k = from; k < to; k += step) (f ? his : other).push(f ? [d[k + 3]!, d[k + 7]!, d[k + 11]!] : [d[k]!, d[k + 1]!, d[k + 2]!])
      i += f ? lengthOf(f.it) : FLOATS
    }
    for (const [name, all, most] of [[a.id, his, jumps], [`${a.id}'s slice`, other, slices]] as const) {
      const sum = all.reduce<V3>((q, p) => add(q, p), [0, 0, 0]), n = all.length, high = Math.max(...all.map((p) => p[1])), low = Math.min(...all.map((p) => p[1]))
      // As small as a pea it is out of sight (guest.ts).
      if (!n || high - low < 0.08) { was.delete(name); continue }
      const at: V3 = [sum[0] / n, sum[1] / n, sum[2] / n], beside = sub(at, s.fall?.him.at ?? s.ride.at), over = sub(at, frames.lid?.o ?? at), before = was.get(name), far = before ? Math.min(len(sub(at, before.at)), len(sub(beside, before.beside)), len(sub(over, before.over))) : 0
      was.set(name, { at, beside, over })
      if (far > 0.3 && loud) console.log(`  ${s.tick} ${name}: ${far.toFixed(2)} m in one tick, ${me.does} ${s.tick - me.since}`)
      if (far > (most.get(name)?.far ?? 0)) most.set(name, { far, when: `${me.does} ${s.tick - me.since}, tick ${s.tick}` })
    }
  }
}
let eye: Eye
function look(s: State): void {
  const up = lifts.filter(({ id }) => ['hops', 'rides'].includes(meOf(s, id)?.does ?? ''))
  // The eye goes along at every second tick, as in the game. What lies before him is asked at each of them for three seconds after somebody has got on, and then four times a second.
  const e = eyeOf(w, s, 16 / 9, false, game.eye && ((own) => game.eye!(rules, s, w, own, 16 / 9)))
  eye = e
  if (!up.length || s.fall || s.held || (s.tick % 16 > 1 && up.every(({ id }) => s.tick - meOf(s, id)!.since > 180))) return
  const shot = lens(e, 1280, 720), frames: HeroFrames = {}
  his.clear()
  const top = hero(his, s, w, shot, frames), head = framesOf(his)
  if (!head || !frames.lid) return
  const ear = (i: number, k: number): V3 => add(head[i]!.o, head[i]!.z, 0.41 * k)
  him.high = Math.max(him.high, frames.lid.o[1] - s.ride.at[1] - 2 * (s.ride.kind === 'wheel' ? s.ride.radius : 1))
  him.ears = Math.max(him.ears, ...[-1, 1].flatMap((a) => [-1, 1].map((b) => len(sub(ear(2, a), ear(3, b))))))
  one.clear()
  for (const a of up) a.draw(meOf(s, a.id)!, one, s, shot, w)
  riders(one, w, s, shot, top, frames)
  const all = fleshed(one, 'outline'), right = unit(cross(e.up, unit(sub(e.at, e.aim)))), on = (d: Float32Array, n: number, way: V3): number => { let [low, high] = [Infinity, -Infinity]; for (let i = 0; i < n; i += FLOATS) { const v = d[i]! * way[0] + d[i + 1]! * way[1] + d[i + 2]! * way[2]; low = Math.min(low, v); high = Math.max(high, v) } return high - low }
  const facing = dot(unit(head[0]!.x), unit(sub(shot.at, head[0]!.o))) > 0.1, hid = facing ? Math.max(...eyesOf(head[0]!, shot.at).map((dots) => dots.filter((p) => covers(all.data, all.n, shot.at, p)).length / DOTS.length)) : 0
  const id = up.map((a) => a.id).join('+'), t = told.get(id) ?? { ear: 0, back: 0, pictures: 0, hidden: 0, faces: 0, worst: 0, sat: 0, high: 0, wide: 0 }
  told.set(id, t)
  t.pictures++
  t.faces += +facing
  if (hid) t.hidden++
  // An ear is a flat egg (hero/face.check.ts).
  let inside = 0
  for (let i = 0; i < all.n; i += FLOATS) if ([2, 3].some((k) => { const f = head[k]!, d = sub([all.data[i]!, all.data[i + 1]!, all.data[i + 2]!], f.o), on = (x: V3): number => dot(d, x) / dot(x, x); return ((on(f.x) - 0.05) / 0.08) ** 2 + (on(f.y) / 0.42) ** 2 + (on(f.z) / 0.39) ** 2 < 1 })) inside++
  t.ear = Math.max(t.ear, inside / (all.n / FLOATS))
  if (loud && inside / (all.n / FLOATS) > 0.02) console.log(`  ${s.tick} ${id}: ${((inside / (all.n / FLOATS)) * 100).toFixed(0)} % of him in an ear`)
  t.worst = Math.max(t.worst, hid)
  // The first bone of each of them looks the way he does.
  for (let i = 0; i < one.n;) { const f = found(one.data, i); i += f ? lengthOf(f.it) : FLOATS; if (!f) continue; const m = f.bones, x: V3 = [m[0]!, m[4]!, m[8]!], o: V3 = [m[3]!, m[7]!, m[11]!], to = sub(shot.at, o); if (up.every(({ id: n }) => meOf(s, n)?.does === 'rides' && s.tick - meOf(s, n)!.since > 60) && (x[0] * to[0] + x[2] * to[2]) / Math.hypot(x[0], x[2]) / Math.hypot(to[0], to[2]) < 0) t.back++ }
  if (up.every(({ id: n }) => meOf(s, n)?.does === 'rides')) { t.sat++; t.high += on(all.data, all.n, [0, 1, 0]); t.wide += on(all.data, all.n, right) }
  if (loud && hid) console.log(`  ${s.tick} ${id}: ${(hid * 100).toFixed(0)} % of an eye, ${up.map((a) => { const me = meOf(s, a.id)!; return `${me.does} ${s.tick - me.since}` }).join(', ')}`)
}
const s: State = create(w, { ride: 'wheel', seed: 1, bugs: [], at: w.spots[only ? `alp.${only}` : 'start'] ?? w.map.start, found: worn })
const rules = game.begin(s, w, 0, undefined)
s.game = rules
if (only) { const at = w.spots[`alp.${only}`]!.at; Object.assign(s.ride, { at: [at[0] + 9, (w.solid.under(at[0] + 9, at[1] + 20, at[2] + 9)?.y ?? at[1]), at[2] + 9], yaw: Math.atan2(9, -9) }) }
const seen = new Set<string>()
for (let t = 0; t < seconds * 60; t++) {
  const me = only ? meOf(s, only) : undefined, key = only && me ? { drive: Math.abs(s.ride.v) < 6 ? 1 : 0, lean: me.does === 'waits' || me.does === 'comes' ? Math.max(-1, Math.min(1, -2 * Math.atan2(Math.sin(Math.atan2(s.ride.at[2] - me.at[2], me.at[0] - s.ride.at[0]) - s.ride.yaw), Math.cos(Math.atan2(s.ride.at[2] - me.at[2], me.at[0] - s.ride.at[0]) - s.ride.yaw)))) : 0 } : game.bot(rules, s, w), input = game.input?.(rules, s, w, key) ?? key
  if (!game.holds?.(rules, s)) step(w, s, input)
  game.step(rules, s, w, input)
  if (t % 2) look(s)
  if (eye!) jumping(s)
  for (const { id } of lifts) { const does = meOf(s, id)?.does, what = `${id} ${does}`; if (does && ['hops', 'there'].includes(does) && !seen.has(what)) { seen.add(what); console.log(`${(s.tick / 60).toFixed(1).padStart(6)} s  tick ${s.tick}  ${what}`) } }
  if (only && me?.does === 'rides' && !s.fall && s.tick - me.since === 360) beginFall(w, s, 'tip')
  if (only && me && me.down && me.does === 'runs') break
}
console.log(`he: ${him.high.toFixed(2)} m from sole to crown, ${him.ears.toFixed(2)} m from ear to ear`)
let bad = 0
for (const [id, t] of told) { bad += t.hidden; console.log(`${id.padEnd(16)} ${t.pictures} pictures, his face in ${t.faces}; AN EYE HIDDEN IN ${t.hidden}, ${(t.worst * 100).toFixed(0)} % of it at the most; ${(t.ear * 100).toFixed(0)} % of him in an ear at the most; his back in ${t.back}; on average ${(t.high / t.sat).toFixed(2)} m high (${(t.high / t.sat / him.high).toFixed(2)} of him), ${(t.wide / t.sat).toFixed(2)} m across the picture (${(t.wide / t.sat / him.ears).toFixed(2)} of his ears)`) }
for (const [id, { far, when }] of [...jumps, ...slices]) console.log(`${id.padEnd(16)} goes ${far.toFixed(2)} m in one tick at the most (${when})`)
process.exit(bad ? 1 : 0)
