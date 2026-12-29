import { block } from '../../../roll/props/kit'
import { grow } from '../../land/nature'
import { island } from '../../land/island'
import { along, LONG } from '../../places/ring/road'
import { letOut } from '../../places/ring/ducks'
import { TITLE, type Title } from '../../places/plate/letters'
import { TOP } from '../../places/plate/ground'
import { NORTH, TITLE as AT } from '../../places/plate/plan'
import { LETTER, ROW } from '../../places/plate/title'
import { INK, write } from '../../signs'
import { hex, atIn, turned, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { STUFF, type MapDef, type Shot, type Site, type State, type Weather, type World } from '../../types'

// Every time the button was reached the game gets an update nobody asked for: ducks on the road, night, snow, and then two of
// them at once. A sticker on the title says so. Hats and everybody who was brought somewhere stay.

export interface Round { ducks: boolean; night: boolean; snow: boolean }
const ONE: readonly Round[] = [
  { ducks: false, night: false, snow: false }, { ducks: true, night: false, snow: false }, { ducks: false, night: true, snow: false }, { ducks: false, night: false, snow: true },
]
const TWO: readonly Round[] = [{ ducks: true, night: true, snow: false }, { ducks: false, night: true, snow: true }, { ducks: true, night: false, snow: true }]
/** `level`: how often the button was reached before. */
export const roundOf = (level: number): Round => ONE[level] ?? (level < 7 ? TWO[(level - 4) % 3] : { ducks: true, night: true, snow: true })
/** The sticker, in his words. */
export const wordsOf = (level: number): string => ['', 'now with ducks', 'now at night', 'now with snow'][level] ?? 'now with everything'

// ---- snow

/** Metres along the ring between two patches of ice, and how long one is. */
const EVERY = 100, ICE = 6
const WHITE: RGB = [0.93, 0.96, 1]
function* icy(site: Site): Generator<void> {
  yield* grow(site)
  for (let k = 0; k < Math.floor(LONG / EVERY); k++) {
    const s = 66 + k * EVERY
    const side = k % 2 ? 1.6 : -1.6
    site.draw((sink) => {
      const n = 18
      const p = (i: number, r: number, up: number): V3 => {
        const a = (i / n) * Math.PI * 2
        const q = r * (1 + 0.12 * Math.sin(a * 3 + k) + 0.07 * Math.sin(a * 5 + k * 2))
        const at = along(s + Math.cos(a) * q * ICE, side + Math.sin(a) * q * 2.5)
        return [at.x, site.land(at.x, at.z) + up, at.z]
      }
      const o = along(s, side)
      const mid: V3 = [o.x, site.land(o.x, o.z) + 0.05, o.z]
      for (let i = 0; i < n; i++) {
        sink.quad(mid, p(i + 1, 0.86, 0.05), p(i, 0.86, 0.05), mid, [0, 1, 0], hex(0xaee4ff), STUFF.gloss)
        sink.quad(p(i, 0.86, 0.05), p(i + 1, 0.86, 0.05), p(i + 1, 1, 0.03), p(i, 1, 0.03), [0, 1, 0], WHITE, STUFF.matt)
      }
    }, { solid: true, floor: 'ice', seen: 260 })
  }
}
const snowy: MapDef = {
  ...island,
  // Another one for whoever keeps the map built last (builds/worldLoad.ts).
  id: 'island-snow',
  paint(x, z, y, steep) {
    const p = island.paint(x, z, y, steep)
    if (p.floor === 'wet') return p
    const k = 0.965 + 0.035 * Math.sin(x * 0.11 + Math.sin(z * 0.07) * 2)
    return { floor: p.floor, tint: p.floor === 'grass' ? [WHITE[0] * k, WHITE[1] * k, WHITE[2]] : mixed(p.tint ?? WHITE, 0.45) }
  },
  build: icy,
}
const mixed = (c: RGB, u: number): RGB => [c[0] + (WHITE[0] - c[0]) * u, c[1] + (WHITE[1] - c[1]) * u, c[2] + (WHITE[2] - c[2]) * u]
export const mapOf = (level: number): MapDef => (roundOf(level).snow ? snowy : island)

// ---- the light

const EVENING: Partial<Weather> = { top: hex(0x4a5fc4), low: hex(0xffc48a), sun: [-0.72, 0.3, 0.62], glow: [1.26, 1, 0.72], shade: [0.55, 0.48, 0.8] }
const WINTER: Partial<Weather> = { top: hex(0x8fb4dc), low: hex(0xeaf2fb), glow: [1.03, 1.02, 1.02], shade: [0.66, 0.72, 0.96], haze: [60, 420], clouds: 0.8 }
export function lightOf(level: number): Partial<Weather> | null {
  const { ducks, night, snow } = roundOf(level)
  return snow ? WINTER : ducks && !night ? EVENING : null
}

export function set(s: State, level: number): void {
  const { ducks, night } = roundOf(level)
  s.night = night ? 1 : 0
  if (ducks) letOut(s)
}

// ---- to look at

const FLAKES = 230, BOX = 26
/** The flakes are near the eye and go with it, so that it snows everywhere at the price of one cloud. */
function falls(sink: Sink, s: State, shot: Shot): void {
  const t = s.tick / 60
  for (let i = 0; i < FLAKES; i++) {
    const wrapped = (v: number, by: number, eye: number): number => eye + (((v - by - eye) % BOX) + BOX * 1.5) % BOX - BOX / 2
    const x = wrapped(i * 7.13, -t * 0.7 - Math.sin(t * 0.9 + i) * 0.4, shot.at[0])
    const y = wrapped(i * 3.71, t * (1.7 + (i % 5) * 0.22), shot.at[1])
    const z = wrapped(i * 11.17, t * 0.3 + Math.cos(t * 0.7 + i * 2) * 0.4, shot.at[2])
    const d: V3 = [x - shot.at[0], y - shot.at[1], z - shot.at[2]]
    const far = Math.hypot(...d)
    if (far < 2.2) continue
    const r = 0.028 + 0.016 * (i % 3) + far * 0.0012
    const n: V3 = [-d[0] / far, -d[1] / far, -d[2] / far]
    const across = Math.hypot(n[0], n[2]) || 1
    const a: V3 = [n[2] / across, 0, -n[0] / across]
    const p = (k: number): V3 => {
      const u = i + (k * Math.PI) / 3
      return [x + a[0] * Math.cos(u) * r, y + Math.sin(u) * r, z + a[2] * Math.cos(u) * r]
    }
    sink.quad(p(0), p(1), p(2), p(3), n, [1, 1, 1], STUFF.flat)
    sink.quad(p(3), p(4), p(5), p(0), n, [1, 1, 1], STUFF.flat)
  }
}

const LAMP: readonly (readonly [far: number, wide: number, c: RGB])[] = [[25, 5.2, [0.25, 0.31, 0.5]], [19, 3.9, [0.4, 0.45, 0.56]], [13, 2.6, [0.62, 0.62, 0.6]]]
/** At night the lamp on his helmet shines 25 m, and that is how far one sees what lies on the road. */
function lamp(sink: Sink, s: State, w: World): void {
  const r = s.ride
  if (r.kind !== 'wheel' || s.fall || s.held || r.air > 20) return
  const [go, right]: [V3, V3] = [[Math.cos(r.yaw), 0, -Math.sin(r.yaw)], [Math.sin(r.yaw), 0, Math.cos(r.yaw)]]
  const at = (d: number, side: number, up: number): V3 => {
    const [x, z] = [r.at[0] + go[0] * d + right[0] * side, r.at[2] + go[2] * d + right[2] * side]
    return [x, (w.solid.under(x, r.at[1] + 1.2, z)?.y ?? r.at[1]) + up, z]
  }
  LAMP.forEach(([far, wide, c], i) => {
    const n = 14, near = 2.2 + i * 1.1, up = 0.1 + i * 0.02
    const half = (u: number): number => wide * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)) * (0.55 + 0.45 * u) + 0.02
    for (let k = 0; k < n; k++) {
      const [a, b] = [k / n, (k + 1) / n]
      const [da, db] = [near + (far - near) * a, near + (far - near) * b]
      const q = [at(da, -half(a), up), at(db, -half(b), up), at(db, half(b), up), at(da, half(a), up)] as const
      // Not up a wall and not down a hole.
      if (Math.abs(q[0][1] - q[1][1]) > 1.6 || Math.abs(q[0][1] - q[3][1]) > 1.6) continue
      sink.quad(...q, [0, 1, 0], c, STUFF.flat)
    }
  })
}

