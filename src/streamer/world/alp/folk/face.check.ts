// tsx src/streamer/world/alp/folk/face.check.ts [v] [seconds] [name]: whose picture is it? The autopilot's ride from the cellar door on, as far as it goes (default 176 s), from the eye one plays with. In every picture with somebody on his
// hats or on the way up there: does he lie before one of the mouse's eyes, and how large is he beside him? What is drawn is asked, corner by corner, and not the pose. `v`: every picture in which an eye is not free.
// With a name only this one is asked, from where he waits: he gets on, and rides along for six seconds.
import { add, cross, dot, FLOATS, len, mul, Sink, sub, unit } from '../../../deadwatch/ending/mesh'
import { game } from '../../games/alp'
import { fleshed } from '../../cast/craft/flesh'
import { framesOf } from '../../hero/bones'
import { hero, type HeroFrames } from '../../hero'
import { liftsOf, meOf, riders } from '../../isle/lift'
import { buildNow } from '../../land/build'
import { lens } from '../../land/lens'
import { create, eyeOf, step } from '../../ride'
import type { Frame, State, V3 } from '../../types'

const args = process.argv.slice(2), loud = args.includes('v'), seconds = Number(args.find((a) => /^\d+$/.test(a)) ?? 176), only = args.find((a) => /^[a-z]{2,}$/.test(a)), w = buildNow(game.map), lifts = liftsOf(w).filter((a) => !only || a.id === only)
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
interface Told { pictures: number; hidden: number; faces: number; worst: number; sat: number; high: number; wide: number }
/** From his soles to the crown of his helmet, and from the edge of one ear to that of the other. */
const him = { high: 0, ears: 0 }
const told = new Map<string, Told>(), one = new Sink(), his = new Sink()
function look(s: State): void {
  const up = lifts.filter(({ id }) => ['hops', 'rides'].includes(meOf(s, id)?.does ?? ''))
  // The eye goes along at every second tick, as in the game. What lies before him is asked at each of them for three seconds after somebody has got on, and then four times a second.
  const e = eyeOf(w, s, 16 / 9, false, game.eye && ((own) => game.eye!(rules, s, w, own, 16 / 9)))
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
  riders(one, w, s, shot, top, frames.lid)
  const all = fleshed(one, 'outline'), right = unit(cross(e.up, unit(sub(e.at, e.aim)))), on = (d: Float32Array, n: number, way: V3): number => { let [low, high] = [Infinity, -Infinity]; for (let i = 0; i < n; i += FLOATS) { const v = d[i]! * way[0] + d[i + 1]! * way[1] + d[i + 2]! * way[2]; low = Math.min(low, v); high = Math.max(high, v) } return high - low }
  const facing = dot(unit(head[0]!.x), unit(sub(shot.at, head[0]!.o))) > 0.1, hid = facing ? Math.max(...eyesOf(head[0]!, shot.at).map((dots) => dots.filter((p) => covers(all.data, all.n, shot.at, p)).length / DOTS.length)) : 0
  const id = up.map((a) => a.id).join('+'), t = told.get(id) ?? { pictures: 0, hidden: 0, faces: 0, worst: 0, sat: 0, high: 0, wide: 0 }
  told.set(id, t)
  t.pictures++
  t.faces += +facing
  if (hid) t.hidden++
  t.worst = Math.max(t.worst, hid)
  if (up.every(({ id: n }) => meOf(s, n)?.does === 'rides')) { t.sat++; t.high += on(all.data, all.n, [0, 1, 0]); t.wide += on(all.data, all.n, right) }
  if (loud && hid) console.log(`  ${s.tick} ${id}: ${(hid * 100).toFixed(0)} % of an eye, ${up.map((a) => { const me = meOf(s, a.id)!; return `${me.does} ${s.tick - me.since}` }).join(', ')}`)
}
const s: State = create(w, { ride: 'wheel', seed: 1, bugs: [], at: w.spots[only ? `alp.${only}` : 'start'] ?? w.map.start, found: [] })
const rules = game.begin(s, w, 0, undefined)
s.game = rules
if (only) { const at = w.spots[`alp.${only}`]!.at; Object.assign(s.ride, { at: [at[0] + 9, (w.solid.under(at[0] + 9, at[1] + 20, at[2] + 9)?.y ?? at[1]), at[2] + 9], yaw: Math.atan2(9, -9) }) }
const seen = new Set<string>()
for (let t = 0; t < seconds * 60; t++) {
  const me = only ? meOf(s, only) : undefined, key = only && me ? { drive: Math.abs(s.ride.v) < 6 ? 1 : 0, lean: me.does === 'waits' || me.does === 'comes' ? Math.max(-1, Math.min(1, -2 * Math.atan2(Math.sin(Math.atan2(s.ride.at[2] - me.at[2], me.at[0] - s.ride.at[0]) - s.ride.yaw), Math.cos(Math.atan2(s.ride.at[2] - me.at[2], me.at[0] - s.ride.at[0]) - s.ride.yaw)))) : 0 } : game.bot(rules, s, w), input = game.input?.(rules, s, w, key) ?? key
  if (!game.holds?.(rules, s)) step(w, s, input)
  game.step(rules, s, w, input)
  if (t % 2) look(s)
  for (const { id } of lifts) { const does = meOf(s, id)?.does, what = `${id} ${does}`; if (does && ['hops', 'there'].includes(does) && !seen.has(what)) { seen.add(what); console.log(`${(s.tick / 60).toFixed(1).padStart(6)} s  tick ${s.tick}  ${what}`) } }
  if (only && me?.does === 'rides' && s.tick - me.since > 360) break
}
console.log(`he: ${him.high.toFixed(2)} m from sole to crown, ${him.ears.toFixed(2)} m from ear to ear`)
let bad = 0
for (const [id, t] of told) { bad += t.hidden; console.log(`${id.padEnd(16)} ${t.pictures} pictures, his face in ${t.faces}; AN EYE HIDDEN IN ${t.hidden}, ${(t.worst * 100).toFixed(0)} % of it at the most; on average ${(t.high / t.sat).toFixed(2)} m high (${(t.high / t.sat / him.high).toFixed(2)} of him), ${(t.wide / t.sat).toFixed(2)} m across the picture (${(t.wide / t.sat / him.ears).toFixed(2)} of his ears)`) }
process.exit(bad ? 1 : 0)
