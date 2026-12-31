import { add, clamp, cross, Sink, unit, WORLD, type Frame } from '../../deadwatch/ending/mesh'
import { local } from '../../roll/head'
import { nearOf, weather } from '../draw/light'
import { ground } from '../hero/frame'
import { middleOf } from '../ride/hang'
import { frameOf } from '../ride/cars'
import { towerHigh } from '../ride/hats'
import { eyeOf } from '../ride/eye'
import { sightOf, type Sight } from '../ride/sight'
import { cheeseOf } from '../ride/skid'
import type { CarModel, Eye, Game, Moment, State, V3, World } from '../types'
import { highOf } from './coarse'
import { replay } from './replay'
import type { Tape } from './memory'

// What a cameraman has to know of a stretch before he can choose where to stand: where he is in each tick, which way he goes, how tall he and his hats are, and
// what stands in between.

export interface Track {
  tape: Tape
  from: number
  to: number
  /** The middle of what one looks at, his head, and the middle of what he rides, three numbers a tick. */
  him: Float64Array
  head: Float64Array
  thing: Float64Array
  /** The top of all he has on his head, and his soles or what he rides: between them he has to be in the picture. */
  top: Float64Array
  foot: Float64Array
  /** The same, evened out: a camera that goes along with him goes along with these. */
  soft: Float64Array
  /** Which way he goes, level, evened out: x and z. */
  way: Float64Array
  /** How high he is, with all he has on his head; metres a second; and whether he has fallen off. */
  high: Float32Array
  speed: Float32Array
  fell: Uint8Array
  /** What stands in between, every SIGHTS ticks. */
  see: Sight[]
  /** All of it as it was, every STANDS ticks. */
  stands: State[]
  /** What he saw himself. */
  own: Eye[]
  /** How much there is where he is of each place's own light, tick by tick, evened out: he flies from an evening into a noon in a second, and a cut is no sunrise. Of a place that is not in it there is as much as the eye is near to it. */
  lit: Readonly<Record<string, Float64Array>>
  /** The ticks at which he was suddenly somewhere else. */
  jumps: number[]
  moments: Moment[]
  /** The state at `from`: whoever tells it again begins there. */
  first: State
  /** And at `to`. */
  last: State
  /** All of it went as it had gone. */
  true: boolean
}
export const SIGHTS = 5, STANDS = 10
/** Where the light comes from there and then: the hour of the day has a say in it, and that a game knows (Game.look). */
export const sunOf = (w: World, game: Game<any> | null, s: State, at: V3): V3 => weather(w, at, game?.look?.(s.game, s, w, 1920) ?? {}, s.night).sun
/** Ticks over which the light of one place goes over into that of the next (`Track.lit`). */
const DUSK = 80
export const litAt = ({ lit }: Track, t: number): Record<string, number> => Object.fromEntries(Object.entries(lit).map(([id, u]) => [id, u[Math.max(0, Math.min(u.length - 1, Math.round(t)))]!]))
/** How high a picture has to be for each of his cars: they are longer than they are high. */
const CARS: Readonly<Record<CarModel, number>> = { wagon: 7.4, card: 5.2, racer: 4.6, stunt: 5.4, family: 6.6 }

export const at3 = (a: Float64Array, i: number): V3 => {
  const n = a.length / 3 - 1
  const x = Math.max(0, Math.min(n, i)), k = Math.min(n - 1, Math.floor(x)), u = x - k
  if (n < 1) return [a[0]!, a[1]!, a[2]!]
  const j = k * 3
  return [a[j]! + (a[j + 3]! - a[j]!) * u, a[j + 1]! + (a[j + 4]! - a[j + 1]!) * u, a[j + 2]! + (a[j + 5]! - a[j + 2]!) * u]
}

/** Where he is from his soles up, as hero/ draws him: a flamingo's neck throws him right round his cheese, and a ball of paper takes him with it. */
function stood({ ride, fall, act, hang, tick }: State): (h: number) => V3 {
  // As flat as paper he lies on his side on whatever he was rolled over on (land/stage.ts `press`): his head is to the left of where he was going.
  if (act?.kind === 'sticker' && ride.kind === 'wheel') {
    const left = headTo(ride.up, ride.yaw)
    return (h) => add(add(ride.at, left, (h - LIES.from) * LIES.wide), ride.up, 0.12)
  }
  if (hang && !fall) {
    const middle = middleOf(hang, tick)
    return (h) => add(middle, [0, 1, 0], (h - 1.9) * 0.6)
  }
  const f: Frame = fall ? { ...WORLD, o: fall.him.at } : ride.kind === 'car' ? frameOf(ride) : ground(ride.at, ride.yaw, ride.up)
  if (fall || ride.kind === 'car') return (h) => [f.o[0] + f.y[0] * h, f.o[1] + f.y[1] * h, f.o[2] + f.y[2] * h]
  const hub = local(f, [0, ride.radius, 0], 0, ride.lean)
  return (h) => [0, 1, 2].map((k) => hub.o[k]! + hub.y[k]! * (h - ride.radius)) as unknown as V3
}

/** Where the top of his head points to as he lies there flat; and which height of him is where he stood, and how much wider he has got (land/stage.ts `press`). */
export const headTo = (up: V3, yaw: number): V3 => cross(up, unit(cross([Math.sin(yaw), 0, Math.cos(yaw)], up).map((v) => -v) as unknown as V3))
const LIES = { from: 1.6, wide: 1.18 } as const

