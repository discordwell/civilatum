// tsx src/streamer/world/alp/folk/bird.check.ts [w|turns|bells|bot|all] [minutes] [v] [of=<part of a place's name>]     SHAPE=0.46 a phone; FROM=<seconds> TO=<seconds> with `v`: every look there
// Where is the jackdaw in the picture? The twelve places and the hands of onward.check.ts, and the autopilot (`bot`), looked at with the eye one plays with, twice a second, and from every second tick how long the edge cuts her. It knows nothing of how she flies: it takes her as she is drawn.
// Of all looks in which something of her is in the picture: how much of it she covers, how wide she is in it, how much of him she covers, whether she touches him (or comes nearer to his outline than a quarter of his wheel, before him or behind him), and whether the edge cuts her.
// Then how often bells rang, for how much of the time she shows him the way, and for how much of that one sees her, whole, and how fast he comes nearer to the bell meanwhile: she is needed.
// While she carries him she has an eye of her own (fetch.ts), and that is not counted. With nothing else running it takes a minute.
import { spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'
import { add, cross, dot, FLOATS, Sink, sub, unit } from '../../../deadwatch/ending/mesh'
import { AT, NUMBERS } from '../../cast/craft/clay'
import { sculpt, type Figure } from '../../cast/craft/figure'
import { found, lengthOf, outline } from '../../cast/craft/flesh'
import { seenOf } from '../../draw/strip'
import { game, type Rules } from '../../games/alp'
import { hero } from '../../hero'
import { buildNow } from '../../land/build'
import { lens } from '../../land/lens'
import { create, step } from '../../ride'
import { eyeOf } from '../../ride/eye'
import type { Eye, Shot, Spot, State, V3, World } from '../../types'
import { playOf } from './staged'
import { HANDS, novice, PLACES, type Hand as Novice } from '../novices'

const ALL = [...HANDS, 'bot'] as const
type Hand = Novice | 'bot'

const SHAPE = Number(process.env.SHAPE ?? 16 / 9), COLS = 192, ROWS = Math.round(COLS / SHAPE), DAW = 'jackdaw', WHEEL = 2.6
/** Less of her than this beyond the edge is the tip of a feather; and less than that in the picture is nobody. */
const TIP = 0.015
/** Narrower than that part of the picture she is a dot over there, and no look counts. */
const DOT = 0.03
/** So near to his outline she touches him. */
const CLEAR = WHEEL / 4
interface Look { tick: number; does: string; is: string; area: number; wide: number; on: number; near: boolean; out: number; at: [number, number]; far: number; hid: boolean }
interface Ridden { hand: Hand; from: string; looks: Look[]; bells: number; /** Ticks in which the edge cut her, each time it did; and all ticks that were looked at. */ cuts: { from: number; ticks: number; does: string; is: string; wide: number; note: string }[]; ticks: number; about: number; /** Ticks in which she shows him the way, and those of them in which one sees her, whole. */ leads: number; seen: number; /** Metres he has come nearer to the bell meanwhile. */ gains: number }

/** Some corners of her, each with its bone: enough to say how far she reaches. */
let corners: { bone: number; at: V3 }[] | null = null
function cornersOf(it: Figure): { bone: number; at: V3 }[] {
  if (corners) return corners
  const work = sculpt(it, 0)
  let mesh = work.next()
  while (!mesh.done) mesh = work.next()
  const d = mesh.value.data, best = new Map<string, { bone: number; at: V3; far: number }>(), ways: V3[] = []
  for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) ways.push(unit([x, y, z]))
  for (let i = 0; i < d.length; i += NUMBERS) {
    const w = [d[i + AT.weights]!, d[i + AT.weights + 1]!, 0]
    w[2] = 1 - w[0]! - w[1]!
    const bone = d[i + AT.bones + w.indexOf(Math.max(...w))]!, at: V3 = [d[i]!, d[i + 1]!, d[i + 2]!]
    for (const [k, way] of ways.entries()) { const far = dot(at, way), key = `${bone} ${k}`, had = best.get(key); if (!had || far > had.far) best.set(key, { bone, at, far }) }
  }
  return (corners = [...best.values()])
}
type Her = NonNullable<ReturnType<typeof found>>
const sink = new Sink(), his = new Sink(), net = new Sink()
/** Her as she is drawn in this picture. */
function her(w: World, s: State, shot: Shot): Her | null {
  const a = w.actors.find((o) => o.id === DAW)!
  sink.clear()
  a.draw(s.cast[DAW], sink, s, shot, w)
  for (let i = 0; i < sink.n;) { const f = found(sink.data, i); if (!f) { i += FLOATS * 3; continue } if (f.it.id === 'alp.jackdaw') return f; i += lengthOf(f.it) }
  return null
}
const inBones = ({ bones }: Her, b: number, [x, y, z]: V3): V3 => [0, 1, 2].map((a) => bones[b * 12 + a * 4]! * x + bones[b * 12 + a * 4 + 1]! * y + bones[b * 12 + a * 4 + 2]! * z + bones[b * 12 + a * 4 + 3]!) as unknown as V3
/** What she is at, for `v`. */
const note = (s: State): string => { const p = playOf(s); return p ? `at ${p.at.map((v) => v.toFixed(2)).join()} for ${((s.tick - p.since) / 60).toFixed(2)} s${p.comes ? ' coming' : ''}` : '' }
/** The middle of her, where whoever plays sees her. */
const middle = (f: Her): V3 => inBones(f, f.it.names.indexOf('body'), [0.3, 2.6, 0])
const gone = ({ bones }: Her, b: number): boolean => bones.subarray(b * 12, b * 12 + 12).every((v) => v === 0)

