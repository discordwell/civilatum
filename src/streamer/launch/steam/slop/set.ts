import { add, ball, cross, FLOATS, hex, Sink, smooth, turned, unit, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import type { Loaded } from '../../../builds/worldGame'
import { packedUp } from '../../../world/land/blocks'
import { newWheel } from '../../../world/ride/state'
import { floorNo } from '../../../world/solid/floors'
import { STUFF, type Block, type Copies, type Eye, type Land, type Look, type Loose, type LooseKind, type Many, type Prop, type Quat, type Shot, type State, type World } from '../../../world/types'
import { greg } from '../../island/ox'
import { goesAt, launch } from '../../timing'
import { FINDS } from './finds'

// All of the slop there is, and then none. It is the island he made, as it is: the same land, the same sky, and everything that stands on it. But whatever stands on it has been taken off its map and is
// loose here, each piece with a second of its own at which it is gone; and under the mountain of rubbish there has been a green hill all the time.
// Everything is worked out from the second alone, so that a stream that was reloaded has the same picture.

/** The mountain's foot: so far from the middle, and how high. The hill under it. */
const FOOT = { r: 92, y: 7 }, HILL = 17
/** All of the inner island is a meadow: so far out nothing is a road. */
const MEADOW = 176
/** The meadow before the mountain where the eye is: which way it lies from the middle, and how far out. */
const OUT = unit([0.62, 0, 0.784]), FAR = 138
const AHEAD: V3 = [-OUT[0], 0, -OUT[2]], RIGHT: V3 = [OUT[2], 0, -OUT[0]]
/** The heading that looks at whoever stands before it there. */
const FACES = Math.atan2(-OUT[2], OUT[0])
const RAD = Math.PI / 180
const TURF: RGB = [0.48, 0.79, 0.35]
/** Where he and Greg are: metres to the right, and away from the eye. */
const HE = { x: 9, z: 1.6 }, OX = { x: 12.8, z: 3.4 }
/** The state's clock at the first second: the island has been awake for a while. */
const BEGUN = 1200
const tickOf = (t: number): number => BEGUN + Math.floor(t * 60)
/** Seconds in which a piece goes: it swells, and is not there. */
const GOES = 0.13
/** Metres from the eye that sees all of it, and how large a thing has to be there to be worth its triangles: on the mountain, which one sees from near as well. */
const WIDE = { at: [152, 45, 174] as V3, least: 0.0042, most: 290 }
/** Seen from there the mountain would stand in the haze of the open island: here the air is clearer. */
const AIR = { haze: [240, 1000] } as const

export interface Mark { x: number; y: number; w: number; h: number }
interface Piece { it: Loose; at: V3; size: number; r: number; /** The second at which it goes; never: it lies on the mountain, and sinks with it. */ goes: number }

/** From the axes of a frame to a turn; a copy is only ever turned and sized. */
function turnOf(a: Float32Array, f: number, k: number): Quat {
  const [m00, m10, m20, m01, m11, m21, m02, m12, m22] = Array.from({ length: 9 }, (_, i) => a[f + 3 + i]! / k) as [number, number, number, number, number, number, number, number, number]
  const trace = m00 + m11 + m22
  if (trace > 0) {
    const s = Math.sqrt(trace + 1) * 2
    return [(m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s, s / 4]
  }
  if (m00 > m11 && m00 > m22) {
    const s = Math.sqrt(1 + m00 - m11 - m22) * 2
    return [s / 4, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s]
  }
  if (m11 > m22) {
    const s = Math.sqrt(1 + m11 - m00 - m22) * 2
    return [(m01 + m10) / s, s / 4, (m12 + m21) / s, (m02 - m20) / s]
  }
  const s = Math.sqrt(1 + m22 - m00 - m11) * 2
  return [(m02 + m20) / s, (m12 + m21) / s, s / 4, (m10 - m01) / s]
}
/** The same dice for the same piece, each time. */
const dice = (n: number): number => Math.abs((Math.sin(n * 12.9898) * 43758.5453) % 1)

const heightOf = (land: Land) => (x: number, z: number): number => {
  const i = Math.min(land.side - 2, Math.max(0, (x + land.half) / land.cell)), j = Math.min(land.side - 2, Math.max(0, (z + land.half) / land.cell))
  const [i0, j0] = [Math.floor(i), Math.floor(j)], y = (a: number, b: number): number => land.y[(j0 + b) * land.side + i0 + a]! || 0
  const [u, v] = [i - i0, j - j0]
  return (y(0, 0) * (1 - u) + y(1, 0) * u) * (1 - v) + (y(0, 1) * (1 - u) + y(1, 1) * u) * v
}

/** The land without him: a meadow, and a hill in it. */
function cleared(land: Land): Land {
  const { side, cell, half } = land, grass = floorNo('grass')
  const out = { ...land, y: land.y.slice(), floor: land.floor.slice(), tint: land.tint.slice(), place: land.place.slice(), road: land.road?.slice(), seam: land.seam?.slice(), kept: land.kept?.slice() }
  const ring = land.place[Math.round((half + OUT[2] * FAR) / cell) * side + Math.round((half + OUT[0] * FAR) / cell)]!
  for (let j = 0, n = 0; j < side; j++) for (let i = 0; i < side; i++, n++) {
    const x = i * cell - half, z = j * cell - half, r = Math.hypot(x, z)
    if (r > MEADOW) continue
    const soft = FOOT.y + HILL * smooth(1 - r / FOOT.r) + 0.5 * Math.sin(x / 11) * Math.cos(z / 13) * smooth(1 - r / FOOT.r)
    if (r < FOOT.r + 10) out.y[n] = soft + ((land.y[n]! || FOOT.y) - soft) * smooth((r - FOOT.r) / 10)
    const wild = out.floor[n] === grass && land.place[n] === ring
    out.floor[n] = grass
    if (!wild) for (let k = 0; k < 3; k++) out.tint[n * 3 + k] = TURF[k]!
    out.place[n] = ring
    if (out.road) out.road[n] = 24
    if (out.seam) out.seam[n] = 24
    if (out.kept) out.kept[n] = 0
  }
  return out
}

/** The mountain's own land, as a crust that lies over the hill: high and brown, until it sinks. */
function crust(land: Land): Prop {
  const y = heightOf(land), brown: RGB = [0.4, 0.33, 0.33]
  return { id: 'launch.crust', draw(s) {
    const step = 3, p = (i: number, j: number): V3 => {
      const [x, z] = [i * step, j * step]
      return [x, Math.max(-1, y(x, z) - FOOT.y) - (Math.hypot(x, z) > FOOT.r - 3 ? 2 : 0), z]
    }
    const n = Math.ceil(FOOT.r / step)
    for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) {
      if (Math.hypot(i + 0.5, j + 0.5) * step > FOOT.r) continue
      const [a, b, c, d] = [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)]
      const m = unit(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - a[0], d[1] - a[1], d[2] - a[2]])), k = 0.82 + 0.3 * dice(i * 71 + j)
      s.quad(a, b, c, d, m, [brown[0] * k, brown[1] * k, brown[2] * k], STUFF.dirt)
    }
  } }
}

