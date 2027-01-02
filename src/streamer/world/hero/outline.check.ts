// node node_modules/tsx/dist/cli.mjs src/streamer/world/hero/outline.check.ts <folder> <what>...      SEED=1  HIGH=200 (he, from his ears to his soles)  GO=<ticks between two of a strip>  KEEP=<file>
// His outline, without the graphics card and in a second: what one reads of him when nothing else is there. For each picture two, one over the other: black on white, and the same with every limb in a colour of its own (his left arm blue, his right one green, his left leg red, his right one
// orange), as he is drawn in that very picture, through the lens of the game. `what`: `14` is picture 14 of a tour of the ride by itself (tick 360 n), `14.5` the one half way to the next; `14x8` eight of them from there on, every GO ticks; `meadow.view:w:120x12` from a spot with these keys held (`w120,w_30,w`: one after the other), from tick 120 on.
// With KEEP the states it rode to are written down the first time, and from then on it only draws them, in five seconds: whoever changes a pose changes none of the ride.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { FLOATS, Sink } from '../../deadwatch/ending/mesh'
import { cloth as K } from '../draw/sculpt'
import { game, type Rules } from '../games/alp'
import { buildNow } from '../land/build'
import { lens } from '../land/lens'
import { himself } from '../land/stage'
import { bonesIn, plain, skinOf } from '../places/runner/rival/skinned'
import { create, eyeOf, step } from '../ride'
import type { Eye, Shot, State, V3, Wheel, World } from '../types'

type RGB = readonly [number, number, number]
const LIMB: Readonly<Record<number, RGB>> = { 5: [30, 110, 255], 9: [30, 110, 255], 6: [20, 190, 90], 12: [20, 190, 90], 7: [235, 40, 40], 15: [235, 40, 40], 8: [255, 150, 20], 18: [255, 150, 20], 21: [230, 130, 190] }
interface Corner { at: V3; c: RGB; he: boolean }
/** Every triangle of him, his cheese and his hats; whoever sits on him is a figure of the card's own and is left out. */
function cornersOf(sink: Sink): Corner[] {
  const out: Corner[] = [], d = sink.data
  for (const b of bonesIn(sink)) for (const p of plain(b, true)) {
    if (p.loose) continue
    const bone = p.i < 0 ? 0 : skinOf(1).p[p.i * 12 + 6]!
    out.push({ he: b.kind === 'mouse', at: p.at, c: b.kind !== 'mouse' ? (p.k === K.Wax ? [170, 60, 60] : [225, 205, 130]) : LIMB[bone] ?? (bone === 4 ? [150, 120, 95] : bone === 1 ? [215, 200, 120] : [190, 170, 150]) })
  }
  for (let i = 0; i < sink.n; i += 3 * FLOATS) {
    const k = d[i + 9]!
    if (k < 0) continue
    for (let c = 0; c < 3; c++) out.push({ he: false, at: [d[i + c * FLOATS]!, d[i + c * FLOATS + 1]!, d[i + c * FLOATS + 2]!], c: [120, 120, 150] })
  }
  return out
}
interface Picture { w: number; h: number; c: Uint8Array; black: Uint8Array }
/** He himself `high` points high, and what of his cheese lies round him. */
function picture(all: readonly Corner[], shot: Shot, high: number): Picture {
  const seen = all.map((p) => shot.see(p.at)), good = seen.filter((p, i) => p && all[i]!.he) as { x: number; y: number; far: number }[]
  const lo = [Math.min(...good.map((p) => p.x)), Math.min(...good.map((p) => p.y))], hi = [Math.max(...good.map((p) => p.x)), Math.max(...good.map((p) => p.y))]
  const k = high / (hi[1]! - lo[1]!), by = Math.round(high * 0.16), w = Math.ceil((hi[0]! - lo[0]!) * k) + 2 * by, h = Math.ceil((hi[1]! - lo[1]!) * k) + 2 * by
  const c = new Uint8Array(w * h * 3).fill(255), black = new Uint8Array(w * h).fill(255), deep = new Float32Array(w * h).fill(Infinity)
  for (let i = 0; i < seen.length; i += 3) {
    const [p, q, r] = [seen[i], seen[i + 1], seen[i + 2]]
    if (!p || !q || !r) continue
    const [ax, ay, bx, by_, cx, cy] = [p, q, r].flatMap((a) => [(a.x - lo[0]!) * k + by, (a.y - lo[1]!) * k + by]) as [number, number, number, number, number, number], area = (bx - ax) * (cy - ay) - (cx - ax) * (by_ - ay)
    if (Math.abs(area) < 1e-6) continue
    const [A, B, C] = [all[i]!.at, all[i + 1]!.at, all[i + 2]!.at], u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]]
    const n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!], e = [shot.at[0] - A[0], shot.at[1] - A[1], shot.at[2] - A[2]], lit = Math.abs(n[0]! * e[0]! + n[1]! * e[1]! + n[2]! * e[2]!) / (Math.hypot(...n) * Math.hypot(...e) || 1)
    for (let y = Math.max(0, Math.floor(Math.min(ay, by_, cy))); y <= Math.min(h - 1, Math.ceil(Math.max(ay, by_, cy))); y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx))); x <= Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx))); x++) {
      const s = ((bx - x) * (cy - y) - (cx - x) * (by_ - y)) / area, t = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / area, o = 1 - s - t
      if (s < 0 || t < 0 || o < 0) continue
      const far = s * p.far + t * q.far + o * r.far, at = y * w + x
      if (far >= deep[at]!) continue
      deep[at] = far
      black[at] = 0
      for (let j = 0; j < 3; j++) c[at * 3 + j] = Math.round(all[i]!.c[j]! * (0.45 + 0.55 * lit))
    }
  }
  return { w, h, c, black }
}

