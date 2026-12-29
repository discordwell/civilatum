import { cross, sub, turned, unit, type Sink } from '../../../deadwatch/ending/mesh'
import { block, blue, lathe, orange, red, white } from '../../../roll/props/kit'
import { strut } from '../../../roll/props/ramps'
import { island } from '../../land/island'
import { mix, rise } from '../../land/noise'
import type { LooseKind, MapDef, Place, RGB, Site, V3, Weather } from '../../types'

// The map of the game: the island's own stunt park at its own place, and round it nothing but the sea and the evening sun.

/** Where things are in the park, in the map's metres (units/world/sheets/flips.md, section 3). */
export const LOT = {
  y: 8, x0: 134, x1: 254, z0: -206, z1: -98, round: 30,
  deck: { y: 17, x: 144, z: -150 },
  canvas: { x: 195, z: -150, hx: 13, hz: 6, y: 9.2 },
  pins: { x: 230, z: -150 },
} as const

const plum: RGB = [0.42, 0.33, 0.52], plum2: RGB = [0.47, 0.37, 0.57]

/** Metres inside the edge of the lot, below 0 outside it. */
export function inside(x: number, z: number): number {
  const [mx, mz] = [(LOT.x0 + LOT.x1) / 2, (LOT.z0 + LOT.z1) / 2]
  const qx = Math.abs(x - mx) - ((LOT.x1 - LOT.x0) / 2 - LOT.round), qz = Math.abs(z - mz) - ((LOT.z1 - LOT.z0) / 2 - LOT.round)
  return LOT.round - Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) - Math.min(Math.max(qx, qz), 0)
}

/** A strip of surface along +x between two heights, with sides to the floor. */
function slope(s: Sink, x0: number, x1: number, z: number, wide: number, y: (u: number) => number, top: RGB, n = 14) {
  const p = (i: number, k: number, low = false): V3 => [mix(x0, x1, i / n), low ? LOT.y : y(i / n), z + k * wide]
  for (let i = 0; i < n; i++) {
    const up = unit(cross(sub(p(i, 1), p(i, -1)), sub(p(i + 1, -1), p(i, -1))))
    for (const [a, b] of [[-1, -0.86], [-0.86, 0.86], [0.86, 1]] as const)
      s.quad(p(i, b), p(i + 1, b), p(i + 1, a), p(i, a), up, b - a > 1 ? top : i % 2 ? red : white, 0)
    for (const k of [-1, 1]) s.quad(p(i, k, true), p(i + 1, k, true), p(i + 1, k), p(i, k), [0, 0, k], blue, 0)
  }
  s.quad(p(n, 1, true), p(n, -1, true), p(n, -1), p(n, 1), [1, 0, 0], red, 0)
}

export const RAMP = { x0: 158, x1: 170, high: 4.5 }

export const PINS: LooseKind = {
  id: 'flips.pin', shape: 'post', half: [1.1, 3, 1.1], mass: 0.42, bounce: 0.4, noise: 'pin', back: 10,
  draw: (s) => lathe(s, turned([0, -3, 0], 0), [[0, 0.55], [0.2, 0.76], [1.43, 1.06], [2.35, 0.97], [3.46, 0.48, red], [3.7, 0.43, white], [3.92, 0.42, red], [4.15, 0.44],
    [4.85, 0.65], [5.45, 0.62], [5.86, 0.39], [6, 0.14]], white, 14, 1),
}