/** Is some of her in and some of her out? How wide what is in is. */
function edges(f: Her, e: Eye): { inside: number; outside: number; wide: number } {
  const back = unit(sub(e.at, e.aim)), right = unit(cross(e.up, back)), up = cross(back, right), ty = Math.tan(e.wide / 2), tx = ty * SHAPE
  let [inside, outside, low, high] = [0, 0, 2, -2]
  for (const { bone, at } of cornersOf(f.it)) {
    if (gone(f, bone)) continue
    const d = sub(inBones(f, bone, at), e.at), z = -dot(d, back), x = dot(d, right) / z / tx, y = dot(d, up) / z / ty
    if (z > 0.3 && Math.abs(x) < 1 && Math.abs(y) < 1) { inside++; low = Math.min(low, x); high = Math.max(high, x) } else outside++
  }
  return { inside, outside, wide: inside ? (high - low) / 2 : 0 }
}

const bird = new Float32Array(COLS * ROWS), him = new Float32Array(COLS * ROWS), round = new Uint8Array(COLS * ROWS)
function look(w: World, s: State, shot: Shot, f: Her): Look {
  const e = shot, back = unit(sub(e.at, e.aim)), right = unit(cross(e.up, back)), up = cross(back, right), ty = Math.tan(e.wide / 2), tx = ty * SHAPE
  const flat = (p: V3): V3 => { const d = sub(p, e.at), z = -dot(d, back); return [(dot(d, right) / z / tx + 1) * COLS / 2, (1 - dot(d, up) / z / ty) * ROWS / 2, z] }
  bird.fill(0)
  net.clear()
  outline(net, f)
  let [inside, all, low, high, top, foot] = [0, 0, COLS, 0, ROWS, 0]
  for (let i = 0; i < net.n; i += FLOATS * 3) {
    const [a, b, c] = [0, 1, 2].map((k) => flat([net.data[i + k * FLOATS]!, net.data[i + k * FLOATS + 1]!, net.data[i + k * FLOATS + 2]!])) as [V3, V3, V3]
    // What is behind the lens is out of the picture as well: a small piece of her there counts as large as one right before it.
    if (Math.min(a[2], b[2], c[2]) < 0.3) { all += 1; continue }
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), big = Math.abs(area) / 2, mx = (a[0] + b[0] + c[0]) / 3, my = (a[1] + b[1] + c[1]) / 3
    all += big
    if (mx < 0 || mx > COLS || my < 0 || my > ROWS) continue
    inside += big
    if (big < 1e-7) continue
    const x0 = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]) - 0.5)), x1 = Math.min(COLS - 1, Math.floor(Math.max(a[0], b[0], c[0]) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]) - 0.5)), y1 = Math.min(ROWS - 1, Math.floor(Math.max(a[1], b[1], c[1]) - 0.5))
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const u = ((x + 0.5 - a[0]) * (c[1] - a[1]) - (y + 0.5 - a[1]) * (c[0] - a[0])) / area, v = ((b[0] - a[0]) * (y + 0.5 - a[1]) - (b[1] - a[1]) * (x + 0.5 - a[0])) / area
      if (u < 0 || v < 0 || u + v > 1) continue
      const near = 1 / (a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * v)
      if (near > bird[y * COLS + x]!) bird[y * COLS + x] = near
    }
  }
  // He: balls round the parts of him, his cheese and whoever sits on him, each once as it is and once a quarter of a wheel larger.
  him.fill(0)
  round.fill(0)
  his.clear()
  hero(his, { ...s }, w, shot)
  const { balls, cheese } = seenOf(s, his), rim: [V3, number][] = [0, 0.5, 0.85].flatMap((q) => Array.from({ length: q ? 14 : 1 }, (_, i): [V3, number] => { const a = (i / 14) * Math.PI * 2; return [add(add(cheese.o, cheese.x, Math.cos(a) * q), cheese.y, Math.sin(a) * q), 0.45] }))
  for (const [m, r] of [...balls, ...rim]) {
    const [x, y, z] = flat(m)
    if (z < 0.3) continue
    const px = ROWS / 2 / ty / z
    for (const [R, more] of [[r * px, false], [(r + CLEAR) * px, true]] as const) for (let b = Math.max(0, Math.floor(y - R)); b <= Math.min(ROWS - 1, y + R); b++) for (let a = Math.max(0, Math.floor(x - R)); a <= Math.min(COLS - 1, x + R); a++) if (Math.hypot(a + 0.5 - x, b + 0.5 - y) < R) { if (more) round[b * COLS + a] = 1; else him[b * COLS + a] = Math.max(him[b * COLS + a]!, 1 / z) }
  }
  let [area, his_, on, near] = [0, 0, 0, false]
  for (let i = 0; i < bird.length; i++) {
    if (him[i]) his_++
    if (!bird[i]) continue
    area++
    const x = i % COLS, y = Math.floor(i / COLS)
    low = Math.min(low, x); high = Math.max(high, x + 1); top = Math.min(top, y); foot = Math.max(foot, y + 1)
    if (round[i]) near = true
    if (him[i] && bird[i]! > him[i]!) on++
  }
  const m = middle(f), to = sub(m, e.at), far = Math.hypot(...to), hit = w.solid.ray(e.at, add(e.at, to, Math.max(0, 1 - 2.4 / far)))
  return { tick: s.tick, does: (s.cast[DAW] as { does: string }).does, is: playOf(s)?.is ?? '', area: area / bird.length, wide: area ? (high - low) / COLS : 0, on: his_ ? on / his_ : 0, near, out: all ? 1 - inside / all : 1, at: [(low + high) / 2 / COLS, (top + foot) / 2 / ROWS], far, hid: !!hit }
}

