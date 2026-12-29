import { add, atIn, hex, unit, type Frame, type RGB } from '../../../deadwatch/ending/mesh'
import { block } from '../../../roll/props/kit'
import { puff } from '../../cast/paint'
import { BEAM, GATE, sheet } from '../../places/rally/gate'
import { frameOf } from '../../ride/cars'
import { INK, write } from '../../signs'
import { STUFF, type Car, type Site, type Sink, type State, type V3, type Weather, type World } from '../../types'
import { pointAt } from './course'
import { CUPS, type Track } from './cups'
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
    const f = sheet({ ...GATE, o: add(add(GATE.o, GATE.y, BEAM.top - 2.7), GATE.x, way > 0 ? -0.2 : 0.2) }, way > 0 ? -1 : 1)
    const g: Frame = { ...f, x: unit(add(f.x, f.y, 0.055)), y: unit(add(f.y, f.x, -0.055)) }
    block(s, g, [6.1, 0.5, 0.05], hex(0xffdf4a), 0.02, STUFF.paper)
    write(s, { ...g, o: atIn(g, [0, 0, 0.07]) }, update, { high: 0.58, wide: 11.6, lines: 1, colour: INK, middle: true, fat: 0.85 })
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

const LIGHT: readonly (readonly [far: number, wide: number, c: RGB])[] = [[15.5, 3.7, [0.27, 0.33, 0.52]], [12.8, 2.9, [0.42, 0.47, 0.6]], [10, 2, [0.62, 0.63, 0.64]]]
/** Lamps: two at the front, two at the back, and what the front ones throw on the road. */
function lamps(sink: Sink, c: Car, x: number, y: number, z: number, w: World, pool: boolean) {
  const f = frameOf(c)
  for (const k of [-1, 1]) {
    puff(sink, { ...f, o: atIn(f, [x, y, k * z]) }, [0.16, 0.2, 0.2], hex(0xfff6c8), 8, STUFF.glow)
    puff(sink, { ...f, o: atIn(f, [-x, y, k * z]) }, [0.1, 0.13, 0.16], hex(0xff3a34), 6, STUFF.glow)
  }
  if (!pool || c.air > 3) return
  const go: V3 = [Math.cos(c.yaw), 0, -Math.sin(c.yaw)], right: V3 = [-go[2], 0, go[0]]
  const at = (d: number, side: number, up: number): V3 => {
    const [px, pz] = [c.at[0] + go[0] * d + right[0] * side, c.at[2] + go[2] * d + right[2] * side]
    return [px, (w.solid.under(px, c.at[1] + 1.4, pz)?.y ?? c.at[1]) + up, pz]
  }
  for (const [i, [far, wide, colour]] of LIGHT.entries()) {
    const n = 7, near = x + 0.5 + i * 0.7, up = 0.05 + i * 0.012
    const half = (u: number) => wide * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)) * (0.62 + 0.38 * u) + 0.02
    for (let k = 0; k < n; k++) {
      const [a, b] = [k / n, (k + 1) / n], [da, db] = [near + (far - near) * a, near + (far - near) * b]
      sink.quad(at(da, -half(a), up), at(db, -half(b), up), at(db, half(b), up), at(da, half(a), up), [0, 1, 0], colour, STUFF.flat)
    }
  }
}
const FRONT: Record<string, readonly [x: number, y: number, z: number]> = { one: [1.75, 0.55, 0.5], tub: [1.8, 0.85, 0.5], shoe: [1.86, 0.62, 0.5], trolley: [1.5, 1.5, 0.55], cabinet: [1.25, 2.2, 0.62] }
export function drawLamps(sink: Sink, r: Rally, s: State, w: World): void {
  if (!CUPS[r.cup].dark) return
  const near = fieldOf(s).ducks.filter((d) => Math.hypot(d.car.at[0] - s.ride.at[0], d.car.at[2] - s.ride.at[2]) < 90)
  for (const d of near) lamps(sink, d.car, ...FRONT[d.who], w, !d.held && !d.flew && d.near)
  if (s.ride.kind === 'car') lamps(sink, s.ride, 2.45, 0.95, 0.72, w, !s.held && !s.fall)
}
