// node node_modules/tsx/dist/cli.mjs src/streamer/world/games/trailWest/film.check.ts NAME KEYS EVERY [COLUMNS] [START]
//   KEYS  w:60,wd:30,_:20,.:20,bot:300  what is held and for how many ticks    EVERY  ticks between two pictures    START  leaves out what comes before
// A trip as a sheet of pictures in .shots/NAME.png, drawn in Node in two seconds, as the machine of 1985 shows it: big dots, sixteen colours,
// ink, one shadow, and the words over it. The page's painter (draw/) is finer; this is for looking at what happens.
// Bash variables before it: LEVEL=2  SEED=3  BUGS=riverFloor  KEPT='{"best":6}'  FROM=river  BIG=1  PAL=ega
import { writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'
import { FLOATS, Sink, cross, dot, stamp, sub, unit } from '../../../deadwatch/ending/mesh'
import { unpacked } from '../../land/blocks'
import { buildNow } from '../../land/build'
import { lens } from '../../land/lens'
import { create, step } from '../../ride'
import { toFrame } from '../../ride/turns'
import { live as moves } from '../../land/stage'
import { game } from './index'
import { afloat } from './game'
import { WATER } from './course'
import { screen } from './screen'
import type { Run } from './run'
import type { Eye, Input, State, V3, Weather } from '../../types'

const [GW, GH, SS] = [240, 135, 2]
const [W, H] = [GW * SS, GH * SS]
const hex = (n: number) => [(n >> 16) & 255, (n >> 8) & 255, n & 255]
const PALS: Record<string, number[][]> = {
  ega: [0, 0xaa, 0xaa00, 0xaaaa, 0xaa0000, 0xaa00aa, 0xaa5500, 0xaaaaaa, 0x555555, 0x5555ff, 0x55ff55, 0x55ffff, 0xff5555, 0xff55ff, 0xffff55, 0xffffff].map(hex),
  new: [0x17111f, 0xfdf6e0, 0x2c2f8c, 0x4a7ee0, 0x9ad8f2, 0x1d6a3c, 0x58ac3e, 0xbfdd58, 0xf8da4e, 0xeb8c30, 0x8b4c2b, 0x4b2a2d, 0xd23a36, 0xf19c97, 0x7b4a9c, 0x928d99].map(hex),
}
const PAL = PALS[process.env.PAL ?? 'new']!
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5)
const near = new Map<number, number>()
function nearest(r: number, g: number, b: number): number {
  const key = ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2)
  let k = near.get(key)
  if (k !== undefined) return k
  let best = 1e9
  k = 0
  PAL.forEach((p, i) => {
    const [x, y, z] = [r - p[0]!, g - p[1]!, b - p[2]!]
    const e = x * x * 0.3 + y * y * 0.6 + z * z * 0.2
    if (e < best) { best = e; k = i }
  })
  near.set(key, k)
  return k
}