function ride(w: World, hand: Hand, from: string, at: Spot, minutes: number, seed: number): Ridden {
  const s = create(w, { seed, ride: 'wheel', at }), r = (s.game = game.begin(s, w, 0)) as Rules, out: Ridden = { hand, from, looks: [], bells: 0, cuts: [], ticks: 0, about: 0, leads: 0, seen: 0, gains: 0 }
  let seen: V3 | null = null, rests = { at: s.ride.at, tick: 0 }, cut: Ridden['cuts'][number] | null = null
  let told: { id: string; left: number } | null = null
  const rides = hand === 'bot' ? { next: () => game.bot(r, s, w), rang() {} } : novice(w, s, r, hand, seed, () => seen)
  for (let t = 0; t < minutes * 3600; t++) {
    const k = game.input!(r, s, w, rides.next(s.tick - rests.tick))
    step(w, s, k)
    game.step(r, s, w, k)
    if (s.fall || s.held || s.hang || Math.hypot(...sub(s.ride.at, rests.at)) > 1.2) rests = { at: s.ride.at, tick: s.tick }
    for (const m of s.moments) if (m.tick === s.tick && m.kind === 'bell' && r.struck?.tick === s.tick && r.struck.first) { out.bells++; rides.rang() }
    const g = r.guide, leads = /leads|waits/.test((s.cast[DAW] as { does: string }).does)
    if (g && told && told.id === g.id && leads && Math.abs(told.left - g.left) < 30) out.gains += told.left - g.left
    told = g ? { id: g.id, left: g.left } : null
    if (t % 2) continue
    const e = eyeOf(w, s, SHAPE, false, (own) => game.eye!(r, s, w, own, SHAPE)), shot = lens(e, 1000 * SHAPE, 1000), f = s.held === DAW ? null : her(w, s, shot)
    if (s.held !== DAW) out.ticks += 2
    seen = f && middle(f)
    const { inside, outside, wide } = f ? edges(f, e) : { inside: 0, outside: 0, wide: 0 }, cuts = wide > DOT / 2 && inside > (inside + outside) * TIP && outside > (inside + outside) * TIP
    if (inside && wide > DOT) out.about += 2
    if (/leads|waits/.test((s.cast[DAW] as { does: string }).does) && !s.fall && !s.held && !s.hang) { out.leads += 2; if (inside && !cuts) out.seen += 2 }
    if (!cuts) cut = null
    else if (cut) { cut.ticks += 2; cut.wide = Math.max(cut.wide, wide) }
    else out.cuts.push((cut = { from: s.tick, ticks: 2, does: (s.cast[DAW] as { does: string }).does, is: playOf(s)?.is ?? '', wide, note: note(s) }))
    if (t % 30 === 0 && f && inside) { const l = look(w, s, shot, f); if (l.area && l.wide > DOT) out.looks.push(l) }
  }
  return out
}