const kindOf = (c: Copies, n: number): LooseKind => ({ id: `launch.${n}`, draw: c.prop.draw, ...(c.prop.far && { far: c.prop.far }), ...(c.prop.plain && { plain: c.prop.plain }), seen: 900, shape: 'box', half: [0.5, 0.5, 0.5], mass: 1, bounce: 0, noise: '', back: 0 })
/** How large a prop is, without drawing all of its leaves. */
const sizes = new Map<Prop, number>()
function sizeOf(p: Prop): number {
  let r = sizes.get(p)
  if (r === undefined) {
    const s = new Sink()
    ;(p.far ?? p.draw)(s)
    r = 0.2
    for (let i = 0; i < s.n; i += FLOATS) r = Math.max(r, Math.hypot(s.data[i]!, s.data[i + 1]!, s.data[i + 2]!))
    sizes.set(p, r)
  }
  return r
}

export type SlopSet = ReturnType<typeof putTogether>
/** Takes a tenth of a second, bit by bit: before he can press anything (ready.ts). What comes of it wants to know what he has on his head. */
export function* slopSet(g: Loaded): Generator<void, { world: World; dress: (hats: readonly string[]) => SlopSet }> {
  const { w } = g, land = cleared(w.land)
  yield
  const loose: { kind: LooseKind; at: V3; q: Quat }[] = [], pieces: Piece[] = [], stays: Copies[] = []
  const away = (at: V3): number => Math.hypot(at[0] - WIDE.at[0], at[1] - WIDE.at[1], at[2] - WIDE.at[2])
  const inView = ([x, , z]: V3): boolean => (x - WIDE.at[0] - OUT[0] * 40) * AHEAD[0] + (z - WIDE.at[2] - OUT[2] * 40) * AHEAD[2] > 0
  const onHeap = (at: V3): boolean => Math.hypot(at[0], at[2]) < FOOT.r
  /** Nothing of the island stands where the finds stand, or throws its shadow there: Greg had been a black lump, just when he was spared. */
  const taken = ([x, , z]: V3): boolean => {
    const [a, b] = [x - OUT[0] * FAR, z - OUT[2] * FAR]
    return Math.abs(a * RIGHT[0] + b * RIGHT[2]) < 46 && Math.abs(a * AHEAD[0] + b * AHEAD[2] + 6) < 32
  }
  for (const [n, c] of w.copies.entries()) {
    if (c.prop.id === 'things.flowers') {
      stays.push(c)
      continue
    }
    const kind = kindOf(c, n), r = sizeOf(c.prop)
    for (let i = 0; i < c.n; i++) {
      const f = i * 15, at: V3 = [c.at[f]!, c.at[f + 1]!, c.at[f + 2]!], size = Math.hypot(c.at[f + 6]!, c.at[f + 7]!, c.at[f + 8]!) || 1
      if (!inView(at) || taken(at) || (r * size) / away(at) < WIDE.least * (onHeap(at) ? 1 : 2)) continue
      const it: Loose = { i: loose.length, at, q: turnOf(c.at, f, size), v: [0, 0, 0], w: [0, 0, 0], quiet: 1, size, tint: [c.at[f + 12]!, c.at[f + 13]!, c.at[f + 14]!] }
      loose.push({ kind, at, q: it.q })
      pieces.push({ it, at, size, r: r * size, goes: 0 })
    }
    if (n % 12 === 0) yield
  }
  yield
  const blocks: { b: Block; at: V3; r: number; goes: number }[] = []
  for (const b of w.blocks) {
    const at: V3 = [(b.low[0] + b.high[0]) / 2, (b.low[1] + b.high[1]) / 2, (b.low[2] + b.high[2]) / 2], r = Math.hypot(b.high[0] - at[0], b.high[1] - at[1], b.high[2] - at[2])
    // What lies flat on a road is of the road.
    if (!inView(at) || taken(at) || away(at) > WIDE.most || r / away(at) < WIDE.least * 4 || (b.high[1] - b.low[1] < 0.5 && Math.hypot(at[0], at[2]) < MEADOW)) continue
    blocks.push({ b, at, r, goes: 0 })
  }
  // The nearest first, and not one after the other as if counted; then what stands farther off; and of the mountain every third piece stays, and sinks with it.
  const from = add([OUT[0] * FAR, 0, OUT[2] * FAR], AHEAD, 4)
  const all = [...pieces, ...blocks], order = all.map((p, i) => ({ p, key: Math.hypot(p.at[0] - from[0], p.at[2] - from[2]) * 0.6 + 60 * dice(i + 1) + (onHeap(p.at) ? 45 : 0), stays: 'it' in p && onHeap(p.at) && dice(i * 3 + 7) < 0.42 }))
  const going = order.filter((o) => !o.stays).sort((a, b) => a.key - b.key), many = going.length + FINDS.length
  going.forEach(({ p }, i) => { p.goes = goesAt(i + FINDS.length, many) })
  for (const o of order) if (o.stays) o.p.goes = Infinity
  // Whatever has no loose piece of its own goes at once, a few of them together: each time some have gone the great shadow is drawn anew.
  const clock = { t: 0 }, gone = blocks.map(({ b, goes }): Block => {
    const at = Math.ceil(goes * 9) / 9 + 0.04
    return { ...b, there: () => clock.t < at }
  })
  // The great shadow is only drawn anew when some block has gone: while the mountain sinks a few go that nobody sees. Its rubbish had left its shadow on the green hill.
  for (let t = launch.gone + 0.1; t < launch.sunk + 0.1; t += 0.14) gone.push({ place: 255, low: [0, 0, 0], high: [0, 0, 0], ...packedUp(new Float32Array(FLOATS * 3)), seen: 1, there: () => clock.t < t })
  const world: World = { ...w, land, blocks: gone, copies: stays, loose, actors: [], waters: w.waters.filter(({ box }) => !!box && Math.hypot((box[0] + box[2]) / 2, (box[1] + box[3]) / 2) > MEADOW), rails: [], airs: [], hats: [], lures: [], lenses: [] }
  delete (world as { mark?: number }).mark
  return { world, dress: (hats) => putTogether(g, world, w.land, pieces, blocks, clock, hats, many) }
}

