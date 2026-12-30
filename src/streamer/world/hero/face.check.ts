// node node_modules/tsx/dist/cli.mjs src/streamer/world/hero/face.check.ts [seconds] [seed]
// How much of his face whoever plays gets to see, as numbers: does an arm, a paw or his tail lie before an eye, his nose or his mouth, and in how many pictures, one a
// second, are an eye and his nose or mouth to be seen at all. Three people on the ring road (ride/people.ts), and clumsy keys on a bare field; from the eye one plays with,
// and from the same place on his other side. What is drawn is asked, not the pose: the frames hero() hands to the painter.
import { add, atIn, cross, dot, FLOATS, len, mix3, mul, Sink, sub, unit, type Frame } from '../../deadwatch/ending/mesh'
import { buildNow } from '../land/build'
import { lens } from '../land/lens'
import { MAPS } from '../maps'
import { create, eyeOf, step } from '../ride'
import { PEOPLE, person, type Who } from '../ride/people'
import type { Eye, Input, State, V3, World } from '../types'
import { MARK, STEP } from './bones'
import { hero } from './index'

const [seconds = '60', seed = '1'] = process.argv.slice(2)
const TICKS = Number(seconds) * 60

// ---- what the painter is handed (draw/skin.ts), read back

/** His forty frames: 0 head, 1 helmet, 2 3 ears, 4 chest, 5 6 paws, 7 8 soles, then arms, legs and tail, three frames a limb. */
function framesOf(m: Sink): Frame[] | null {
  const d = m.data
  for (let i = 0; i < m.n; i += 3 * FLOATS) {
    if (d[i + 9] !== MARK) continue
    return Array.from({ length: 40 }, (_, b) => {
      const at = i + b * 6 * FLOATS
      const p = (k: number): V3 => [d[at + k * FLOATS]!, d[at + k * FLOATS + 1]!, d[at + k * FLOATS + 2]!]
      const o = p(0), axis = (k: number): V3 => mul(sub(p(k), o), 1 / STEP)
      return { o, x: axis(1), y: axis(3), z: axis(4) }
    })
  }
  return null
}

// ---- what is in the way: round things in frames, and arms as strings of balls

/** Where the way from a to b first enters a ball of these radii round `c` in a frame, 0 to 1; 2 if it does not. `over`: only its part above that. */
function meets(f: Frame, c: V3, r: V3, a: V3, b: V3, over = -Infinity): number {
  const into = (p: V3): V3 => {
    const v = sub(p, f.o)
    return [dot(v, f.x) / dot(f.x, f.x), dot(v, f.y) / dot(f.y, f.y), dot(v, f.z) / dot(f.z, f.z)]
  }
  const [p, q] = [into(a), into(b)]
  const from = p.map((v, i) => (v - c[i]!) / r[i]!) as unknown as V3, way = q.map((v, i) => (v - p[i]!) / r[i]!) as unknown as V3
  const [k, h, l] = [dot(way, way), dot(from, way), dot(from, from) - 1]
  const root = h * h - k * l
  if (root <= 0) return 2
  for (const t of [(-h - Math.sqrt(root)) / k, (-h + Math.sqrt(root)) / k]) if (t > 0 && t < 1 && p[1] + (q[1] - p[1]) * t > over) return t
  return 2
}
const EYE = 0.18
/** How far in front the skin of his muzzle is there (draw/fit.ts `muzzle`). */
const muzzle = (y: number, z: number): number => 0.626 * Math.sqrt(Math.max(0, 1 - ((y + 0.045) / 0.536) ** 2 - (z / 0.686) ** 2)) + 0.224 * Math.exp(-(((y + 0.2) / 0.212) ** 2) - (z / 0.263) ** 2)
  + 0.081 * Math.exp(-(((y + 0.32) / 0.162) ** 2) - (z / 0.356) ** 2)

