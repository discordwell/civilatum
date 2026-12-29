import { box, hex, sub, turned, unit, cross, type RGB, type Sink } from '../../deadwatch/ending/mesh'
import { clamp, ease } from '../../roll/math'
import { block, blue, gold, red, white } from '../../roll/props/kit'
import { bathDuck, cabinetDuck } from '../cast'
import type { Actor, MapDef, Paint, Place, Site, V3, Way } from '../types'
import { rival } from './rival'
import { castPose } from './stance'
import { BALL, BARREL, CARTON, CONE, PIN, TYRE } from './things'

// Where the cars are tuned: `?game=streamer&only=world&map=carpark&ride=racer`. Straight ahead of the start stands a wall of
// boxes. Everything else one does with a car is round it.

const LOT = { x: 128, south: 104, north: 126 }
/** Metres past the edge of the asphalt, below 0 on it. */
const past = (x: number, z: number) => Math.max(Math.abs(x) - LOT.x, z - LOT.south, -z - LOT.north)
/** The banked bend: round this point, from this radius to that, on the west side; and the hill, and the pond. */
const BANK = { x: -74, z: 12, from: 20, to: 50, high: 8.5 }
const HILL = { x: -58, z: -76, r: 34, high: 8.5 }
const POND = { x: 110, z: 86, r: 15 }
const ICE = { x: 40, z: 66, r: 13 }
const TOP = 0
const RIM = 36

function land(x: number, z: number): number {
  let y = TOP
  const [bx, bz] = [x - BANK.x, z - BANK.z]
  const r = Math.hypot(bx, bz)
  // It rises towards its two ends, so that one comes into it on the flat.
  const west = ease((-bx / (r || 1) + 0.1) / 0.9)
  y += BANK.high * ease((r - BANK.from) / (BANK.to - BANK.from)) ** 1.2 * west * ease((BANK.to + 14 - r) / 13)
  const h = Math.hypot(x - HILL.x, (z - HILL.z) * 1.25)
  y += HILL.high * ease(1 - h / HILL.r)
  const p = Math.hypot(x - POND.x, z - POND.z)
  y -= 4 * ease((POND.r - p) / 7)
  // A rim of grass all round, higher than anybody gets with his foot down: he turns up there and comes down again.
  return y + RIM * ease(past(x, z) / 38)
}

const asphalt: RGB = [0.45, 0.49, 0.6], worn: RGB = [0.5, 0.54, 0.65], green: RGB = [0.52, 0.8, 0.42]
function paint(x: number, z: number): Paint {
  if (past(x, z) > 0) return { floor: 'grass', tint: green }
  if (Math.hypot(x - POND.x, z - POND.z) < POND.r + 3) return { floor: 'sand', tint: [0.96, 0.85, 0.6] }
  if (Math.hypot(x - ICE.x, z - ICE.z) < ICE.r) return { floor: 'ice', tint: [0.75, 0.93, 1] }
  if (Math.hypot(x - HILL.x, (z - HILL.z) * 1.25) < HILL.r - 3) return { floor: 'grass', tint: green }
  return { floor: 'road', tint: (Math.floor(x / 32) + Math.floor(z / 32)) % 2 ? asphalt : worn }
}

/** A ramp to jump off: it bends up towards its lip. `at` is the middle of its foot, and it goes along +x of the frame. */
function ramp(s: Sink, x: number, z: number, yaw: number, long: number, high: number, wide: number, c: RGB) {
  const f = turned([x, TOP, z], yaw)
  const n = 10
  const p = (i: number, side: number, y = 1): V3 => {
    const u = i / n, h = high * u ** 1.55 * y + 0.02
    return [0, 1, 2].map((k) => f.o[k] + f.x[k] * u * long + f.y[k] * h + f.z[k] * side * wide) as unknown as V3
  }
  for (let i = 0; i < n; i++) {
    const up = unit(cross(sub(p(i, 1), p(i, -1)), sub(p(i + 1, -1), p(i, -1))))
    for (const [a, b] of [[-1, -0.82], [-0.82, 0.82], [0.82, 1]]) s.quad(p(i, b), p(i + 1, b), p(i + 1, a), p(i, a), up, b - a > 1 ? c : i % 2 ? red : white, 0)
    for (const k of [-1, 1]) s.quad(p(i, k, 0), p(i + 1, k, 0), p(i + 1, k), p(i, k), [f.z[0] * k, 0, f.z[2] * k], blue, 0)
  }
  s.quad(p(n, 1, 0), p(n, -1, 0), p(n, -1), p(n, 1), f.x, red, 0)
}

