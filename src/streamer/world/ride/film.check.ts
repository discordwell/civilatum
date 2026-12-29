// node node_modules/tsx/dist/cli.mjs src/streamer/world/ride/film.check.ts OUT.png MAP SPOT KEYS EVERY [COLUMNS] [START] [RIDE] [BUGS]
//   KEYS  w:60,wd:30,.:20  what is held and for how many ticks, @:300 a car drives itself round the map's first loop, ~coast.along:300 he keeps to that way    EVERY  ticks between two pictures    START  leaves out what comes before
// A run as a sheet of small pictures, drawn in Node without a graphics card: twenty of them take a second. No ink, no water, plain light:
// it is for looking at how something moves, not at how it looks. Everybody awake is in it. Bash variables before it:
//   PLAY=bigCheese  with the rules and the eye of a game (KEYS may say bot:600)    HATS=box,party    LEVEL=2
//   TO=x,z/x,z/...  a line to follow: KEYS say to:600; or ring:600, along the ring road the way he looks; to_ and ring_ with Space held    V=8  how fast    SIDE=2  how far to its right
//   DO='shoot(s, [0, 2, 0], [60, 0, 0], 40)'  one of the calls of ride/index.ts before it begins
//   EYE=x,y,z,x,y,z  from the first point at the second; a height that begins with + is above the land    SIZE=960x540    AT=x,z,yaw  instead of the spot
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { deflateSync } from 'node:zlib'
import { FLOATS, Sink, cross, dot, stamp, sub, unit } from '../../deadwatch/ending/mesh'
import { buildNow } from '../land/build'
import { GAMES } from '../games'
import { lens } from '../land/lens'
import { live as moves } from '../land/stage'
import { MAPS } from '../maps'
import { heightAt } from '../solid'
import type { CarModel, Eye, Input, LooseKind, Prop, RGB, State, V3, Weather, World } from '../types'
import { drives, newDriver } from './drivers'
import { create, step } from './engine'
import { eyeOf } from './eye'
import * as ride_ from './index'
import { fallIn } from '../isle/sky'
import { follow, steer } from '../isle/steer'
import { along, whereOn } from '../places/ring/road'
import { eachLoose } from './loose'
import { skinAt } from './water'

const [W, H] = (process.env.SIZE ?? '480x270').split('x').map(Number) as [number, number]