const white: RGB = hex(0xfffdf4)
function putTogether({ create }: Loaded, world: World, old: Land, pieces: Piece[], blocks: readonly { at: V3; r: number; goes: number }[], clock: { t: number }, hats: readonly string[], many: number) {
  const ground = heightOf(world.land)
  /** So many metres to the right of the middle of the meadow, away from the eye, and off the ground. */
  const spot = (x: number, z: number, up = 0): V3 => {
    const o = add(add([OUT[0] * FAR, 0, OUT[2] * FAR], RIGHT, x), AHEAD, z)
    return [o[0], ground(o[0], o[2]) + up, o[2]]
  }
  const s: State = create(world, { seed: 7, bugs: [], ride: 'wheel', at: { at: spot(HE.x, HE.z), yaw: FACES }, found: [...hats] })
  Object.assign(s, { auto: true, held: 'launch', place: 'ring', gear: { head: 'helmet' }, loose: pieces.map((p) => p.it) })
  const crusted = crust(old), over: Many = { prop: crusted, at: new Float32Array(12), n: 1 }
  const inTime = pieces.filter((p) => p.goes < Infinity).sort((a, b) => a.goes - b.goes), sinks = pieces.filter((p) => p.goes === Infinity)
  const puffs = [...inTime.filter((p) => p.r > 0.9), ...blocks.filter((b) => b.r > 0.9)].map(({ at, r, goes }) => ({ at, r, goes })).sort((a, b) => a.goes - b.goes)
  const finds = FINDS.map((f, i) => ({ f, goes: goesAt([1, 2, 0, 3, 4, 5, 6, 7, 8, 9][i]!, many), at: spot(f.x, f.z, f.up) }))
  /** Pieces before this one are gone, from the last picture. */
  let done = 0, sunk = NaN, was = -1

  /** How high the mountain still stands, of all that it was: it takes a breath, and goes together like a cake. */
  const stands = (t: number): number => {
    const u = (t - launch.gone) / (launch.sunk - launch.gone)
    return u <= 0 ? 1 : u >= 1 ? 0 : u < 0.1 ? 1 + 0.05 * Math.sin((u / 0.1) * Math.PI) : 1 - smooth((u - 0.1) / 0.9)
  }
  const swells = (age: number): number => (age <= 0 ? 1 : age >= GOES ? 0 : age < GOES * 0.5 ? 1 + 0.32 * (age / GOES) * 2 : 1.32 * (1 - (age / GOES - 0.5) * 2))

  /** `life`: the same seconds, but these go on while the show waits for a button. */
  function to(t: number, life: number): State {
    clock.t = t
    s.tick = tickOf(life)
    if (t < was) done = 0
    const again = t < was || was < 0
    was = t
    if (again) for (const p of inTime) p.it.size = p.size
    while (done < inTime.length && inTime[done]!.goes + GOES <= t) inTime[done++]!.it.size = 0
    for (let i = done; i < inTime.length && inTime[i]!.goes < t; i++) inTime[i]!.it.size = inTime[i]!.size * swells(t - inTime[i]!.goes)
    const k = stands(t)
    if (k !== sunk) {
      sunk = k
      for (const { it, at, size, r } of sinks) {
        it.at = k === 1 ? at : [at[0] * (1 + 0.05 * (1 - k)), FOOT.y + (at[1] - FOOT.y) * k - (1 - k) * (r + 2), at[2] * (1 + 0.05 * (1 - k))]
        it.size = k > 0 ? size : 0
      }
    }
    const wide = 1 + 0.05 * (1 - k)
    over.at.set([0, FOOT.y - 3 * (1 - k), 0, wide, 0, 0, 0, Math.max(0.001, k), 0, 0, 0, wide])
    over.n = k > 0 ? 1 : 0
    const at = spot(HE.x, HE.z), quiet = t > launch.sunk + 0.1
    // He stands half to us, and when nothing else is left he looks at the ox.
    const to = spot(OX.x, OX.z), turns = smooth((t - launch.sunk - 0.55) / 0.3), other = Math.atan2(at[2] - to[2], to[0] - at[0]), yaw = FACES + 34 * RAD
    s.ride = { ...newWheel({ at, yaw: yaw + Math.atan2(Math.sin(other - yaw), Math.cos(other - yaw)) * turns }), turn: 2.1 + 0.06 * Math.sin(life * 2.4), v: 0.2 }
    s.act = quiet && !turns ? { kind: 'look', tick: tickOf(launch.sunk + life - t) } : null
    return s
  }

  const eyes = (t: number, shape: number): Eye => {
    const drift = smooth((t - launch.check) / 3)
    // Along the finds; at Greg; at them again as the first ones go; and up and back, until one sees all of it.
    const line: Eye = eye(spot(1 + 0.5 * drift, -12.6, 2.5), spot(3.6 + 0.4 * drift, 6, 4.1), 0.82)
    const ox: Eye = eye(spot(OX.x + 0.4, OX.z - 7.4, 2.1), spot(OX.x + 1.5, OX.z, 1.75), 0.66)
    const first: Eye = eye(spot(-0.4, -9.8, 2.2), spot(1.4, 6, 3.3), 0.86)
    const all: Eye = eye(WIDE.at, [8, 15, -6], 0.76)
    const both: Eye = eye(spot(10.2, -7.6, 1.7), spot(12.6, 4, 3), 0.84)
    if (t < launch.greg - 0.2) return fit(line, shape)
    if (t < launch.take + 0.25) return fit(between(line, ox, smooth((t - launch.greg + 0.2) / 0.34)), shape)
    if (t < launch.sunk + 0.28) return fit(between(between(ox, first, smooth((t - launch.take - 0.25) / 0.4)), all, smooth((t - launch.take - 1.5) / 1.5)), shape)
    // Up, and away through the cloud.
    const up = Math.max(0, t - launch.opens + 0.15), lift = 26 * up * up, e = fit(both, shape)
    return { ...e, at: add(e.at, [0, 1, 0], lift), aim: add(e.aim, [0, 1, 0], lift * 1.5) }
  }
  return {
    world, to, eye: eyes, look: { style: 'trash', many: [over], weather: AIR } as Look,
    more(sink: Sink, t: number, life: number, shot: Shot): void {
      for (const { f, at, goes } of finds) {
        const k = swells(t - goes) * (f.size ?? 1)
        if (k > 0) f.draw(sink, sized(turned(at, FACES + f.turn * RAD), k), life)
        puff(sink, add(at, [0, 1, 0], f.high / 2), f.half * 1.1, t - goes)
      }
      for (const { at, r, goes } of puffs) {
        if (goes > t) break
        if (t - goes < PUFF && r / Math.hypot(at[0] - shot.at[0], at[1] - shot.at[1], at[2] - shot.at[2]) > 0.012) puff(sink, at, Math.min(5, r * 0.8), t - goes)
      }
      const o = spot(OX.x, OX.z)
      greg(sink, turned(o, FACES + (t < launch.take + 0.6 ? 26 : -38) * RAD), life, t < launch.take + 0.6 ? shot.at : null)
    },
    /** Where in the picture each of those is that have been found by then, the last one only while he is looked at. */
    marks(t: number, found: readonly number[], shot: Shot): (Mark | null)[] {
      const boxed = (o: V3, half: number, high: number): Mark | null => {
        let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity]
        for (const a of [-1, 1]) for (const b of [0, high]) {
          const p = shot.see(add(add(o, RIGHT, a * half), [0, 1, 0], b))
          if (!p) return null
          ;[x0, x1, y0, y1] = [Math.min(x0, p.x), Math.max(x1, p.x), Math.min(y0, p.y), Math.max(y1, p.y)]
        }
        return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
      }
      const seen = t < launch.greg - 0.05
      return [...finds.map(({ f, at }, i) => (seen && t >= found[i]! ? boxed(at, f.half, f.high) : null)), t >= launch.greg + 0.1 && t < launch.take ? boxed(spot(OX.x, OX.z), 2.5, 3.35) : null]
    },
  }
}