/** The sticker leans across the last letters, crooked, and goes when they do. */
function sticker(sink: Sink, s: State, level: number, shot: Shot): void {
  const words = wordsOf(level)
  const t = s.cast[TITLE] as Title | undefined
  if (!words || !t || t.fly.length || t.row[4] < 0 || Math.hypot(shot.at[0] - AT.x, shot.at[2] - AT.z) > 90) return
  const look = NORTH + Math.PI
  const f = turned([AT.x, TOP, AT.z], look)
  const o = atIn(f, [LETTER.thick / 2 + 0.16, LETTER.high * 0.42, -ROW[4].across + 0.6])
  // The page of it: to the right as one reads, up, and towards whoever reads.
  const [cos, sin] = [Math.cos(0.09), Math.sin(0.09)]
  const right: V3 = [-f.z[0], 0, -f.z[2]]
  const g = { o, x: [right[0] * cos, sin, right[2] * cos] as V3, y: [-right[0] * sin, cos, -right[2] * sin] as V3, z: f.x }
  const wide = words.length * 0.24 + 0.5
  block(sink, g, [wide, 0.62, 0.05], hex(0xffdf4a), 0.03, STUFF.paper)
  write(sink, { ...g, o: atIn(g, [0, 0, 0.08]) }, words, { high: 0.62, wide: wide * 2 - 0.5, lines: 1, colour: INK, middle: true, fat: 0.9 })
}

export function draw(sink: Sink, s: State, w: World, shot: Shot, level: number): void {
  const { night, snow } = roundOf(level)
  if (s.ride.at[1] > 900 || (s.held && s.held !== 'sky')) return
  if (snow) falls(sink, s, shot)
  if (night && (s.night ?? 0) > 0.5) lamp(sink, s, w)
  sticker(sink, s, level, shot)
}