/** One picture: triangles with a depth, in the light of the map. */
class Picture {
  rgb = new Uint8Array(W * H * 3)
  z = new Float32Array(W * H).fill(Infinity)
  private f: { o: V3; x: V3; y: V3; z: V3; k: number }
  private light: Weather
  constructor(eye: Eye, w: World, now?: Partial<Weather>) {
    this.light = { ...w.map.weather, ...now }
    const z = unit(sub(eye.aim, eye.at))
    const x = unit(cross(z, eye.up))
    this.f = { o: eye.at, x, y: cross(x, z), z, k: H / 2 / Math.tan(eye.wide / 2) }
    const { low, top } = this.light
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const u = Math.min(1, Math.max(0, 1 - (j / H) * 2))
      for (let c = 0; c < 3; c++) this.rgb[(j * W + i) * 3 + c] = 255 * (low[c]! + (top[c]! - low[c]!) * u)
    }
  }
  triangles(d: Float32Array, n: number, flat?: { sun: V3; y: number }, sieve = false): void {
    const { o, x, y, z, k } = this.f
    const { sun, glow, shade, low, haze } = this.light
    const s = unit(sun)
    const p: V3[] = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]
    for (let i = 0; i < n; i += FLOATS * 3) {
      for (let c = 0; c < 3; c++) {
        const q = i + c * FLOATS
        let v: V3 = [d[q]!, d[q + 1]!, d[q + 2]!]
        if (flat) v = [v[0] - (s[0] / s[1]) * (v[1] - flat.y), flat.y + 0.03, v[2] - (s[2] / s[1]) * (v[1] - flat.y)]
        const r = sub(v, o)
        p[c] = [dot(r, x), dot(r, y), dot(r, z)]
      }
      if (p.every((v) => v[2] < 0.1)) continue
      const light = Math.max(0, d[i + 3]! * s[0] + d[i + 4]! * s[1] + d[i + 5]! * s[2])
      const pale = Math.min(0.9, Math.max(0, (p[0]![2] - haze[0]) / (haze[1] - haze[0])))
      const tint = [0, 1, 2].map((c) => {
        // The cheese's paint is a code for the shader (roll/shaders.ts).
        const own = d[i + 9]! === 2 && d[i + 8]! > 0.9 && d[i + 6]! < 0.3 ? [1, 0.76, 0.2][c]! : d[i + 6 + c]!
        const base = flat ? 0.38 * Math.min(1, low[1]! * 3) : d[i + 9]! === 33 || d[i + 9]! === 3 ? own : own * (shade[c]! + (glow[c]! - shade[c]!) * light)
        return 255 * Math.min(1, base * (1 - pale) + low[c]! * pale)
      }) as unknown as RGB
      const poly = clip(p).map((v) => [W / 2 + (v[0] / v[2]) * k, H / 2 - (v[1] / v[2]) * k, 1 / v[2]] as const)
      for (let c = 2; c < poly.length; c++) this.fill(poly[0]!, poly[c - 1]!, poly[c]!, tint, sieve)
    }
  }
  private fill(a: readonly number[], b: readonly number[], c: readonly number[], tint: RGB, sieve: boolean): void {
    const all = (b[0]! - a[0]!) * (c[1]! - a[1]!) - (b[1]! - a[1]!) * (c[0]! - a[0]!)
    if (Math.abs(all) < 1e-4) return
    const [x0, x1] = [Math.max(0, Math.ceil(Math.min(a[0]!, b[0]!, c[0]!) - 0.5)), Math.min(W - 1, Math.floor(Math.max(a[0]!, b[0]!, c[0]!) - 0.5))]
    const [y0, y1] = [Math.max(0, Math.ceil(Math.min(a[1]!, b[1]!, c[1]!) - 0.5)), Math.min(H - 1, Math.floor(Math.max(a[1]!, b[1]!, c[1]!) - 0.5))]
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      if (sieve && (i + j) % 2) continue
      const [px, py] = [i + 0.5 - a[0]!, j + 0.5 - a[1]!]
      const u = (px * (c[1]! - a[1]!) - py * (c[0]! - a[0]!)) / all
      const v = ((b[0]! - a[0]!) * py - (b[1]! - a[1]!) * px) / all
      if (u < 0 || v < 0 || u + v > 1) continue
      const depth = 1 / (a[2]! + (b[2]! - a[2]!) * u + (c[2]! - a[2]!) * v)
      const at = j * W + i
      if (depth >= this.z[at]!) continue
      this.z[at] = depth
      this.rgb.set(tint, at * 3)
    }
  }
}
/** What is left of a triangle in front of the eye. */
function clip(p: readonly V3[]): V3[] {
  const out: V3[] = []
  for (let i = 0; i < 3; i++) {
    const [a, b] = [p[i]!, p[(i + 1) % 3]!]
    if (a[2] >= 0.1) out.push(a)
    if (a[2] >= 0.1 !== b[2] >= 0.1) {
      const u = (0.1 - a[2]) / (b[2] - a[2])
      out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 0.1])
    }
  }
  return out
}

