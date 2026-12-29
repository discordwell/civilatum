import { add, atIn, hex, unit, type Frame } from '../../../deadwatch/ending/mesh'
import { block } from '../../../roll/props/kit'
import { puff } from '../../cast/paint'
import { BEAM, GATE, sheet } from '../../places/rally/gate'
import { frameOf } from '../../ride/cars'
import { INK, write } from '../../signs'
import { STUFF, type Beam, type Car, type Site, type Sink, type State, type V3, type Weather } from '../../types'
import { pointAt } from './course'
import { CUPS, type Track } from './cups'
import type { Who } from './ducks'
import { fieldOf } from './field'
import type { Rally } from './state'

// Each cup has its own light: noon; a sun so low that every cone throws a shadow of six metres; rain; and a night without lamps,
// but for those one drives with.

const noon: Weather = { top: hex(0x174ce1), low: hex(0xa2eaff), sun: [-0.4, 0.82, 0.41], glow: [1.08, 1.03, 0.94], shade: hex(0x6a78c4), haze: [140, 620], clouds: 0.5, rain: 0 }
export const SKIES: readonly Weather[] = [
  noon,
  { ...noon, top: hex(0x3b6fd6), low: hex(0xffc98a), sun: [-0.62, 0.27, 0.74], glow: [1.3, 1.02, 0.7], shade: [0.55, 0.47, 0.8], haze: [90, 560], clouds: 0.6 },
  { ...noon, top: hex(0x514a8c), low: hex(0xb9b4dc), sun: [-0.35, 0.9, 0.3], glow: [0.95, 0.94, 1.02], shade: [0.56, 0.55, 0.82], haze: [50, 360], clouds: 1, rain: 0.75 },
  { ...noon, top: hex(0x0a1038), low: hex(0x2c4390), sun: [-0.5, 0.62, 0.6], glow: [0.56, 0.66, 1.06], shade: [0.2, 0.24, 0.52], haze: [70, 420], clouds: 0.25 },
]

/** What is stuck across the name of the game, where one reads it as one comes. */
export function setUpdate(site: Site, cup: number): void {
  const { update, way } = CUPS[cup]
  if (!update) return
  site.draw((s) => {
    const f = sheet({ ...GATE, o: add(add(GATE.o, GATE.y, BEAM.top - 2.98), GATE.x, way > 0 ? -0.2 : 0.2) }, way > 0 ? -1 : 1)
    const g: Frame = { ...f, x: unit(add(f.x, f.y, 0.04)), y: unit(add(f.y, f.x, -0.04)) }
    block(s, g, [6.1, 0.42, 0.05], hex(0xffdf4a), 0.02, STUFF.paper)
    write(s, { ...g, o: atIn(g, [0, 0, 0.07]) }, update, { high: 0.54, wide: 11.6, lines: 1, colour: INK, middle: true, fat: 0.85 })
  }, { seen: 500 })
}

// ---- rain

/** Metres along the way it is driven, metres to the right, and how wide. */
const PUDDLES = [[78, 1.5, 3], [262, -2, 3.2], [300, 2, 3], [458, -1, 2.8], [566, 1.5, 3.1]] as const
const wet = new WeakMap<Track, readonly (readonly [x: number, z: number, r: number])[]>()
export function puddles(t: Track, cup: number): readonly (readonly [x: number, z: number, r: number])[] {
  if (!CUPS[cup].wet) return []
  let p = wet.get(t)
  if (!p) wet.set(t, (p = PUDDLES.map(([s, off, r]) => { const [x, , z] = pointAt(t, s, off); return [x, z, r] as const })))
  return p
}
export function setPuddles(site: Site, t: Track, cup: number): void {
  const all = puddles(t, cup)
  if (!all.length) return
  site.draw((s) => {
    for (const [k, [x, z, r]] of all.entries()) {
      const n = 22
      const p = (i: number, more: number): V3 => {
        const a = (i / n) * Math.PI * 2, q = r * more * (1 + 0.13 * Math.sin(a * 3 + k) + 0.07 * Math.sin(a * 5 + k * 2))
        const [px, pz] = [x + Math.cos(a) * q, z + Math.sin(a) * q * 0.8]
        return [px, site.land(px, pz) + 0.05, pz]
      }
      const mid: V3 = [x, site.land(x, z) + 0.05, z]
      for (let i = 0; i < n; i++) {
        s.quad(mid, p(i + 1, 0.9), p(i, 0.9), mid, [0, 1, 0], hex(0x9db7e8), STUFF.gloss)
        s.quad(p(i, 0.9), p(i + 1, 0.9), p(i + 1, 1.08), p(i, 1.08), [0, 1, 0], hex(0x2b3a58), STUFF.matt)
      }
    }
  }, { seen: 260 })
}

// ---- night

const LAMP: Record<Who | 'him', readonly [x: number, y: number, z: number]> =
  { him: [2.45, 0.95, 0.72], one: [1.75, 0.55, 0.5], tub: [1.8, 0.85, 0.5], shoe: [1.86, 0.62, 0.5], trolley: [1.5, 1.5, 0.55], cabinet: [1.25, 2.2, 0.62] }
/** Whoever drives near him with lamps on, he first. */
const lit = (s: State): (readonly [Who | 'him', Car])[] => [
  ...(s.ride.kind === 'car' ? [['him', s.ride] as const] : []),
  ...fieldOf(s).ducks.filter((d) => Math.hypot(d.car.at[0] - s.ride.at[0], d.car.at[2] - s.ride.at[2]) < 90).map((d) => [d.who, d.car] as const),
]
/** Two at the front, two at the back. */
export function drawLamps(sink: Sink, r: Rally, s: State): void {
  if (!CUPS[r.cup].dark) return
  for (const [who, car] of lit(s)) for (const k of [-1, 1]) {
    const f = frameOf(car), [x, y, z] = LAMP[who]
    puff(sink, { ...f, o: atIn(f, [x, y, k * z]) }, [0.16, 0.2, 0.2], hex(0xfff6c8), 8, STUFF.glow)
    puff(sink, { ...f, o: atIn(f, [-x, y, k * z]) }, [0.1, 0.13, 0.16], hex(0xff3a34), 6, STUFF.glow)
  }
}
/** And what the front ones throw on the road, the cones and each other. */
export function beamsOf(r: Rally, s: State): Beam[] {
  if (!CUPS[r.cup].dark) return []
  return lit(s).map(([who, car]) => {
    const f = frameOf(car), [x, y] = LAMP[who], long = Math.hypot(f.x[0], f.x[2]) || 1
    return { at: atIn(f, [x, y, 0]), way: [f.x[0] / long, f.x[2] / long], reach: who === 'him' ? 34 : 22 }
  })
}
