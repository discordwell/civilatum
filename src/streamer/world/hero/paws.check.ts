// node node_modules/tsx/dist/cli.mjs src/streamer/world/hero/paws.check.ts [gaits] [tour] [rides]      LIST=1 names each picture  DRAW=<folder> draws the worst of them  KEEP=<file> of outline.check.ts: asks the pictures in there too
// Where his paws are, on the alp, seen from twelve sides at once. From beside him his near arm was lost in the fur of his belly, and out of it hung a paw, between his belly and his feet, pink and by itself (two art directors, 2027-01-02). So no hand and no forearm
// is ever in there, from any side, nor his bare tail; and a hand one sees has an arm. What is drawn is asked, and not the pose. Without a word behind it: all of it, on as many processors as there are (half a minute).
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { fileURLToPath } from 'node:url'
import { Sink } from '../../deadwatch/ending/mesh'
import { game, type Rules } from '../games/alp'
import { buildNow } from '../land/build'
import { lens } from '../land/lens'
import { himself } from '../land/stage'
import { create, eyeOf, step } from '../ride'
import type { Eye, Shot, State, V3, Wheel, World } from '../types'
import { framesOf } from './bones'
import { cornersOf, picture, type Picture } from './outline'

const SIDES = 12, HIGH = 110
/** So much of a hand, of what one sees of one that is whole. */
const MUCH = 0.22

/** What is wrong in one picture: how much of a hand or a forearm is between his belly and his feet, and how much of a hand is seen without its arm; 1 is a whole hand. */
export interface Paws { between: number; alone: number; /** The same of his bare tail. */ tail: number }
function pawsOf(sink: Sink, shot: Shot): [Paws, Picture] | null {
  const f = framesOf(sink)
  if (!f) return null
  const all = cornersOf(sink, (bone) => bone > 3), pic = picture(all, shot, HIGH), at = (p: V3): [number, number] | null => { const q = shot.see(p); return q && pic.put(q) }
  const body = f[4]!, size = Math.hypot(...body.x), sole = [f[7]!, f[8]!].map((g) => at(g.o)), middle = at(body.o)
  if (!middle || !sole[0] || !sole[1]) return null
  // In a fall his feet are over him, and then there is no such place.
  if (sole[0][1] + sole[1][1] < 2 * middle[1]) return null
  // Half his height: how long a measure of his is in this picture, and with it how much of it a hand takes.
  const over = at([body.o[0], body.o[1] + size, body.o[2]])!, unit = Math.hypot(over[0] - middle[0], over[1] - middle[1]), hand = Math.PI * (0.15 * unit) ** 2
  // From so far under his middle on, his belly and both his soles, with a line drawn round them: for a hand all of the lower half of him, and for a forearm what is under his belly, for across his flank it may go.
  const hull = (from: number) => round([...Array.from({ length: 13 }, (_, i): [number, number] => { const a = (i * Math.PI) / 12; return [0.44 * Math.cos(a), 0.5 * Math.sin(a)] }).filter(([, y]) => y >= from).map(([x, y]): [number, number] => [middle[0] + x * unit, middle[1] + y * unit]), sole[0]!, sole[1]!])
  const half = hull(0), under = hull(0.3)
  let between = 0, tail = 0
  const deep = shot.see(body.o)!.far
  const seen = [[0, 0], [0, 0]]
  for (let y = 0; y < pic.h; y++) for (let x = 0; x < pic.w; x++) {
    const i = pic.first[y * pic.w + x]!
    if (i < 0) continue
    const { part, u } = all[i]!
    // (From behind it may hang there: that is where it grows. But nobody looks at it between his legs.)
    if (part === 21 && within(half, x, y) && shot.see(all[i]!.at)!.far > deep) tail++
    const paw = part === 5 || part === 6, fore = (part === 9 || part === 12) && u > 1.05
    if (!paw && !fore) continue
    seen[part === 5 || part === 9 ? 0 : 1]![paw ? 0 : 1]++
    if (within(paw ? half : under, x, y)) between++
  }
  return [{ between: between / hand, tail: tail / hand, alone: Math.max(...seen.map(([paw, fore]) => (paw! > MUCH * hand && fore! < 0.3 * paw! ? paw! / hand : 0))) }, pic]
}
/** The smallest line without a dent round these points; and is this one inside of it? */
function round(all: [number, number][]): [number, number][] {
  const p = [...all].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (q: [number, number][]) => q.reduce<[number, number][]>((o, c) => {
    while (o.length > 1 && (o.at(-1)![0] - o.at(-2)![0]) * (c[1] - o.at(-2)![1]) - (o.at(-1)![1] - o.at(-2)![1]) * (c[0] - o.at(-2)![0]) <= 0) o.pop()
    return [...o, c]
  }, [])
  return [...half(p).slice(0, -1), ...half(p.reverse()).slice(0, -1)]
}
const within = (h: [number, number][], x: number, y: number): boolean => h.every(([ax, ay], i) => { const [bx, by] = h[(i + 1) % h.length]!; return (bx - ax) * (y - ay) - (by - ay) * (x - ax) >= 0 })

