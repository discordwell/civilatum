import { ball, box, dice, FLOATS, hex, rod, Sink, stamp, turned, type V3 } from '../deadwatch/ending/mesh'
import { floor, gapAt, inside, profile, rail, slope, width } from './course'
import { place, point } from './model'
import { at, cactus, car, cone, crate, peg, pennant, wagon } from './toys'
import { T } from './tuning'

const cream = 0xfff2cb
const blue = 0x266aaa
const navy = 0x303858
const red = 0xf53a41
const sun = 0xffbf29
const chocolate = 0x9a4828

// The tops and sides meet exactly, including on the inside bend of a climb.
function slab(m: Sink, a: number, b: number, l: number, r: number, top: number, height: number, color: number,
  side = color, high = false) {
  const P = (x: number, z: number, dy = 0) =>
    point(x, floor(x) + top - dy + (high ? rail(x) : 0), z + (high ? inside(x) : 0))
  const A = P(a, l), B = P(a, r), C = P(b, r), D = P(b, l)
  const f = place((a + b) / 2, 0, 0, slope((a + b) / 2, high))
  const inv = (p: V3): V3 => [-p[0], -p[1], -p[2]]
  const c = hex(side)
  m.quad(A, B, C, D, f.y, hex(color), 0)
  if (height <= 0) return
  const E = P(a, l, height), F = P(a, r, height), G = P(b, r, height), H = P(b, l, height)
  m.quad(E, F, G, H, inv(f.y), c, 0)
  m.quad(A, E, F, B, inv(f.x), c, 0)
  m.quad(C, D, H, G, f.x, c, 0)
  m.quad(B, C, G, F, f.z, c, 0)
  m.quad(A, D, H, E, inv(f.z), c, 0)
}

function chevron(m: Sink, x: number, y: number, color: number, high = false) {
  const P = (u: number, z: number) => point(u, floor(u) + y + (high ? rail(u) : 0), z + (high ? inside(u) : 0))
  for (const sign of [-1, 1]) {
    const z = sign * (high ? 0.53 : 0.87)
    m.quad(P(x - 0.46, z), P(x, 0), P(x + 0.38, 0), P(x - 0.08, z), [0, 1, 0], hex(color), 0)
  }
}

function road(m: Sink, a: number, b: number, i: number) {
  const x = (a + b) / 2
  const w = width(x)
  const wood = x >= 22 && x < 76
  const plate = x < 22 || x >= 160
  const ramp = x >= 122 && x < 160
  const lip = T.gaps.some(([l]) => l === b)
  const paint = plate ? (i % 2 ? 0xbecbd1 : 0xc0cfd7) : wood ? (i % 2 ? 0xffbf67 : 0xf7ad5b)
    : ramp ? 0x4173b0 : 0x596887
  const under = wood ? chocolate : ramp ? red : blue
  slab(m, a, b, -w, w, -0.184, 0.72, under)
  slab(m, a, b, -w + 0.03, w - 0.03, -0.894, 0.116, wood ? 0x552e28 : navy)
  slab(m, a, b - (wood ? 0.026 : 0.008), -w, w, 0, 0.194, paint, wood ? 0xd06c3d : paint)
  for (const sign of [-1, 1]) {
    const outside = sign * w
    const mark = sign * (w - 0.325)
    if (plate) {
      for (let j = -3; j <= 3; j++) {
        const z = j * 0.83
        if (Math.abs(z) < w - 0.29 && sign === 1)
          peg(m, place(x, -0.065, z, slope(x)), 0.214, Math.abs(j) < 2 ? 0.087 : 0.172, 0xd2dce2)
      }
    } else if (wood) {
      peg(m, place(x, -0.045, mark, slope(x)), 0.073, 0.069, chocolate, 7)
    } else {
      slab(m, a, b, outside, mark, 0.024, 0.12, i % 2 ? cream : red)
      slab(m, a, b, mark, mark - sign * 0.068, 0.024, 0.052, navy)
    }
    if (i % 3 === 0) {
      const z = sign * (w - 0.45)
      rod(m, point(x, floor(x) - 0.95, z), point(x, floor(x) - 4.6, z - sign * 0.8), 0.139,
        hex(wood ? chocolate : navy))
    }
  }
  if (lip) {
    slab(m, b - 0.53, b, -w, w, 0.044, 0.134, sun)
    for (let j = -w; j <= w - 0.39; j += 0.62) {
      const P = (u: number, z: number) => point(u, floor(u) + 0.067, z)
      m.quad(P(b, j), P(b, j + 0.29), P(b - 0.53, j + 0.54), P(b - 0.53, j + 0.25), [0, 1, 0], hex(navy), 0)
    }
    for (let j = 0; j < 3; j++) chevron(m, b - 1.25 - j * 1.13, 0.06, j ? cream : red)
    pennant(m, place(b, 0, -w), false)
  } else if ((ramp && i % 4 === 0) || (a >= 2 && b < 6)) chevron(m, x, 0.053, plate ? blue : sun)
  if (x >= 76 && x < 122 && i % 3 === 0) slab(m, a, b, -0.08, 0.08, 0.042, 0, cream)
  if (rail(x) > 0) {
    slab(m, a, b, -0.705, 0.705, 0.047, 0.213, red, 0x921d3c, true)
    chevron(m, x, 0.083, sun, true)
  }
}