export interface Face { eyes: [number, number]; nose: number; mouth: number; arm: string; tail: boolean; /** 1: he looks straight at whoever looks, 0: from the side, below that one looks at the back of his head. */ to: number }
/** How much of each part of his face one sees from there, 0 to 1; and which of them an arm hides that nothing else does. */
export function faceOf(f: Frame[], at: V3): Face {
  const head = f[0]!, size = len(head.x)
  const [skull, snout, helmet, ears, chest] = [
    (p: V3) => meets(head, [0, -0.045, 0], [0.6, 0.52, 0.64], at, p), (p: V3) => meets(head, [0.6, -0.24, 0], [0.24, 0.17, 0.22], at, p),
    (p: V3) => meets(f[1]!, [0, 0, 0], [0.76, 0.6, 0.74], at, p, -0.02), (p: V3) => Math.min(...[2, 3].map((i) => meets(f[i]!, [0.05, 0, 0], [0.06, 0.44, 0.41], at, p))),
    (p: V3) => Math.min(meets(f[4]!, [0, 0.02, 0], [0.46, 0.5, 0.45], at, p), meets(f[4]!, [0, 0.31, 0], [0.45, 0.35, 0.42], at, p)),
  ]
  const balls: { o: V3; r: number }[] = []
  for (const b of [9, 12]) for (let i = 0; i <= 12; i++) {
    const u = i / 6, j = Math.min(1, Math.floor(u)), t = u - j
    balls.push({ o: mix3(f[b + j]!.o, f[b + j + 1]!.o, t), r: (0.13 - 0.022 * u) * size })
  }
  for (const b of [5, 6]) balls.push({ o: f[b]!.o, r: 0.15 * size }, { o: atIn(f[b]!, [0.14, 0, 0]), r: 0.11 * size })
  const tail = Array.from({ length: 19 }, (_, i) => ({ o: f[21 + i]!.o, r: (0.108 - 0.0045 * i) * size }))
  const before = (balls: { o: V3; r: number }[]) => (p: V3): boolean => {
    const way = sub(p, at), l = len(way), d = mul(way, 1 / l)
    return balls.some(({ o, r }) => {
      const v = sub(o, at), along = dot(v, d)
      return along < l - 0.05 * size && len(sub(v, mul(d, along))) < r
    })
  }
  const [arm, cord] = [before(balls), before(tail)]
  let tails = false
  const hidden: string[] = []
  const part = (name: string, points: V3[], own: ((p: V3) => number)[]): number => {
    const free = points.filter((p) => own.every((t) => t(p) > 1))
    const seen = free.filter((p) => !arm(p))
    if (seen.length < free.length) hidden.push(name)
    if (free.some(cord)) tails = true
    return seen.length / points.length
  }
  const facing = (c: V3): [V3, V3, V3] => {
    const n = unit(sub(at, c)), x = unit(cross([0, 1, 0], n))
    return [n, x, cross(n, x)]
  }
  const eyes = [-1, 1].map((side) => {
    const c = atIn(head, [0.49, 0.004, side * 0.36]), [n, x, y] = facing(c), r = EYE * size * 1.04
    const dots = [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5], [0.42, 0.42], [-0.42, 0.42], [0.42, -0.42], [-0.42, -0.42]] as const
    return part('eye', dots.map(([a, b]) => add(add(add(c, n, r * Math.sqrt(1 - a * a - b * b)), x, a * r), y, b * r)), [skull, snout, helmet, ears, chest])
  }) as [number, number]
  const nose = part('nose', [[0.96, -0.1, 0], [0.9, -0.06, 0.09], [0.9, -0.06, -0.09]].map((p) => atIn(head, p as unknown as V3)), [skull, helmet, ears, chest])
  const mouth = part('mouth', [-0.12, 0, 0.12].map((z) => atIn(head, [muzzle(-0.3, z) + 0.06, -0.3, z])), [skull, snout, helmet, ears, chest])
  return { eyes, nose, mouth, arm: [...new Set(hidden)].join(' '), tail: tails, to: dot(unit(head.x), unit(sub(at, head.o))) }
}
/** One sees his face: most of an eye, his nose or his mouth, and he has turned them to this side. */
export const shows = ({ eyes, nose, mouth, to }: Face): boolean => to > 0.05 && Math.max(...eyes) > 0.6 && nose + mouth > 0.3

// ---- the rides