/** Paint on the ground. */
function line(s: Sink, x0: number, z0: number, x1: number, z1: number, wide: number, c = white, y = 0.03) {
  const l = Math.hypot(x1 - x0, z1 - z0) || 1
  const [a, b] = [((z1 - z0) / l) * wide, (-(x1 - x0) / l) * wide]
  s.quad([x0 + a, y, z0 + b], [x1 + a, y, z1 + b], [x1 - a, y, z1 - b], [x0 - a, y, z0 - b], [0, 1, 0], c, 3)
}
function ring(s: Sink, x: number, z: number, r: number, wide: number, c = white, from = 0, to = Math.PI * 2) {
  const n = Math.ceil(((to - from) * r) / 2)
  for (let i = 0; i < n; i++) {
    const [a, b] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n]
    line(s, x + Math.cos(a) * r, z + Math.sin(a) * r, x + Math.cos(b) * r, z + Math.sin(b) * r, wide, c)
  }
}

const EIGHT = { x: 27, z: 18, r: 25 }
/** The lap: anticlockwise round the lot, through the bank. */
const LAP: readonly (readonly [number, number])[] = [[40, 92], [0, 92], [-44, 86], [-84, 60], [-108, 36], [-116, 8], [-108, -20], [-86, -38], [-52, -36], [-22, -46],
  [12, -48], [48, -52], [84, -46], [106, -18], [110, 16], [104, 46], [72, 58], [66, 78]]

const trampoline = (x: number, z: number): Actor<{ hit: number }> => ({
  id: 'carpark.trampoline', at: [x, 0, z], wakes: 400,
  begin: () => ({ hit: -99 }),
  step() {},
  body: () => [{ shape: 'post', f: turned([x, 0.17, z], 0), half: [5, 0.17, 5], floor: 'rubber', bounce: 1.1 }],
  hit(me, _i, _hard, s) { me.hit = s.tick },
  draw(me, s, state) {
    const sag = Math.exp(-(state.tick - me.hit) / 12) * Math.cos((state.tick - me.hit) * 0.6)
    const n = 20
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2]
      const p = (t: number, r: number, y: number): V3 => [x + Math.cos(t) * r, y, z + Math.sin(t) * r]
      s.quad(p(a, 4.2, 0.3), p(b, 4.2, 0.3), p(b, 0, 0.3 - sag * 0.28), p(a, 0, 0.3 - sag * 0.28), [0, 1, 0], i % 2 ? hex(0x3a3f66) : hex(0x4a5080), 0)
      s.quad(p(a, 5, 0.34), p(b, 5, 0.34), p(b, 4.2, 0.34), p(a, 4.2, 0.34), [0, 1, 0], i % 2 ? red : white, 0)
      const out: V3 = [Math.cos((a + b) / 2), 0, Math.sin((a + b) / 2)]
      s.quad(p(a, 5, 0), p(b, 5, 0), p(b, 5, 0.34), p(a, 5, 0.34), out, i % 2 ? red : white, 0)
    }
  },
})