function river(m: Sink) {
  const f = place(38.9, -1.53)
  box(m, at(f, [0, 0, -3.35]), [5.86, 0.46, 5.65], hex(0x0cc9ec), 4)
  box(m, at(f, [0, -1.5, 2.23]), [5.86, 2.12, 0.092], hex(0x0bb1df), 4)
  for (let i = 0; i < 40; i++) {
    const x = (dice(i) - 0.5) * 11
    ball(m, at(f, [x, 0.36, 2.004 + dice(i + 70) * 0.46]), [0.39, 0.39, 0.5], hex(0xd8ffff), 0, 8)
    box(m, at(f, [x, 0.47, dice(i + 3) * 10 - 8.5]), [0.059, 0.025, 0.71], hex(0xabf8ff))
  }
}

// Set pieces are baked once. Nearby scenery is a jumble of the previous prototypes, several toys deep.
function set(m: Sink, x: number) {
  const f = place(x)
  if (x === 66 || x === 90 || x === 118 || x === 168) {
    for (let i = 0; i < 5; i++) {
      const color = [0x3daeaf, 0xff6046, 0x3772cf, 0xffb341, 0x64c183][i]
      const b = at(f, [0, i - 4.36, -5.86], i * 0.37, 0, 0.07)
      box(m, b, [2.51, 0.49, 1.3], hex(color))
      for (let j = -1; j <= 1; j++) peg(m, at(b, [j * 1.4, 0.46, 0]), 0.408, 0.23, color)
    }
  }
  if (x === 73 || x === 79 || x === 109 || x === 152 || x === 171)
    car(m, at(f, [0, -2.66, -5.18], 0.5, -0.39, 0.32), x === 79 ? sun : red)
  if (x === 16 || x === 68 || x === 120 || x === 164)
    crate(m, at(f, [0, -0.94, -4.24], 0.48, -0.08, -0.2))
  if (x === 23 || x === 31 || x === 54 || x === 67)
    cactus(m, at(f, [0, -0.85, -3.73], -0.27, 0.1, -0.06))
  if (x === 36) river(m)
  if (x === 48) wagon(m, at(f, [0, -1.96, -5.53], -0.63, 0, 0.06))
  if (x === 60) {
    const part = new Sink()
    wagon(part, turned([0, 0, 0], 0))
    stamp(m, part, at(f, [0, -6.77, 0], 0, 0, 0.05), 1.35)
  }
  if (x > 75 && x < 120 && x % 4 === 0 && !gapAt(x)) {
    const sign = x % 8 ? 1 : -1
    cone(m, at(f, [0, 0, sign * 1.819], 0.2), sign > 0 ? 0.82 : 1.17)
  }
  if (x === 85 || x === 101 || x === 114 || x === 129) {
    const part = new Sink()
    car(part, turned([0, 0, 0], 0), x === 114 ? sun : red)
    stamp(m, part, at(f, [0, -4.79, 0], 0, 0, Math.atan(slope(x))), 1.62)
  }
  if (x === 125 || x === 137 || x === 145 || x === 158) {
    box(m, at(f, [0, -2.95, -4.6], 0.17, -0.1, 0.11), [1.58, 2.13, 1.58], hex(blue))
    cone(m, at(f, [0, -0.6, -4.6], 0.17, -0.32, 0.35), 2.69)
    pennant(m, at(f, [0, 0, -1.57]), false)
  }
}

export function heap() {
  const mesh = new Sink()
  const chunks: number[] = []
  for (let j = 1; j < profile.length; j++) {
    const a = profile[j - 1][0], b = profile[j][0]
    const n = Math.ceil(b - a)
    for (let i = 0; i < n; i++) {
      const x = a + (b - a) * i / n
      const end = i === n - 1 ? b : a + (b - a) * (i + 1) / n
      for (let k = Math.ceil(x); k < end; k++) {
        chunks[k + 6] = mesh.n / FLOATS
        set(mesh, k)
        const base = place(k, -5.1, -1.03, slope(k))
        box(mesh, base, [0.618, 1.68 + dice(k) * 0.87, 2.8], hex([0x3288aa, navy, blue][Math.abs(k) % 3]))
      }
      if (!gapAt(x + 0.05)) road(mesh, x, end, i)
    }
  }
  return {
    mesh,
    range(x: number) {
      return [chunks[Math.max(0, Math.floor(x - 16))], chunks[Math.floor(x + 38)] ?? mesh.n / FLOATS]
    },
  }
}