const [folder, ...whats] = process.argv.slice(2), w: World = buildNow(game.map), HIGH = Number(process.env.HIGH ?? 200), GO = Number(process.env.GO ?? 6), sink = new Sink()
mkdirSync(folder!, { recursive: true })
/** `w` held all the time, or one after the other: `w120,w_30,w` for 120 ticks, for 30, and from then on. */
function held(keys: string, t: number): string {
  let left = t
  for (const part of keys.split(',')) {
    const [, k, n] = /^([wasd_-]+)(\d*)$/.exec(part)!
    if (!n || (left -= Number(n)) <= 0) return k!
  }
  return ''
}
function go(s: State, keys: string | null): void {
  const r = s.game as Rules, has = (c: string) => Number(keys!.includes(c))
  const k = game.input!(r, s, w, keys === null ? game.bot(r, s, w) : { drive: has('w') - has('s'), lean: has('d') - has('a'), jump: !!has('_'), squeak: false })
  if (!game.holds!(r, s)) step(w, s, k)
  game.step(r, s, w, k)
}
const eye = (s: State): Eye => eyeOf(w, s, 16 / 9, false, (own) => game.eye!(s.game as Rules, s, w, own, 16 / 9))
/** One picture of him, and its name if somebody wants to see it: his springs want those before it too. */
interface Kept { s: State; e: Eye; name?: string }
const kept: Kept[] = [], KEEP = process.env.KEEP
function take({ s, e, name }: Kept): void {
  const shot = lens(e, 1600, 900)
  sink.clear()
  himself(sink, w, s, shot, 'alp')
  if (!name) return
  const { w: x, h: y, c, black } = picture(cornersOf(sink), shot, HIGH)
  writeFileSync(`${folder}/${name}.ppm`, Buffer.concat([Buffer.from(`P6 ${x} ${y * 2} 255\n`), c, Uint8Array.from({ length: x * y * 3 }, (_, i) => black[Math.floor(i / 3)]!)]))
  const r = s.ride as Wheel
  console.log(name, s.hang ? `hangs (${s.hang.phase})` : s.fall ? `falls (${s.fall.kind})` : r.air ? 'flies' : r.danger ? 'nearly over' : 'rides', `v ${r.v.toFixed(1)} lean ${r.lean.toFixed(2)}`)
}
/** Which ticks of which ride: `from` the seed's tour, or a spot and keys. */
const names: string[] = [], rides = new Map<string, { at: string | null; keys: string | null; takes: Map<number, string> }>()
for (const what of whats) {
  const [head, keys, from] = what.split(':'), tour = keys === undefined, [first, many = '1'] = (tour ? head! : from!).split('x'), id = tour ? 'tour' : `${head}:${keys}`
  if (!rides.has(id)) rides.set(id, { at: tour ? null : head!, keys: tour ? null : keys!, takes: new Map() })
  const tick = Math.round(Number(first) * (tour ? 360 : 1))
  for (let i = 0; i < Number(many); i++) rides.get(id)!.takes.set(tick + i * GO, `${id.replace(/\W/g, '-')}-${first}${many === '1' ? '' : `-${String(i).padStart(2, '0')}`}`)
}
if (KEEP && existsSync(KEEP)) for (const k of JSON.parse(readFileSync(KEEP, 'utf8')) as Kept[]) { names.push(...(k.name ? [k.name] : [])); take(k) }
else for (const { at, keys, takes } of rides.values()) {
  const s = create(w, { seed: Number(process.env.SEED ?? 1), ride: 'wheel', ...(at && { at: w.spots[at]! }) }), last = Math.max(...takes.keys())
  s.game = game.begin(s, w, 0)
  for (let t = 1; t <= last; t++) {
    go(s, keys && held(keys, t))
    const name = takes.get(t), soon = name || [1, 2, 3, 4, 5, 6, 7, 8, 12, 16, 20, 24].some((k) => takes.has(t + k))
    if (!soon) { if (t % 2) eye(s); continue }
    const k: Kept = { s, e: eye(s), ...(name && { name }) }
    if (name) names.push(name)
    if (KEEP) kept.push(JSON.parse(JSON.stringify(k)) as Kept)
    take(k)
  }
}
if (KEEP && kept.length) writeFileSync(KEEP, JSON.stringify(kept))
try { execFileSync('montage', [...names.flatMap((n) => ['-label', n, `${folder}/${n}.ppm`]), '-tile', process.env.TILE ?? '8x', '-geometry', '+6+6', `${folder}/sheet.png`]) } catch { /* no montage here: the single ones lie there */ }
process.exit()