/** Until streamer/w-flips has the real one: the floor, the rim, the deck, the ramp, the pins. */
function build(site: Site) {
  const { deck, canvas, pins } = LOT
  site.draw((s) => {
    slope(s, 144, 156, deck.z, 4, (u) => mix(deck.y, LOT.y + 0.02, rise(-0.18, 1, u)), blue)
    slope(s, RAMP.x0, RAMP.x1, deck.z, 4, (u) => LOT.y + 0.02 + RAMP.high * u ** 2.08, blue)
    block(s, turned([139, deck.y - 0.3, -170], 0), [5, 0.3, 24], blue, 0.05)
  }, { solid: true, floor: 'wood' })
  site.draw((s) => {
    for (let i = 0; i < 9; i++) for (const y of [0, 2.9, 5.8]) strut(s, turned([143, LOT.y + y, -192 + i * 5.6], Math.PI / 2))
    for (let i = 2; i < 12; i += 2) {
      const [x, y] = [RAMP.x0 + i, LOT.y + 0.06 + RAMP.high * ((i + 0.8) / 12) ** 2.08]
      for (const k of [-1, 1]) s.quad([x - 0.7, y - 0.35, deck.z + k * 2], [x + 0.9, y, deck.z], [x + 1.7, y + 0.35, deck.z], [x + 0.1, y, deck.z + k * 2], [0, 1, 0], white, 3)
    }
  })
  // The rim: a quarter pipe round the lot, open at the gate.
  site.draw((s) => {
    const n = 96
    const mid: V3 = [(LOT.x0 + LOT.x1) / 2, LOT.y, (LOT.z0 + LOT.z1) / 2]
    const edge = (a: number): [number, number] => {
      let r = 40
      while (inside(mid[0] + Math.cos(a) * r, mid[2] + Math.sin(a) * r) > 0) r += 0.5
      return [mid[0] + Math.cos(a) * r, mid[2] + Math.sin(a) * r]
    }
    const at = Array.from({ length: n + 1 }, (_, i) => edge((i / n) * Math.PI * 2))
    for (let i = 0; i < n; i++) {
      if (Math.hypot(at[i][0] - 140, at[i][1] + 109) < 7) continue
      const out = (j: number) => {
        const [p, q] = [at[(j + n - 1) % n], at[(j + 1) % n]]
        const l = Math.hypot(q[0] - p[0], q[1] - p[1])
        return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l] as const
      }
      const p = (j: number, k: number): V3 => {
        const a = (k / 5) * 1.32, [ox, oz] = out(j % n)
        return [at[j][0] + ox * 4 * Math.sin(a), LOT.y + 4 * (1 - Math.cos(a)), at[j][1] + oz * 4 * Math.sin(a)]
      }
      for (let k = 0; k < 5; k++) {
        const up = unit(cross(sub(p(i + 1, k), p(i, k)), sub(p(i, k + 1), p(i, k))))
        s.quad(p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1), up[1] < 0 ? [-up[0], -up[1], -up[2]] : up, k === 4 ? orange : plum2, 0)
      }
    }
  }, { solid: true, floor: 'road' })
  site.draw((s) => {
    for (const k of [-1, 1]) {
      block(s, turned([canvas.x, canvas.y - 0.25, canvas.z + k * (canvas.hz + 0.4)], 0), [canvas.hx + 0.8, 0.25, 0.4], blue, 0.08)
      block(s, turned([canvas.x + k * (canvas.hx + 0.4), canvas.y - 0.25, canvas.z], 0), [0.4, 0.25, canvas.hz], blue, 0.08)
      for (let i = 0; i < 6; i++) block(s, turned([canvas.x + (i - 2.5) * 5, LOT.y + 0.4, canvas.z + k * (canvas.hz + 0.4)], 0), [0.16, 0.6, 0.16], blue, 0.04)
    }
  }, { solid: true, floor: 'metal' })
  for (let row = 0; row < 4; row++) for (let i = 0; i <= row; i++) site.loose(PINS, pins.x + row * 4, pins.z + (i - row / 2) * 4.4)
  site.spot('deck', 142, -150, 0, deck.y)
}

const yard: Place = {
  id: 'flips', file: 'fliplot final FINAL 2', x: 194, z: -152, rx: 72, rz: 64,
  land(x, z, y) {
    const e = inside(x, z)
    const { canvas } = LOT
    const pit = Math.abs(x - canvas.x) < canvas.hx + 0.5 && Math.abs(z - canvas.z) < canvas.hz + 0.5 ? 1.6 : 0
    return mix(y, LOT.y, rise(-9, 1, e)) - pit
  },
  paint: (x, z) => (inside(x, z) > -1 ? { floor: 'road', tint: (Math.floor(x / 12) + Math.floor(z / 12)) % 2 ? plum : plum2 } : null),
  build,
}

/** Always the last ten minutes of a summer day. */
export const EVENING: Weather = {
  top: [0.42, 0.36, 0.78], low: [1, 0.62, 0.36], sun: unit([0.72, 0.62, -0.13]), glow: [1.16, 0.92, 0.72], shade: [0.5, 0.42, 0.72], haze: [140, 620], clouds: 0.5, rain: 0,
}

export const map: MapDef = {
  id: 'flipLot', half: 330, sea: 0,
  land(x, z) {
    // Its piece of the island, and then it goes down into the sea.
    const out = Math.max(Math.abs(x - yard.x) - yard.rx, Math.abs(z - yard.z) - yard.rz, 0)
    return mix(island.land(x, z), -7, rise(14, 34, out))
  },
  paint: island.paint,
  weather: EVENING,
  places: [yard],
  start: { at: [142.2, LOT.deck.y, LOT.deck.z], yaw: 0 },
}