/** Evened out over so many ticks to each side, but never over a jump. */
export function even(a: Float64Array, wide: number, size: number, jumps: readonly number[] = [], high = wide): Float64Array {
  const n = a.length / size, out = new Float64Array(a.length)
  const cuts = [0, ...jumps, n]
  for (let c = 1; c < cuts.length; c++) for (let i = cuts[c - 1]!; i < cuts[c]!; i++) for (let d = 0; d < size; d++) {
    const s = d === 1 && size === 3 ? high : wide, most = Math.ceil(s * 2.5)
    let [sum, all] = [0, 0]
    for (let k = -most; k <= most; k++) {
      // Past its ends it goes on as it went there: else a camera would brake before every cut.
      const lo = cuts[c - 1]!, hi = cuts[c]! - 1, j = i + k
      const v = j < lo ? 2 * a[lo * size + d]! - a[Math.min(hi, 2 * lo - j) * size + d]! : j > hi ? 2 * a[hi * size + d]! - a[Math.max(lo, 2 * hi - j) * size + d]! : a[j * size + d]!
      const g = Math.exp(-0.5 * (k / (s || 1)) ** 2)
      sum += v * g
      all += g
    }
    out[i * size + d] = sum / all
  }
  return out
}

/** Goes through it once. In slices: it yields every few ticks. */
export function* tracked(tape: Tape, from: number, to: number): Generator<void, Track, void> {
  const n = to - from + 1
  const r = replay(tape, from)
  const first = structuredClone(r.s)
  const him = new Float64Array(n * 3), head = new Float64Array(n * 3), thing = new Float64Array(n * 3), feet = new Float64Array(n * 3)
  const top = new Float64Array(n * 3), foot = new Float64Array(n * 3)
  const high = new Float32Array(n), speed = new Float32Array(n), fell = new Uint8Array(n)
  const see: Sight[] = [], stands: State[] = [], own: Eye[] = [], jumps: number[] = [], moments: Moment[] = []
  const face = new Float64Array(n * 2), work = new Sink()
  const lamps = tape.w.map.places.filter((p) => p.light).map((p) => ({ p, u: new Float64Array(n) }))
  let load = 0
  for (let i = 0; i < n; i++) {
    const { s } = r
    const { ride, fall } = s
    if (i % STANDS === 0 && ride.kind === 'car' && !fall) load = highOf(tape.w, tape.game, s, work)
    const tall = ride.kind === 'wheel' ? 3.6 + towerHigh(s) : Math.max(CARS[ride.model], load)
    const on = stood(s)
    him.set(fall ? on(0) : on(Math.min(tall / 2, 2.4 + Math.max(0, tall - 4.8) * 0.35) + 0.1), i * 3)
    head.set(fall ? on(0.35) : on(ride.kind === 'wheel' ? 2.95 : 2.5), i * 3)
    thing.set(fall ? cheeseOf(s, fall).at : on(1), i * 3)
    top.set(on(fall ? 0.9 : tall), i * 3)
    // The near wheels of a car are nearer than its middle, and so lower in the picture.
    foot.set(on(fall ? -0.6 : ride.kind === 'car' ? -0.8 : 0), i * 3)
    feet.set(ride.at, i * 3)
    for (const { p, u } of lamps) u[i] = nearOf(p, fall?.him.at ?? ride.at)
    high[i] = fall ? 1.6 : tall
    speed[i] = fall ? Math.hypot(...fall.him.v) : Math.hypot(ride.v, ride.vy)
    fell[i] = fall ? 1 : 0
    face.set([Math.cos(ride.yaw), -Math.sin(ride.yaw)], i * 2)
    if (i && Math.hypot(...[0, 1, 2].map((k) => feet[i * 3 + k]! - feet[i * 3 - 3 + k]!)) > 5) jumps.push(i)
    if (i % SIGHTS === 0) see.push(sightOf(tape.w, s))
    if (i % STANDS === 0) stands.push(structuredClone(s))
    own.push(eyeOf(tape.w, s, 1.78, 'film', tape.game?.eye && ((e) => tape.game!.eye!(s.game, s, tape.w, e, 1.78))))
    for (let k = s.moments.length - 1; k >= 0 && s.moments[k]!.tick === s.tick; k--) moments.push({ ...s.moments[k]! })
    if (i < n - 1 && !r.next()) break
    if (i % 12 === 11) yield
  }
  // He steps from the cheese to the ground when he falls off: what one looks at glides there.
  const soft = even(him, 9, 3, jumps, 7)
  const way = new Float64Array(n * 2)
  const slow = even(him, 14, 3, jumps)
  for (let i = 0; i < n; i++) {
    const [a, b] = [Math.max(0, i - 1), Math.min(n - 1, i + 1)]
    const [dx, dz] = [slow[b * 3]! - slow[a * 3]!, slow[b * 3 + 2]! - slow[a * 3 + 2]!]
    const l = Math.hypot(dx, dz), u = Math.min(1, l / ((b - a) * 0.03))
    // Hardly moving, he goes where he looks.
    way[i * 2] = (l ? dx / l : 0) * u + face[i * 2]! * (1 - u)
    way[i * 2 + 1] = (l ? dz / l : 0) * u + face[i * 2 + 1]! * (1 - u)
  }
  const lit = Object.fromEntries(lamps.map(({ p, u }) => [p.id, u.some((x) => x !== u[0]) ? even(u, DUSK, 1, jumps).map((x) => clamp(x)) : u]))
  return { tape, from, to, lit, him: even(him, 2, 3, jumps, 2), head, thing: even(thing, 4, 3, jumps), top, foot, soft, way: even(way, 22, 2, jumps), high, speed, fell, see, stands, own, jumps, moments, first, last: r.s, true: r.true }
}