const PUFF = 0.3
/** What is left of it for a moment: a little cotton wool. */
function puff(sink: Sink, o: V3, r: number, age: number): void {
  if (age < GOES * 0.4 || age > PUFF) return
  const u = (age - GOES * 0.4) / (PUFF - GOES * 0.4), k = r * (0.75 + 0.5 * u) * (1 - u * u)
  if (k > 0.05) for (const [x, y, z] of [[0, 0, 0], [0.7, 0.2, 0.3], [-0.6, -0.1, 0.4], [0.1, 0.5, -0.5]] as const) ball(sink, turned([o[0] + x * r * (0.5 + u), o[1] + y * r * (0.5 + u), o[2] + z * r * (0.5 + u)], 0), [k * 0.6, k * 0.6, k * 0.6], white, STUFF.cloud, 7)
}
const sized = (f: Frame, k: number): Frame => ({ o: f.o, x: [f.x[0] * k, f.x[1] * k, f.x[2] * k], y: [f.y[0] * k, f.y[1] * k, f.y[2] * k], z: [f.z[0] * k, f.z[1] * k, f.z[2] * k] })
const eye = (at: V3, aim: V3, wide: number): Eye => ({ at, aim, up: [0, 1, 0], wide })
const mix = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]
const between = (a: Eye, b: Eye, u: number): Eye => ({ at: mix(a.at, b.at, u), aim: mix(a.aim, b.aim, u), up: [0, 1, 0], wide: a.wide + (b.wide - a.wide) * u })
/** In a picture that is higher than it is wide one sees as much to the sides. */
const fit = (e: Eye, shape: number): Eye => (shape >= 1.5 ? e : { ...e, wide: Math.min(1.5, 2 * Math.atan((Math.tan(e.wide / 2) * 1.5) / Math.max(0.5, shape))) })