const w: World = buildNow(game.map), sinks = new Map<string, Sink>()
interface Found extends Paws { name: string; pic: Picture }
const found: Found[] = [], counts = new Map<string, [bad: number, tails: number, lone: number, of: number]>()
/** One picture of him through that lens; each lens has springs of its own, as on a page of its own. `asks`: this one counts. */
function take(group: string, name: string, s: State, e: Eye, asks = true): void {
  const key = `${group} ${name}`, sink = sinks.get(key) ?? new Sink(), shot = lens(e, 1600, 900)
  sinks.set(key, sink)
  sink.clear()
  himself(sink, w, s, shot, 'alp')
  const got = asks && pawsOf(sink, shot)
  if (!got) return
  const c = counts.get(group) ?? [0, 0, 0, 0], [paws, pic] = got
  counts.set(group, [c[0] + +(paws.between > MUCH), c[1] + +(paws.tail > MUCH), c[2] + +(paws.alone > MUCH), c[3] + 1])
  if (Math.max(paws.between, paws.tail, paws.alone) > MUCH) found.push({ ...paws, name: `${group}-${name}-${s.tick}`, pic })
}
/** From so far round him as the game looks at him, and as high. */
const from = (s: State, i: number): Eye => {
  const [x, y, z] = s.ride.at, a = s.ride.yaw + (i * 2 * Math.PI) / SIDES, at: V3 = [x + Math.cos(a) * 11, y + 4.8, z + Math.sin(a) * 11]
  return { at, aim: [x, y + 3, z], up: [0, 1, 0], wide: 0.75 }
}
const sides = (group: string, s: State, asks: boolean): void => { for (let i = 0; i < SIDES; i++) take(group, `${i * (360 / SIDES)}`, s, from(s, i), asks) }