class Picture {
  rgb = new Float32Array(W * H * 3)
  z = new Float32Array(W * H).fill(1e9)
  f: { o: V3; x: V3; y: V3; z: V3; k: number }
  constructor(eye: Eye, readonly light: Weather) {
    const z = unit(sub(eye.aim, eye.at)), x = unit(cross(z, eye.up))
    this.f = { o: eye.at, x, y: cross(x, z), z, k: H / 2 / Math.tan(eye.wide / 2) }
    const level = H / 2 + (z[1] / Math.hypot(z[0], z[2])) * this.f.k
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const u = Math.min(1, Math.max(0, (level - j) / (H * 0.45)))
      for (let c = 0; c < 3; c++) this.rgb[(j * W + i) * 3 + c] = 255 * (light.low[c]! + (light.top[c]! - light.low[c]!) * u)
    }
    const disc = light.disc ?? light.sun, l = unit(disc)
    const [a, b, c] = [dot(l, x), dot(l, this.f.y), dot(l, z)]
    if (c > 0.05 && light.disc) {
      const [cx, cy, r] = [W / 2 + (a / c) * this.f.k, H / 2 - (b / c) * this.f.k, H * 0.09]
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if ((i - cx) ** 2 + (j - cy) ** 2 < r * r) this.rgb.set([255, 255, 85], (j * W + i) * 3)
    }
  }
  triangles(d: Float32Array, n: number, flat?: number): void {
    const { o, x, y, z, k } = this.f
    const { sun, glow, shade, low, haze } = this.light
    const s = unit(sun)
    for (let i = 0; i < n; i += FLOATS * 3) {
      const p: V3[] = []
      for (let c = 0; c < 3; c++) {
        const q = i + c * FLOATS
        let v: V3 = [d[q]!, d[q + 1]!, d[q + 2]!]
        if (flat !== undefined) v = [v[0] - (s[0] / s[1]) * (v[1] - flat), flat + 0.08, v[2] - (s[2] / s[1]) * (v[1] - flat)]
        const r = sub(v, o)
        p.push([dot(r, x), dot(r, y), dot(r, z)])
      }
      if (p.every((v) => v[2] < 0.1)) continue
      const own = d[i + 9]! === 3 || d[i + 9] === 33
      if (own && flat !== undefined) continue
      const l = own ? 1 : Math.max(0, d[i + 3]! * s[0] + d[i + 4]! * s[1] + d[i + 5]! * s[2]) > 0.25 ? 1 : 0
      const pale = Math.min(0.85, Math.max(0, (p[0]![2] - haze[0]) / (haze[1] - haze[0])))
      const tint = [0, 1, 2].map((c) => flat !== undefined ? 0 : 255 * Math.min(1, d[i + 6 + c]! * (own ? 1 : shade[c]! + (glow[c]! - shade[c]!) * l) * (1 - pale) + low[c]! * pale))
      const poly = clip(p).map((v) => [W / 2 + (v[0] / v[2]) * k, H / 2 - (v[1] / v[2]) * k, 1 / v[2]])
      for (let c = 2; c < poly.length; c++) this.fill(poly[0]!, poly[c - 1]!, poly[c]!, tint, flat !== undefined)
    }
  }
  fill(a: number[], b: number[], c: number[], tint: number[], dark: boolean): void {
    const all = (b[0]! - a[0]!) * (c[1]! - a[1]!) - (b[1]! - a[1]!) * (c[0]! - a[0]!)
    if (Math.abs(all) < 1e-4) return
    const [x0, x1] = [Math.max(0, Math.ceil(Math.min(a[0]!, b[0]!, c[0]!) - 0.5)), Math.min(W - 1, Math.floor(Math.max(a[0]!, b[0]!, c[0]!) - 0.5))]
    const [y0, y1] = [Math.max(0, Math.ceil(Math.min(a[1]!, b[1]!, c[1]!) - 0.5)), Math.min(H - 1, Math.floor(Math.max(a[1]!, b[1]!, c[1]!) - 0.5))]
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const [px, py] = [i + 0.5 - a[0]!, j + 0.5 - a[1]!]
      const u = (px * (c[1]! - a[1]!) - py * (c[0]! - a[0]!)) / all, v = ((b[0]! - a[0]!) * py - (b[1]! - a[1]!) * px) / all
      if (u < 0 || v < 0 || u + v > 1) continue
      const depth = 1 / (a[2]! + (b[2]! - a[2]!) * u + (c[2]! - a[2]!) * v), at = j * W + i
      if (depth >= this.z[at]!) continue
      if (dark) {
        if (depth < this.z[at]! - 1.2) continue
        this.z[at] = depth
        for (let q = 0; q < 3; q++) this.rgb[at * 3 + q] *= [0.55, 0.55, 0.68][q]!
        continue
      }
      this.z[at] = depth
      this.rgb.set(tint, at * 3)
    }
  }
  /** Small, inked, in sixteen colours. */
  old(raw: boolean): Uint8Array {
    const out = new Uint8Array(GW * GH * 3)
    const dz = (i: number, j: number) => { let m = 1e9; for (let b = 0; b < SS; b++) for (let a = 0; a < SS; a++) m = Math.min(m, this.z[(j * SS + b) * W + i * SS + a]!); return m }
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const c = [0, 0, 0]
      for (let b = 0; b < SS; b++) for (let a = 0; a < SS; a++) for (let q = 0; q < 3; q++) c[q]! += this.rgb[((j * SS + b) * W + i * SS + a) * 3 + q]! / (SS * SS)
      const me = dz(i, j)
      let ink = false
      if (me < 70) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const [x, y] = [i + a!, j + b!]
        if (x < 0 || y < 0 || x >= GW || y >= GH) continue
        const other = dz(x, y), back = i - a! >= 0 && i - a! < GW && j - b! >= 0 && j - b! < GH ? dz(i - a!, j - b!) : me
        // Farther side of an edge that is no slope.
        if (1 / other - 2 / me + 1 / back > 0.035 / me && me - other > 0.35) ink = true
      }
      const at = (j * GW + i) * 3
      if (raw) { out.set(ink ? [20, 15, 30] : c.map((v) => Math.min(255, v)), at); continue }
      const n = BAYER[(j % 4) * 4 + (i % 4)]! * 62
      const [r, g, b] = c.map((v) => Math.max(0, Math.min(255, v + n)))
      out.set(ink ? PAL[0]! : PAL[nearest(r!, g!, b!)]!, at)
    }
    return out
  }
}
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
const map = game.maps?.(Number(process.env.LEVEL ?? 0)) ?? game.map
const w = buildNow(map)
const still = new Sink()
{
  const { land } = w
  const at = (i: number, j: number): V3 => [i * land.cell - land.half, land.y[j * land.side + i]!, j * land.cell - land.half]
  for (let j = 0; j < land.side - 1; j++) for (let i = 0; i < land.side - 1; i++) {
    const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)]
    if (Number.isNaN(a[1] + b[1] + c[1] + d[1])) continue
    const tint = [0, 1, 2].map((q) => land.tint[(j * land.side + i) * 3 + q]!) as unknown as V3
    for (const [q, r] of [[d, b], [c, d]] as const) {
      still.room(3)
      for (const v of [a, q, r]) still.corner(v[0], v[1], v[2], 0, 1, 0, tint, 3)
    }
  }
  for (const r of w.waters) {
    const [x0, z0, x1, z1] = r.box ?? [-330, -330, 330, 330]
    for (let x = x0; x < x1; x += 2) for (let z = z0; z < z1; z += 2) if (r.inside(x + 1, z + 1)) still.quad([x, r.y, z], [x, r.y, z + 2], [x + 2, r.y, z + 2], [x + 2, r.y, z], [0, 1, 0], [0.333, 0.333, 1], 3)
  }
  const one = new Sink()
  for (const c of w.copies) {
    one.clear()
    c.prop.draw(one)
    for (let i = 0; i < c.n; i++) {
      const a = c.at.subarray(i * 15, i * 15 + 15), e = one.data
      still.room(one.n / FLOATS)
      const v = (q: number, k: number, m: number): number => a[3 + k]! * e[q + m]! + a[6 + k]! * e[q + m + 1]! + a[9 + k]! * e[q + m + 2]!
      for (let q = 0; q < one.n; q += FLOATS) still.corner(a[0]! + v(q, 0, 0), a[1]! + v(q, 1, 0), a[2]! + v(q, 2, 0), v(q, 0, 3), v(q, 1, 3), v(q, 2, 3), [e[q + 6]!, e[q + 7]!, e[q + 8]!], e[q + 9]!)
    }
  }
}
const [name, keys, every, cols = '4', start = '0'] = process.argv.slice(2)
const s: State = create(w, { ride: game.ride, seed: Number(process.env.SEED ?? 1), bugs: (process.env.BUGS ?? '').split(',').filter(Boolean) })
const r = (s.game = game.begin(s, w, Number(process.env.LEVEL ?? 0), process.env.KEPT ? JSON.parse(process.env.KEPT) : undefined)) as Run
if (process.env.FROM === 'river') afloat(r, s, 9)
const plan = keys!.split(',').flatMap((p) => Array.from({ length: Number(p.split(':')[1]) }, () => p.split(':')[0]!))
const shots: Uint8Array[] = []
const sink = new Sink()
const one = new Sink()
const built = w.blocks.map(unpacked)
plan.forEach((k, i) => {
  const has = (c: string) => Number(k.includes(c))
  const input: Input = k === 'bot' ? game.bot(r, s, w) : { drive: has('w') - has('s'), lean: has('d') - has('a'), jump: !!has('_'), squeak: !!has('e') }
  const own = game.input?.(r, s, w, input) ?? input
  step(w, s, own)
  game.step(r, s, w, own)
  const eye = game.eye!(r, s, w, { at: [0, 0, 0], aim: [0, 0, 0], up: [0, 1, 0], wide: 0.86 }, 1054 / 593)!
  if (i + 1 < Number(start) || (i + 1) % Number(every)) return
  const light = { ...w.map.weather, ...game.look?.(r, s, w)?.weather }
  const p = new Picture(eye, light)
  p.triangles(still.data, still.n)
  for (const d of built) p.triangles(d, d.length)
  const shot = lens(eye, 1054, 593)
  const hero = moves(sink, w, s, shot, (a) => game.draw!(r, a, s, w, shot), (a) => game.hero!(r, a, s, w, shot)) * FLOATS
  const moved = new Map(s.loose.map((l) => [l.i, l]))
  w.loose.forEach((l, i) => {
    const { at, q } = moved.get(i) ?? l
    one.clear()
    l.kind.draw(one)
    stamp(sink, one, toFrame(q, at))
  })
  p.triangles(sink.data, sink.n)
  const under = w.solid.under(s.ride.at[0], s.ride.at[1] + 1, s.ride.at[2])?.y ?? 0
  p.triangles(sink.data, sink.n, Math.max(under, Math.abs(s.ride.at[0]) < 100 && under < WATER ? WATER : -99))
  void hero
  const out = p.old(!!process.env.RAW)
  screen(r, s, shot, [GW, 150], (x, y, c) => { if (x >= 0 && y >= 0 && x < GW && y < 150) out.set(hex(c), (Math.min(GH - 1, Math.floor(y * GH / 150)) * GW + x) * 3) })
  shots.push(out)
})
const K = process.env.BIG ? 4 : 2
const C = Math.min(Number(cols), shots.length), R = Math.ceil(shots.length / C), G = 4
const [SW, SH] = [C * (GW * K + G) - G, R * (GH * K + G) - G]
const rgb = new Uint8Array(SW * SH * 3).fill(40)
shots.forEach((p, n) => {
  const [ox, oy] = [(n % C) * (GW * K + G), Math.floor(n / C) * (GH * K + G)]
  for (let j = 0; j < GH * K; j++) for (let i = 0; i < GW * K; i++) for (let q = 0; q < 3; q++)
    rgb[((oy + j) * SW + ox + i) * 3 + q] = p[(Math.floor(j / K) * GW + Math.floor(i / K)) * 3 + q]!
})
const raw = Buffer.alloc(SH * (SW * 3 + 1))
for (let j = 0; j < SH; j++) raw.set(rgb.subarray(j * SW * 3, (j + 1) * SW * 3), j * (SW * 3 + 1) + 1)
const table = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0 })
const part = (kind: string, body: Buffer) => {
  const data = Buffer.concat([Buffer.from(kind), body])
  let c = 0xffffffff
  for (const b of data) c = table[(c ^ b) & 255]! ^ (c >>> 8)
  const [size, sum] = [Buffer.alloc(4), Buffer.alloc(4)]
  size.writeUInt32BE(body.length); sum.writeUInt32BE((c ^ 0xffffffff) >>> 0)
  return Buffer.concat([size, data, sum])
}
const head = Buffer.alloc(13)
head.writeUInt32BE(SW, 0); head.writeUInt32BE(SH, 4); head.set([8, 2, 0, 0, 0], 8)
writeFileSync(`.shots/${name}.png`, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', deflateSync(raw)), part('IEND', Buffer.alloc(0))]))
console.log(`.shots/${name}.png ${SW}x${SH}, ${shots.length} pictures; ${r.now} tick ${s.tick} rounds ${r.rounds} most ${r.most}; triangles ${sink.n / FLOATS / 3}`)