function build(site: Site) {
  // ---- straight ahead: the wall of forty boxes, behind it something that does not give, and behind that, for him, the pins: ten for
  // whoever has been slow, and twenty-one where the fast ones come down
  const wall = (x: number, z: number) => {
    for (let row = 0; row < 5; row++) for (let i = 0; i < 8; i++) {
      const k = CARTON.half
      site.loose(CARTON, x + (i - 3.5 + (row % 2) * 0.5 - 0.25) * k[0] * 2.03, z, { y: row * k[1] * 2, yaw: (site.dice() - 0.5) * 0.05 })
    }
  }
  wall(0, -57)
  site.draw((s) => {
    for (let i = 0; i < 6; i++) block(s, turned([(i - 2.5) * 5, 1, -78], 0), [2.46, 1, 0.8], i % 2 ? gold : hex(0xe7ebf5), 0.12)
  }, { solid: true, floor: 'stone' })
  for (let i = 0; i < 9; i++) site.loose(TYRE, -11 + i * 2.6 + site.dice(), -85 + site.dice() * 3, { y: (i % 3) * 0.02 })
  const pins = (x: number, z: number, rows: number) => {
    for (let row = 0; row < rows; row++) for (let i = 0; i <= row; i++) site.loose(PIN, x + (i - row / 2) * 2.08, z - row * 1.8)
  }
  pins(0, -100, 4)
  pins(0, -107, 6)

  // ---- three ramps side by side, each higher than the last
  const hills = [[62, 9, 1.7, 3.2, gold], [76, 11, 3, 3.6, hex(0xffa22e)], [91, 13, 4.8, 4, red]] as const
  site.draw((s) => { for (const [x, long, high, wide, c] of hills) ramp(s, x, 34, Math.PI / 2, long, high, wide, c) }, { solid: true, floor: 'wood' })

  // ---- pins, and what to roll at them
  pins(38, -72, 4)
  for (let i = 0; i < 4; i++) site.loose(BALL, 52 + i * 4 + site.dice() * 2, -84 + site.dice() * 6)
  for (const [i, [x, y]] of [[0, 0], [2, 0], [4, 0], [1, 1], [3, 1], [2, 2]].entries()) site.loose(BARREL, -26 + x * 1.0, -62 - (i % 2) * 0.02, { y: y * 1.93 })

  // ---- the figure of eight, and a slalom
  for (const k of [-1, 1]) for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    site.loose(CONE, EIGHT.x * k + Math.cos(a) * (EIGHT.r - 7), EIGHT.z + Math.sin(a) * (EIGHT.r - 7))
  }
  for (let i = 0; i < 9; i++) site.loose(CONE, -50 + i * 11, 74 + (i % 2) * 0.5)
  site.actor(trampoline(-14, 58))
  site.water({ id: 'pond', y: -0.7, inside: (x, z) => Math.hypot(x - POND.x, z - POND.z) < POND.r + 2, box: [POND.x - 24, POND.z - 24, POND.x + 24, POND.z + 24] })

  // ---- paint
  site.draw((s) => {
    for (const k of [-1, 1]) {
      ring(s, EIGHT.x * k, EIGHT.z, EIGHT.r, 0.16)
      ring(s, EIGHT.x * k, EIGHT.z, EIGHT.r - 9, 0.16)
    }
    for (let z = 84; z > -54; z -= 6) if (Math.abs(z - EIGHT.z) > 27) line(s, 0, z, 0, z - 3, 0.18, gold)
    for (let i = 0; i < 12; i++) line(s, -34 + i * 6, 103, -34 + i * 6, 94, 0.12)
    line(s, -34, 103, 32, 103, 0.12)
    for (const [x, , , wide] of hills) for (let i = 0; i < 3; i++) {
      line(s, x - wide * 0.5, 46 + i * 4, x, 43.6 + i * 4, 0.3, white)
      line(s, x + wide * 0.5, 46 + i * 4, x, 43.6 + i * 4, 0.3, white)
    }
    for (let i = 0; i < 24; i++) {
      const a = Math.PI * (0.62 + (i / 24) * 0.78)
      const [c, d] = [Math.cos(a), Math.sin(a)]
      const p = (r: number): V3 => {
        const [x, z] = [BANK.x + c * r, BANK.z + d * r]
        return [x, land(x, z) + 0.06, z]
      }
      const [q, e] = [p(48), p(49.6)]
      const b = Math.PI * (0.62 + ((i + 0.9) / 24) * 0.78)
      const g: V3 = [BANK.x + Math.cos(b) * 48, land(BANK.x + Math.cos(b) * 48, BANK.z + Math.sin(b) * 48) + 0.06, BANK.z + Math.sin(b) * 48]
      const h: V3 = [BANK.x + Math.cos(b) * 49.6, land(BANK.x + Math.cos(b) * 49.6, BANK.z + Math.sin(b) * 49.6) + 0.06, BANK.z + Math.sin(b) * 49.6]
      s.quad(q, e, h, g, [0, 1, 0], i % 2 ? red : white, 0)
    }
  })
  site.draw((s) => {
    for (const [x, z] of [[-122, -98], [122, -98], [-122, 98]]) {
      box(s, turned([x, 5, z], 0), [0.2, 5, 0.2], hex(0x55607c))
      box(s, turned([x, 10, z], 0.7), [1.6, 0.25, 0.5], hex(0xfff1bd))
    }
  }, { solid: true })

  site.spot('start', 0, 84, Math.PI / 2)
  site.spot('wall', 0, -20, Math.PI / 2)
  site.spot('ramps', 76, 66, Math.PI / 2)
  site.spot('bank', -60, 74, Math.PI * 0.84)
  site.spot('hill', -10, -80, Math.PI)
  site.spot('pins', 38, -30, Math.PI / 2)
  site.spot('eight', 0, 44, Math.PI / 2)
  site.spot('trampoline', -14, 90, Math.PI / 2)
  site.spot('pond', 72, 94, 0.2)
  const lap: Way = { id: 'lap', loop: true, points: LAP.map(([x, z]): V3 => [x, clamp(land(x, z), -1, 20), z]) }
  site.way(lap)
  // Two who were here first.
  for (const [i, draw] of [bathDuck, cabinetDuck].entries()) site.actor(rival({
    id: `carpark.duck${i}`, at: [0, 0, 0], wakes: 400, way: lap, model: 'racer', skill: 0.4 + i * 0.35, odd: 3 + i, from: 60 + i * 24,
    draw(s, { car, me, hurt }) {
      const { f } = castPose(car)
      draw(s, f, { turn: car.wheels[0].turn, steer: -car.steer * 0.5, drive: me.far / 9, look: 0, lose: Math.max(0, 1 - hurt / 90) })
    },
  }))
}

const lot: Place = { id: 'lot', file: 'car park', x: 0, z: 0, rx: LOT.x, rz: LOT.north, build }

export const carpark: MapDef = {
  id: 'carpark', half: 168, sea: null, land, paint, places: [lot],
  weather: { top: [0.3, 0.68, 0.95], low: [0.88, 0.95, 0.98], sun: [-0.55, 0.7, 0.45], glow: [1.08, 1.02, 0.92], shade: [0.6, 0.62, 0.86], haze: [120, 520], clouds: 0.4, rain: 0 },
  start: { at: [0, 0, 84], yaw: Math.PI / 2 },
}