/** Each pace with each lean, one after the other without a ride: what he does with his arms follows from that alone. */
function gaits(): void {
  const s = create(w, { seed: 1, ride: 'wheel', at: w.spots['meadow.view']! }), r = s.ride as Wheel
  s.game = game.begin(s, w, 0)
  for (const v of [0, 1.2, 3, 6, 9, 13]) for (const lean of [-0.3, -0.16, -0.06, 0, 0.06, 0.16, 0.3]) {
    Object.assign(r, { v, lean, leanV: 0 })
    for (let n = 0; n < 6; n++) {
      s.tick += 9
      r.turn += ((v / r.radius) * 9) / 60
      sides(`pace ${v}`, s, n > 2)
    }
  }
}
function go(s: State, keys: string | null): void {
  const r = s.game as Rules, has = (c: string) => Number(keys!.includes(c)), k = game.input!(r, s, w, keys === null ? game.bot(r, s, w) : { drive: has('w') - has('s'), lean: has('d') - has('a'), jump: !!has('_'), squeak: false })
  if (!game.holds!(r, s)) step(w, s, k)
  game.step(r, s, w, k)
}
const state = (s: State): string => (s.hang ? 'hangs' : s.fall ? 'falls' : (s.ride as Wheel).air ? 'flies' : s.act ? 'acts' : (s.ride as Wheel).danger ? 'nearly over' : 'rides')
/** A ride from there with these keys, one after the other, asked three times a second; through the lens of the game and from all sides. */
function rides(at: string | null, keys: readonly string[] | null, ticks: number, every = 20): void {
  const s = create(w, { seed: 1, ride: 'wheel', ...(at && { at: w.spots[at]! }) })
  s.game = game.begin(s, w, 0)
  for (let t = 1; t <= ticks; t++) {
    go(s, keys && keys[Math.floor(t / 50) % keys.length]!)
    const near = t % every > every - 11 || t % every === 0
    if (t % 2 === 0 || near) {
      const own = eyeOf(w, s, 16 / 9, false, (e) => game.eye!(s.game as Rules, s, w, e, 16 / 9))
      if (near && t % 5 === 0) {
        take(`${state(s)}`, `the lens ${at ?? 'tour'}`, s, own, t % every === 0)
        sides(state(s), s, t % every === 0)
      }
    }
  }
}
const KEYS = ['w', 'w', 'wd', 'w', 'wa', 'wa', 'w', 'wd', 'wd', 'd', 'a', 'w_', 's', '-'] as const
const PARTS: Record<string, () => void> = {
  gaits,
  meadow: () => rides('meadow.view', KEYS, 900),
  yard: () => rides('yard.view', KEYS, 900),
  brook: () => rides('brook.view', KEYS, 900),
  edge: () => rides('edge.view', KEYS, 900),
  kept: () => {
    for (const k of JSON.parse(readFileSync(process.env.KEEP!, 'utf8')) as { s: State; e: Eye; name?: string }[]) take('kept', 'the lens', k.s, k.e, !!k.name)
  },
}
const asked = process.argv.slice(2), me = fileURLToPath(import.meta.url)
if (!asked.length) {
  const parts = Object.keys(PARTS).filter((p) => p !== 'kept' || process.env.KEEP), ends = await Promise.all(parts.map((p) => new Promise<string>((done) => {
    let text = ''
    const c = spawn(process.execPath, [...process.execArgv, me, p])
    c.stdout.on('data', (d) => { text += d })
    c.stderr.on('data', (d) => { text += d })
    c.on('close', () => done(text))
  })))
  console.log(ends.join(''))
} else {
  for (const a of asked) PARTS[a]!()
  for (const [group, [bad, tails, lone, of]] of counts) console.log(`${asked.join(' ')} · ${group}`.padEnd(26), `${bad} of ${of} with a paw between belly and feet, ${tails} with his tail there, ${lone} with a hand without an arm`)
  const worst = (p: Paws): number => p.between + p.tail + p.alone * 0.5
  found.sort((a, b) => worst(b) - worst(a))
  if (process.env.LIST) for (const f of found) console.log(f.name.padEnd(40), `between ${f.between.toFixed(2)} tail ${f.tail.toFixed(2)} alone ${f.alone.toFixed(2)}`)
  if (process.env.DRAW) {
    mkdirSync(process.env.DRAW, { recursive: true })
    for (const [i, { pic, name }] of found.slice(0, 24).entries()) writeFileSync(`${process.env.DRAW}/${asked[0]}-${String(i).padStart(2, '0')}-${name.replace(/\W+/g, '-')}.ppm`, Buffer.concat([Buffer.from(`P6 ${pic.w} ${pic.h} 255\n`), pic.c]))
  }
}
process.exit()