/** The land as triangles, painted in squares so that one sees it move. */
function landOf({ land }: World): Sink {
  const s = new Sink()
  const at = (i: number, j: number): V3 => [i * land.cell - land.half, land.y[j * land.side + i]!, j * land.cell - land.half]
  for (let j = 0; j < land.side - 1; j++) for (let i = 0; i < land.side - 1; i++) {
    const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)]
    if (Number.isNaN(a[1] + b[1] + c[1] + d[1])) continue
    const k = (j * land.side + i) * 3
    const dark = (i + j) % 2 ? 0.93 : 1
    const tint: RGB = [land.tint[k]! * dark, land.tint[k + 1]! * dark, land.tint[k + 2]! * dark]
    for (const [q, r] of [[d, b], [c, d]] as const) {
      const n = unit(cross(sub(q, a), sub(r, a)))
      s.room(3)
      for (const v of [a, q, r]) s.corner(v[0], v[1], v[2], n[0], Math.abs(n[1]), n[2], tint, 0)
    }
  }
  return s
}
/** Water, 60 m round him: as a sieve, so that one sees what is under it. */
function waterOf(w: World, s: State, out: Sink): void {
  out.clear()
  const [x0, z0] = [Math.round(s.ride.at[0] / 3) * 3, Math.round(s.ride.at[2] / 3) * 3]
  const y = (x: number, z: number): number => skinAt(w, s, x, z) ?? NaN
  for (let i = -20; i < 20; i++) for (let j = -20; j < 20; j++) {
    const [a, b, c, d] = ([[0, 0], [3, 0], [3, 3], [0, 3]] as const).map(([p, q]): V3 => [x0 + i * 3 + p, y(x0 + i * 3 + p, z0 + j * 3 + q), z0 + j * 3 + q])
    if (![a, b, c, d].every((v) => Number.isFinite(v![1]))) continue
    out.quad(a!, b!, c!, d!, [0, 1, 0], (i + j) % 2 ? [0.2, 0.62, 0.9] : [0.26, 0.68, 0.94], 0)
  }
}
/** Every copy of every prop as triangles: `wide` numbers for each. */
function copiesOf(list: readonly { prop: Prop; at: Float32Array; n: number }[], wide = 15): Sink {
  const [out, one] = [new Sink(), new Sink()]
  for (const c of list) {
    one.clear()
    c.prop.draw(one)
    for (let i = 0; i < c.n; i++) {
      const a = c.at.subarray(i * wide, i * wide + wide)
      out.room(one.n / FLOATS)
      for (let q = 0; q < one.n; q += FLOATS) {
        const e = one.data
        const v = (k: number, m: number): number => a[3 + k]! * e[q + m]! + a[6 + k]! * e[q + m + 1]! + a[9 + k]! * e[q + m + 2]!
        out.corner(a[0]! + v(0, 0), a[1]! + v(1, 0), a[2]! + v(2, 0), v(0, 3), v(1, 3), v(2, 3), [e[q + 6]!, e[q + 7]!, e[q + 8]!], 0)
      }
    }
  }
  return out
}

function png(width: number, height: number, rgb: Uint8Array): Buffer {
  const raw = Buffer.alloc(height * (width * 3 + 1))
  for (let j = 0; j < height; j++) raw.set(rgb.subarray(j * width * 3, (j + 1) * width * 3), j * (width * 3 + 1) + 1)
  const table = Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1
    return n >>> 0
  })
  const part = (kind: string, body: Buffer): Buffer => {
    const data = Buffer.concat([Buffer.from(kind), body])
    let c = 0xffffffff
    for (const b of data) c = table[(c ^ b) & 255]! ^ (c >>> 8)
    const [size, sum] = [Buffer.alloc(4), Buffer.alloc(4)]
    size.writeUInt32BE(body.length)
    sum.writeUInt32BE((c ^ 0xffffffff) >>> 0)
    return Buffer.concat([size, data, sum])
  }
  const head = Buffer.alloc(13)
  head.writeUInt32BE(width, 0)
  head.writeUInt32BE(height, 4)
  head.set([8, 2, 0, 0, 0], 8)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', deflateSync(raw)), part('IEND', Buffer.alloc(0))])
}