const [which = 'bells', minutes = '5', ...more] = process.argv.slice(2), v = more.includes('v'), shard = process.env.SHARD?.split('/').map(Number), only = more.find((m) => m.startsWith('of='))?.slice(3) ?? ''
if (shard) {
  const w = buildNow(game.map)
  let n = 0
  for (const hand of ALL) if (which === 'all' || which === hand) for (const id of PLACES) if (id.includes(only) && n++ % shard[1]! === shard[0]) process.stdout.write(JSON.stringify(ride(w, hand, id, w.spots[id]!, Number(minutes), n)) + '\n')
} else {
  const many = Math.max(1, Math.min(8, availableParallelism())), all: Ridden[] = []
  await Promise.all(Array.from({ length: many }, (_, i) => new Promise<void>((done) => {
    const p = spawn(process.execPath, [...process.execArgv, ...process.argv.slice(1)], { env: { ...process.env, SHARD: `${i}/${many}` }, stdio: ['ignore', 'pipe', 'inherit'] })
    let text = ''
    p.stdout.on('data', (d) => (text += d))
    p.on('close', () => { all.push(...text.split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l) as Ridden)); done() })
  })))
  const n = (x: number, d = 1): string => x.toFixed(d).padStart(7), pc = (x: number, d = 1): string => n(x * 100, d), share = (list: readonly Look[], is: (l: Look) => boolean): number => (list.length ? list.filter(is).length / list.length : 0)
  const at = (list: readonly number[], u: number): number => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * u))] ?? 0
  const row = (id: string, looks: readonly Look[], ticks: number, about: number, cuts: readonly Ridden['cuts'][number][], bells: number, leads = 0, seen = 0, gains = 0): string =>
    `${id.padEnd(16)}${n(looks.length, 0)}${pc(about / Math.max(1, ticks), 0)}${pc(looks.reduce((a, l) => a + l.area, 0) / Math.max(1, looks.length), 2)}${pc(at(looks.map((l) => l.area), 0.95))}${pc(at(looks.map((l) => l.wide), 0.5), 0)}${pc(at(looks.map((l) => l.wide), 0.95), 0)}${pc(share(looks, (l) => l.on > 0.002))}${pc(Math.max(0, ...looks.map((l) => l.on)), 0)}${pc(share(looks, (l) => l.near))}${pc(share(looks, (l) => l.out > TIP && l.out < 1 - TIP))}${pc(cuts.reduce((a, c) => a + c.ticks, 0) / Math.max(1, ticks))}${n(cuts.length, 0)}${n(Math.max(0, ...cuts.map((c) => c.ticks)) / 60, 2)}${pc(share(looks, (l) => l.hid))}${n(bells, 0)}${pc(leads / Math.max(1, ticks), 0)}${pc(seen / Math.max(1, leads), 0)}${n((gains / Math.max(1, leads)) * 60, 2)}`
  const head = ['looks', 'there', 'area', '95th', 'wide', '95th', 'on him', 'most', 'touch', 'cut', 'of all', 'times', 'longest', 'behind', 'bells', 'leads', 'seen', 'm/s'].map((h) => h.padStart(7)).join('')
  for (const hand of ALL) {
    const mine = all.filter((r) => r.hand === hand).sort((a, b) => (a.from < b.from ? -1 : 1))
    if (!mine.length) continue
    console.log(`\n${`${hand}, ${minutes} min`.padEnd(16)}${head}`)
    for (const r of mine) console.log(row(r.from, r.looks, r.ticks, r.about, r.cuts, r.bells, r.leads, r.seen, r.gains))
    const sum = (f: (r: Ridden) => number): number => mine.reduce((a, r) => a + f(r), 0), looks = mine.flatMap((r) => r.looks), cuts = mine.flatMap((r) => r.cuts)
    console.log(row('all', looks, sum((r) => r.ticks), sum((r) => r.about), cuts, sum((r) => r.bells), sum((r) => r.leads), sum((r) => r.seen), sum((r) => r.gains)))
    const every = sum((r) => r.ticks) / 30, all_ = (is: (l: Look) => boolean): string => ((looks.filter(is).length / every) * 100).toFixed(2)
    console.log(`of all ${every.toFixed(0)} looks of these rides she covers him in ${all_((l) => l.on > 0.002)} %, touches him in ${all_((l) => l.near)} %, and the edge cuts her in ${all_((l) => l.out > TIP && l.out < 1 - TIP)} %; ${sum((r) => r.bells)} bells. While she leads she sits in ${(share(looks.filter((l) => l.does === 'leads'), (l) => l.is === 'sits') * 100).toFixed(0)} % of them, is on her way to a perch in ${(share(looks.filter((l) => l.does === 'leads'), (l) => l.is === 'lands') * 100).toFixed(0)} %`)
    for (const does of new Set(looks.map((l) => l.does))) { const some = looks.filter((l) => l.does === does); console.log(row(`  ${does}`, some, sum((r) => r.ticks), some.length * 30, cuts.filter((c) => c.does === does), 0)) }
    if (v) for (const r of mine) {
      const [from, to] = [Number(process.env.FROM ?? 0) * 60, Number(process.env.TO ?? 1e9) * 60]
      for (const l of r.looks) if (l.tick >= from && l.tick <= to && (process.env.FROM || l.on > 0.002 || l.near || (l.out > TIP && l.out < 1 - TIP))) console.log(`  ${r.from} ${(l.tick / 60).toFixed(1)}s ${l.does.padEnd(8)}${l.is.padEnd(6)} wide ${pc(l.wide, 0)} at ${l.at.map((u) => (u * 100).toFixed(0)).join()} ${l.far.toFixed(0)} m${l.on > 0.002 ? `  ON HIM ${(l.on * 100).toFixed(0)}` : l.near ? '  touches' : ''}${l.out > TIP && l.out < 1 - TIP ? `  cut ${(l.out * 100).toFixed(0)}` : ''}${l.hid ? '  behind something' : ''}`)
      for (const c of r.cuts) if (c.from >= from && c.from <= to) console.log(`  ${r.from} ${(c.from / 60).toFixed(1)}s ${c.does.padEnd(8)}${c.is.padEnd(6)} the edge cuts her for ${(c.ticks / 60).toFixed(2)} s, ${(c.wide * 100).toFixed(0)} % wide  ${c.note}`)
    }
  }
}