/** The same eye from his other side. */
function mirrored(e: Eye, s: State): Eye {
  const { at, yaw } = s.ride, side: V3 = [Math.sin(yaw), 0, Math.cos(yaw)]
  const flip = (p: V3): V3 => add(p, side, -2 * dot(sub(p, at), side))
  return { ...e, at: flip(e.at), aim: flip(e.aim) }
}
/** Two words of what he is about. */
const doing = (s: State): string => {
  if (s.fall) return 'falls'
  if (s.hang) return 'hangs'
  const r = s.ride
  if (r.kind !== 'wheel') return 'drives'
  return r.air ? 'in the air' : r.crouch ? 'crouches' : r.danger ? 'nearly over' : Math.abs(r.lean) > 0.3 ? 'deep in a bend' : Math.abs(r.lean) > 0.08 ? 'leans' : Math.abs(r.v) < 0.3 ? 'stands' : 'rolls'
}
interface Count { ticks: number; hides: number; tails: number }
function ride(name: string, w: World, s: State, keys: (s: State, i: number) => Input) {
  const sides = [{ name: 'as one plays', sink: new Sink(), by: new Map<string, Count>(), seen: 0, to: 0 }, { name: 'from his other side', sink: new Sink(), by: new Map<string, Count>(), seen: 0, to: 0 }]
  let pictures = 0
  for (let i = 0; i < TICKS; i++) {
    step(w, s, keys(s, i))
    const e = eyeOf(w, s)
    const pic = i % 60 === 30
    if (pic) pictures++
    for (const [k, one] of sides.entries()) {
      one.sink.clear()
      const eye = k ? mirrored(e, s) : e
      hero(one.sink, s, w, lens(eye, 1054, 593))
      const f = framesOf(one.sink)
      if (!f) continue
      const face = faceOf(f, eye.at), what = doing(s), c = one.by.get(what) ?? { ticks: 0, hides: 0, tails: 0 }
      c.ticks++
      if (face.tail) c.tails++
      if (face.tail && process.env.LIST) console.log(`  ${name}, ${one.name}: ${what}, tick ${i}, his tail`)
      if (face.arm) {
        if (process.env.LIST) console.log(`  ${name}, ${one.name}: ${what}, tick ${i}, ${face.arm}`)
        c.hides++
      }
      one.by.set(what, c)
      if (pic && shows(face)) one.seen++
      if (pic) one.to += Math.acos(face.to) * 57.3
    }
  }
  for (const one of sides) {
    const rides = [...one.by].filter(([k]) => k !== 'falls' && k !== 'hangs')
    const all = rides.reduce((n, [, c]) => n + c.hides, 0), tails = rides.reduce((n, [, c]) => n + c.tails, 0)
    console.log(`${name.padEnd(22)} ${one.name.padEnd(20)} face in ${String(one.seen).padStart(2)} of ${pictures} pictures, turned ${(one.to / pictures).toFixed(0)} degrees away on average; an arm before it in ${String(all).padStart(4)}, his tail in ${String(tails).padStart(4)} of ${rides.reduce((n, [, c]) => n + c.ticks, 0)} ticks`
      + (all || one.by.has('falls') ? `  (${[...one.by].filter(([, c]) => c.hides).map(([k, c]) => `${k} ${c.hides} of ${c.ticks}`).join(', ')})` : ''))
  }
}

const island = buildNow(MAPS.island!)
const way = island.ways.ring!
const every = way.points.filter((_, i) => i % Math.max(1, Math.round(way.points.length / 110)) === 0)
const route = { points: every.map((p): readonly [number, number] => [p[0], p[2]]), leaps: [], loop: true }
for (const who of Object.keys(PEOPLE) as Who[]) {
  const [a, b] = [every[0]!, every[1]!]
  const s = create(island, { seed: Number(seed), ride: 'wheel', at: { at: [a[0], a[1] + 0.5, a[2]], yaw: Math.atan2(-(b[2] - a[2]), b[0] - a[0]) } })
  const keys = person(who, Number(seed), route)
  ride(`${who} on the ring`, island, s, (now) => keys(now))
}
// W, and once a second some key, held for a while: whoever has just sat down in front of it.
{
  const s = create(MAPS.park ? buildNow(MAPS.park) : island, { seed: Number(seed), ride: 'wheel' })
  let n = Number(seed) * 7919 + 13, key: Input = {}, left = 0
  const dice = (): number => (n = (Math.imul(22695477, n) + 1) >>> 0) / 4294967296
  ride('clumsy keys, park', buildNow(MAPS.park!), s, (_, i) => {
    if (i % 60 === 0) [key, left] = [[{ lean: 1 }, { lean: -1 }, { jump: true }, { lean: 1, jump: true }, {}][Math.floor(dice() * 5)]!, 8 + dice() * 34]
    return left-- > 0 ? { drive: 1, ...key } : { drive: 1 }
  })
}