/** ~<way>: he holds W and keeps to that line. */
function follows(w: World, s: State, id: string): Input {
  const p = w.ways[id]!.points
  const [{ at, yaw }, lean] = [s.ride, s.ride.kind === 'wheel' ? s.ride.lean : 0]
  let [k, best] = [0, Infinity]
  p.forEach((q, i) => {
    const d = Math.hypot(q[0] - at[0], q[2] - at[2]) + Math.abs(q[1] - at[1]) * 2
    if (d < best) [k, best] = [i, d]
  })
  const q = p[Math.min(p.length - 1, k + 2)]!
  const off = Math.atan2(at[2] - q[2], q[0] - at[0]) - yaw
  return { drive: 1, lean: Math.max(-1, Math.min(1, -Math.atan2(Math.sin(off), Math.cos(off)) * 2.4 - lean * 1.1)) }
}
const keysOf = (k: string): Input => ({ drive: Number(k.includes('w')) - Number(k.includes('s')), lean: Number(k.includes('d')) - Number(k.includes('a')),
  jump: k.includes('_'), squeak: k.includes('e') })

const jobs = process.argv.slice(2).join(' ').split(' + ')
const kinds = new Map<LooseKind, Sink>()
const worlds = new Map<string, { w: World; still: Sink[] }>()
for (const job of jobs) {
  const [to, map, spot, keys, every, columns = '4', start = '0', ride = 'wheel', bugs = ''] = job.split(' ')
  let it = worlds.get(map!)
  if (!it) {
    const w = buildNow(MAPS[map!]!)
    worlds.set(map!, (it = { w, still: [landOf(w), copiesOf(w.copies)] }))
  }
  const { w, still } = it
  const [ax, az, ayaw] = (process.env.AT ?? '').split(',').map(Number)
  const at = process.env.AT ? { at: [ax!, heightAt(w.land, ax!, az!), az!] as V3, yaw: ayaw! } : w.spots[spot!] ?? w.spots.start!
  const s: State = create(w, { seed: 1, ride: ride as 'wheel' | CarModel, at, bugs: bugs.split(',').filter(Boolean), found: (process.env.HATS ?? '').split(',').filter(Boolean) })
  if (spot!.startsWith('sky:')) fallIn(s, ...(spot!.slice(4).split(':').map(Number) as [number, number]))
  if (process.env.DO) new Function('ride', 's', 'w', `with (ride) { ${process.env.DO} }`)(ride_, s, w)
  const game = await GAMES[process.env.PLAY ?? '']?.()
  if (game) s.game = game.begin(s, w, Number(process.env.LEVEL ?? 0))
  const from = process.env.EYE?.split(',')
  const point = (i: number): V3 => {
    const [x, y, z] = [Number(from![i]), from![i + 1]!, Number(from![i + 2])]
    return [x, Number(y) + (y.startsWith('+') ? heightAt(w.land, x, z) : 0), z]
  }
  const fixed: Eye | null = from ? { at: point(0), aim: point(3), up: [0, 1, 0], wide: 0.86 } : null
  const plan = keys!.split(',').flatMap((p) => Array.from({ length: Number(p.split(':')[1]) }, () => p.split(':')[0]!))
  const shots: Uint8Array[] = []
  const [live, water] = [new Sink(), new Sink()]
  const way = Object.values(w.ways).find((v) => v.loop) ?? Object.values(w.ways)[0]!
  const me = newDriver(1, 1)
  const line = (process.env.TO ?? '').split('/').filter(Boolean).map((p): V3 => [Number(p.split(',')[0]), 0, Number(p.split(',')[1])])
  let next = 0
  const guided = (k: string): Input => {
    const v = Number(process.env.V ?? 8)
    if (k === 'to') return steer(s, line[(next = follow(line, s.ride.at, next, 4))]!, v)
    const here = whereOn(s.ride.at[0], s.ride.at[2])
    const forth = Math.cos(along(here.s).yaw - s.ride.yaw) > 0 ? 1 : -1
    const p = along(here.s + forth * 8, Number(process.env.SIDE ?? 0))
    return steer(s, [p.x, 0, p.z], v)
  }
  plan.forEach((k, i) => {
    const input = k === '@' && s.ride.kind === 'car' ? drives(way, me, s.ride, s.tick) : k === 'bot' && game ? game.bot(s.game, s, w) : k[0] === '~' ? follows(w, s, k.slice(1))
      : k.startsWith('to') || k.startsWith('ring') ? { ...guided(k.replace(/[_e]$/, '')), jump: k.endsWith('_'), squeak: k.endsWith('e') } : keysOf(k)
    const keys = game?.input?.(s.game, s, w, input) ?? input
    if (!game?.holds?.(s.game, s)) step(w, s, keys)
    game?.step(s.game, s, w, keys)
    const eye = fixed ?? eyeOf(w, s, W / H, false, game?.eye && ((own) => game.eye!(s.game, s, w, own)))
    if (i + 1 < Number(start) || (i + 1) % Number(every)) return
    const p = new Picture(eye, w, game?.look?.(s.game, s, w)?.weather)
    for (const t of still) p.triangles(t.data, t.n)
    for (const b of w.blocks) p.triangles(b.data, b.data.length)
    const flown = copiesOf(w.actors.flatMap((a) => (s.cast[a.id] !== undefined && a.copies?.(s.cast[a.id])) || []), 12)
    p.triangles(flown.data, flown.n)
    const shot = lens(eye, W, H)
    moves(live, w, s, shot, game?.draw && ((sink) => game.draw!(s.game, sink, s, w, shot)))
    // The painter draws what is loose by itself.
    eachLoose(w, s, (kind, f) => {
      if (Math.hypot(f.o[0] - eye.at[0], f.o[2] - eye.at[2]) > 130) return
      let one = kinds.get(kind)
      if (!one) kinds.set(kind, (one = new Sink())), kind.draw(one)
      stamp(live, one, f)
    })
    p.triangles(live.data, live.n)
    const under = w.solid.under(s.ride.at[0], s.ride.at[1] + 0.3, s.ride.at[2])
    if (under) p.triangles(live.data, live.n, { sun: w.map.weather.sun, y: under.y })
    waterOf(w, s, water)
    p.triangles(water.data, water.n, undefined, true)
    shots.push(p.rgb)
    const { ride: r, fall: f } = s
    const said = s.moments.filter((m) => s.tick - m.tick < Number(every)).map((m) => `${m.kind}${m.what ? `:${m.what}` : ''} ${m.power.toFixed(2)}`).join(', ')
    if (said || f || shots.length % 5 === 0) console.log(`${String(shots.length).padStart(3)} ${String(i + 1).padStart(4)} ${k.padEnd(3)} at ${r.at.map((v) => v.toFixed(2)).join(' ')} yaw ${r.yaw.toFixed(2)} v ${r.v.toFixed(1)} side ${r.side.toFixed(1)} vy ${r.vy.toFixed(1)}${
      r.kind === 'wheel' ? ` lean ${r.lean.toFixed(2)} air ${r.air} lip ${r.lip}` : ''} ${f ? `${f.kind} ${s.tick - f.tick}` : ''} ${s.rail?.id ?? ''} ${said}`)
  })
  const [cols, rows] = [Number(columns), Math.ceil(shots.length / Number(columns))]
  const sheet = new Uint8Array(cols * W * rows * H * 3).fill(255)
  shots.forEach((rgb, n) => {
    const [x, y] = [(n % cols) * W, Math.floor(n / cols) * H]
    for (let j = 0; j < H - 2; j++) sheet.set(rgb.subarray(j * W * 3, (j * W + W - 2) * 3), ((y + j) * cols * W + x) * 3)
  })
  mkdirSync(dirname(to!), { recursive: true })
  writeFileSync(to!, png(cols * W, rows * H, sheet))
  console.log(to)
}
