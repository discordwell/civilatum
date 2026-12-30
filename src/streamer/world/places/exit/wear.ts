import { atIn, box, hex, mix3, turned, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, gold, line, puff, sides, tri, violet, white } from '../../../roll/props/kit'
import { heap, type Lying } from '../../isle/bits'
import { hash } from '../../land/noise'
import { STUFF, type Prop, type Site } from '../../types'
import { beside } from './desert'
import { blot, crag, STRATA } from './forms'
import { by, dressed, gone, HIGH, onRoad, toBay } from './ground'
import { PAINTWORK } from './house'
import { LINE } from './loop'
import { LAMP } from './luggage'
import { wetAt } from './puddles'
import { gable } from './roadside'
import { hang, pole, wire } from './wires'

// What years have left on this road, what people have lost beside it, and the next bit of it, which nobody has deleted yet.

type Spot = readonly [along: number, right: number]
const tar = hex(0x2c2638), fresh = hex(0x4a445c), rubber = hex(0x2a2433)
/** A flat band along points of the road, so far over the ground; `fade`: it begins and ends as thin as nothing. */
function band(s: Sink, site: Site, line_: readonly Spot[], wide: number, c: RGB, up: number, stuff = 0, fade = false): void {
  const p = line_.map(([a, r]) => by(a, r))
  const edge = (i: number, k: number): V3 => {
    const [q, o] = [p[Math.max(0, i - 1)]!, p[Math.min(p.length - 1, i + 1)]!], l = Math.hypot(o[0] - q[0], o[1] - q[1]) || 1, u = i / (p.length - 1)
    const w = wide * (fade ? Math.min(1, Math.sin(u * Math.PI) * 2.5) : 1) * k, [x, z] = [p[i]![0] - ((o[1] - q[1]) / l) * w, p[i]![1] + ((o[0] - q[0]) / l) * w]
    return [x, (site.land(x, z) || HIGH) + up, z]
  }
  for (let i = 1; i < p.length; i++) s.quad(edge(i - 1, -1), edge(i, -1), edge(i, 1), edge(i - 1, 1), [0, 1, 0], c, stuff)
}
const curve = (points: readonly Spot[], n = 10): Spot[] => {
  const out: Spot[] = [], m = points.length
  for (let i = 0; i < m - 1; i++) for (let k = 0; k < n; k++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((j) => points[Math.max(0, Math.min(m - 1, i + j))]!) as [Spot, Spot, Spot, Spot], t = k / n
    const f = (j: 0 | 1): number => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)
    out.push([f(0), f(1)])
  }
  return [...out, points[m - 1]!]
}

function road(site: Site): void {
  const high = (up: number) => (x: number, z: number): number => (site.land(x, z) || HIGH) + up
  site.draw((s) => {
    // Mended: squares of newer asphalt, each with a seam of tar round it.
    for (const [a, r, l, w, turn] of [[12, 2.3, 2.6, 1.5, 0.03], [27.5, -2.6, 1.7, 1.9, -0.05], [55.5, 2.6, 2.2, 1.7, 0.04], [100.5, -1.9, 1.6, 2.2, 0.02], [115.4, 2.7, 1.9, 1.3, -0.06]] as const) {
      const f = beside(a, r, turn), [x, z] = by(a, r), y = high(0.012)(x, z)
      const g = { ...f, o: [x, y, z] as V3 }
      const q = (u: number, v: number, k = 0): V3 => { const p = atIn(g, [u, k, v]); return [p[0], high(0.012 + k)(p[0], p[2]), p[2]] }
      for (const [u0, u1] of [[-l, 0], [0, l]] as const) {
        s.quad(q(u0 * 1.06, -w - 0.12), q(u1 * 1.06, -w - 0.12), q(u1 * 1.06, w + 0.12), q(u0 * 1.06, w + 0.12), [0, 1, 0], tar, STUFF.gloss)
        s.quad(q(u0, -w, 0.004), q(u1, -w, 0.004), q(u1, w, 0.004), q(u0, w, 0.004), [0, 1, 0], fresh, STUFF.road)
      }
    }
    // Cracks, filled with tar by somebody who followed each of them to its end.
    for (const [seed, a0, r0, a1, r1] of [[1, 6, -4.2, 15, -1.4], [2, 15, -1.4, 17.5, 4.4], [3, 22, 4.6, 34, 3.9], [4, 52.4, -4.6, 57.4, 4.6], [5, 60, 4.4, 74, 3.7], [6, 98.6, 4.6, 103, 0.8], [7, 103, 0.8, 101.6, -4.6], [8, 112.6, 4.2, 118, 3.4], [9, 119, 4.7, 125, 3.6]] as const) {
      const n = 14, points = Array.from({ length: n + 1 }, (_, i): Spot => {
        const u = i / n, k = Math.sin(u * Math.PI)
        return [a0 + (a1 - a0) * u + (hash(i, seed, 11) - 0.5) * 1.3 * k, r0 + (r1 - r0) * u + (hash(i, seed, 12) - 0.5) * 1.1 * k]
      })
      band(s, site, points, 0.055, tar, 0.016, STUFF.gloss)
    }
    // Hair cracks nobody has bothered with.
    for (let i = 0; i < 34; i++) {
      const [a, r] = [-3 + hash(i, 31, 1) * 128, (hash(i, 31, 2) - 0.5) * 8.4], turn = hash(i, 31, 3) * 6.28, l = 0.8 + 1.8 * hash(i, 31, 4)
      band(s, site, Array.from({ length: 6 }, (_, k): Spot => [a + Math.cos(turn) * l * (k / 5) + (hash(i, k, 32) - 0.5) * 0.4, r + Math.sin(turn) * l * (k / 5) * 0.6 + (hash(i, k, 33) - 0.5) * 0.4]), 0.018, tar, 0.011)
    }
    // Oil, where cars have stood: at the pump, and where one stood too long.
    for (const [a, r, big, seed] of [[45.6, 8.9, 0.75, 1], [47.4, 9.3, 0.4, 4], [51.2, 8.7, 0.55, 7], [20.5, 3.1, 0.5, 9], [116, -3.4, 0.7, 12]] as const) {
      const [x, z] = by(a, r)
      blot(s, x, z, big, tar, high(0.018), { seed, long: 1.4, yaw: seed, stuff: STUFF.gloss })
      blot(s, x + 0.9, z + 0.5, big * 0.3, tar, high(0.018), { seed: seed + 2, stuff: STUFF.gloss, n: 9 })
    }
    // Somebody was going far too fast when he saw it: two black lines that leave the road and end before its mouth.
    const way: readonly Spot[] = [[46, 2.1], [56, 1.8], [68, 1.5], [80, -0.2], [91, -6.5], [101, -15.5], [106, -20.5]]
    for (const k of sides) {
      const own = curve(way.map(([a, r], i): Spot => [a - k * 0.35 * Math.min(1, i / 3), r + k * 0.95]))
      band(s, site, own.slice(8, 44), 0.17, rubber, 0.02, STUFF.road, true)
      band(s, site, own.slice(42), 0.2, [0.78, 0.47, 0.29], 0.025, STUFF.sand, false)
    }
  }, { seen: 260, flat: true })
  // And the family's round.
  site.draw((s) => {
    for (let i = 0; i < 22; i++) {
      const [x, z] = LINE[8 + (i % (LINE.length - 9))]!, [a, r] = onRoad(x, z), turn = hash(i, 51, 3) * 6.28, l = 1 + 2 * hash(i, 51, 4), [da, dr] = [(hash(i, 51, 1) - 0.5) * 8, (hash(i, 51, 2) - 0.5) * 5]
      band(s, site, Array.from({ length: 6 }, (_, k): Spot => [a + da + Math.cos(turn) * l * (k / 5) + (hash(i, k, 52) - 0.5) * 0.4, r + dr + Math.sin(turn) * l * (k / 5) + (hash(i, k, 53) - 0.5) * 0.4]), 0.03, tar, 0.013, STUFF.gloss)
    }
  }, { seen: 120, flat: true })
}

/** Bits of the road's edge that have come loose, and pebbles. */
const rubble: Prop = {
  id: 'rubble', seen: 55,
  draw(s) {
    for (let i = 0; i < 6; i++) {
      const [a, d, r] = [i * 2.4, 0.18 + 0.75 * hash(i, 3, 5), 0.05 + 0.13 * hash(i, 1, 6) ** 2]
      puff(s, turned([Math.cos(a) * d, r * 0.4, Math.sin(a) * d], i, 0.3 * i), [r * 1.3, r * 0.75, r], i % 3 ? hex(0x6f6780) : hex(0xb9674a), 6, STUFF.stone, 4)
    }
  },
}
/** A dry bush that is still where it grew: twigs that go up and out. */
const brush: Prop = {
  id: 'brush', seen: 150,
  draw(s) {
    for (let i = 0; i < 15; i++) {
      const [a, out, up] = [i * 2.4 + 0.3, 0.35 + 0.35 * hash(i, 5, 1), 0.55 + 0.5 * hash(i, 5, 2)], [c, n] = [Math.cos(a), Math.sin(a)], tint = mix3(hex(0xa8743f), hex(0x7a4f3a), hash(i, 5, 3))
      const p = (u: number): V3 => [c * out * u ** 1.3, up * (u - 0.18 * u * u), n * out * u ** 1.3]
      line(s, turned([0, 0, 0], 0), p(0), p(0.55), 0.022, tint, 3)
      line(s, turned([0, 0, 0], 0), p(0.55), p(1), 0.013, tint, 3)
      for (const k of sides) line(s, turned([0, 0, 0], 0), p(0.6), [p(1)[0] + k * n * 0.2, p(0.95)[1], p(1)[2] - k * c * 0.2], 0.011, mix3(tint, hex(0xe9c07a), 0.5), 3)
    }
  },
  far(s) {
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + 0.3, [c, n] = [Math.cos(a), Math.sin(a)], out = 0.4 + 0.3 * hash(i, 5, 1)
      tri(s, [-n * 0.03, 0, c * 0.03], [n * 0.03, 0, -c * 0.03], [c * out, 0.6 + 0.4 * hash(i, 5, 2), n * out], [0, 1, 0], hex(0x9a6a3e))
    }
  },
}

/** What lies beside the road, and why. Every ten or twelve metres somebody has stopped. */
const LOST: readonly (readonly [along: number, right: number, what: readonly Lying[]])[] = [
  // Change for a toll there never was. A stop to look at the map. The kid's window seat.
  [7, 6.4, [['coin', 0, 0], ['coin', 0.9, 0.3], ['coin', 0.3, 1.1], ['ringPull', -0.9, 0.8]]],
  [14.5, -6.6, [['noteWhy', 0, 0], ['pencilStub', 1.2, 0.7], ['rubber', -0.9, 0.9]]],
  [27, -6.4, [['crayon', 0, 0, 0.4], ['buttonRed', 1.2, 0.4], ['cracker', -0.8, 1], ['cheeseCrumb', 0.6, 1.4]]],
  // At the pump something has been mended, with one screw too many. Behind it lunch.
  [43.6, 9.2, [['nut', 0, 0], ['screw', 0.8, 0.5], ['screw', -0.7, 0.8]]],
  [57.5, 24.5, [['crushedCan', 0, 0], ['ringPull', 1.4, 0.5], ['cerealRing', -0.9, 0.9], ['cerealRing', -1.3, 0.2]]],
  [62.5, 7.2, [['match', 0, 0], ['burntMatch', 0.8, 0.6], ['burntMatch', -0.6, 0.8]]],
  // Under the wires: pegs. Beside the soft place: what fell out of a pocket on the way down.
  [73, 8.2, [['clothesPeg', 0, 0], ['clothesPeg', 1.6, 0.8], ['buttonBlue', -1.1, 0.9]]],
  [56.5, -8.4, [['coin', 0, 0], ['battery', 1.3, 0.6], ['elasticBand', -1.1, 0.7]]],
  // What the storm has coughed up: it does not eat everything.
  [101, -13.5, [['keyEsc', 0, 0], ['drawingPin', 1.3, 0.6], ['penLid', -1, 0.9], ['memoryStick', 0.4, -1.5]]],
  [92, 6.2, [['paperClip', 0, 0], ['bentClip', 1.1, 0.6], ['coin', -0.8, 0.8]]],
  // The Hendersons have had breakfast here, more than once.
  [121.5, 6.4, [['cracker', 0, 0], ['cerealRing', 1, 0.5], ['cerealRing', 0.3, 1.1], ['cerealRing', -0.7, 0.6]]],
  [111, -6.6, [['noteFix', 0, 0], ['pencil', 1.7, 0.6, 1.1], ['screw', -0.9, 0.9]]],
]
/** The same beside the family's round, by the map. */
const ROUND: readonly (readonly [x: number, z: number, what: readonly Lying[]])[] = [
  [-181, -114.5, [['crayon', 0, 0, 2], ['die', 1.2, 0.5], ['buttonBlue', -0.9, 0.7]]],
  [-196, -121.5, [['crushedCan', 0, 0], ['cheeseCrumb', 1.2, 0.8], ['ringPull', -1.1, 0.4]]],
  [-207, -109.5, [['coin', 0, 0], ['keyW', 1.2, 0.5]]],
  [-220.5, -127, [['elasticBand', 0, 0], ['cerealRing', 1.1, 0.4], ['cerealRing', 0.5, 1.2]]],
  [-233.6, -146, [['match', 0, 0], ['nut', 0.9, 0.7], ['paperClip', -0.8, 0.8]]],
  [-232.5, -157, [['screw', 0, 0], ['noteEggs', 1.6, 0.8]]],
]

function strewn(site: Site): void {
  for (const [a, r, what] of LOST) heap(site, ...by(a, r), what)
  for (const [x, z, what] of ROUND) heap(site, x, z, what)
  for (let i = 0; i < 56; i++) {
    const k = i % 2 ? 1 : -1, a = 3 + i * 1.95 + site.dice() * 1.5, r = k * (5.25 + site.dice() * 0.9), [x, z] = by(a, r)
    if (site.road(x, z) > 2.2 || toBay(x, z) < 2 || wetAt(x, z) > 0.4) continue
    site.put(rubble, x, z, { yaw: site.dice() * 6.28, size: 0.55 + site.dice() * 0.55 })
  }
  // On the plain between the road and the house: stones by twos and threes, and what the wind has combed.
  for (let i = 0; i < 60; i++) {
    const [x, z] = by(38 + site.dice() * 66, -8 - site.dice() * 44)
    if (site.road(x, z) < 1.5 || gone(x, z) > -4 || Math.hypot(x + 256, z + 153) < 27 || Math.hypot(x + 213, z + 153) < 9.5) continue
    site.put(rubble, x, z, { yaw: site.dice() * 6.28, size: 0.5 + site.dice() * 0.9 })
  }
  site.draw((s) => {
    for (let i = 0; i < 26; i++) {
      const [a, r] = [40 + hash(i, 61, 1) * 60, -9 - hash(i, 61, 2) * 40], turn = 0.9 + 0.5 * hash(i, 61, 3), many = 4 + Math.floor(4 * hash(i, 61, 4))
      for (let k = 0; k < many; k++) {
        const long = 2.2 + 2.6 * hash(i, k, 62), off = k * 0.52
        const line_ = Array.from({ length: 8 }, (_, j): Spot => {
          const u = (j / 7 - 0.5) * long, w = off + 0.2 * Math.sin(j * 0.9 + i) + 0.1 * hash(k, i, 63)
          return [a + Math.cos(turn) * u - Math.sin(turn) * w, r + Math.sin(turn) * u + Math.cos(turn) * w]
        })
        const [mx, mz] = by(...line_[4]!)
        if (site.road(mx, mz) < 2.5 || gone(mx, mz) > -4 || Math.hypot(mx + 256, mz + 153) < 28 || Math.hypot(mx + 213, mz + 153) < 10) continue
        band(s, site, line_, 0.085, [1, 0.7, 0.45], 0.03, STUFF.sand, true)
        band(s, site, line_.map(([p, q]): Spot => [p + 0.13, q - 0.1]), 0.07, [0.78, 0.46, 0.31], 0.026, STUFF.sand, true)
      }
    }
  }, { seen: 100, flat: true })
  for (let i = 0; i < 90; i++) {
    const [x, z] = [-285 + site.dice() * 165, -222 + site.dice() * 136], far = site.road(x, z)
    if (far < 1.6 || far > 30 || gone(x, z) > -4 || toBay(x, z) < 3 || !(site.land(x, z) > HIGH - 1) || Math.hypot(x + 256, z + 153) < 27 || Math.hypot(x + 213, z + 153) < 9 || Math.hypot(x, z) < 190) continue
    site.put(brush, x, z, { yaw: site.dice() * 6.28, size: 0.8 + site.dice() * 0.9, y: -0.03 })
  }
}

/** Sand to ride on, over all that only looks like something else. The ride knows the land by its points, two metres apart: one square for each of them. */
function sand(site: Site): void {
  site.draw((s) => {
    for (let x = -284; x <= -120; x += 2) for (let z = -222; z <= -84; z += 2) {
      const y = site.land(x, z)
      // Where it is steep the rock shows, and nothing is dressed.
      const steep = Math.hypot(site.land(x + 2, z) - site.land(x - 2, z), site.land(x, z + 2) - site.land(x, z - 2)) / 4
      if (!(y > 0) || steep > 0.68 || site.road(x, z) < 0 || !dressed(x, z, y)) continue
      const p = (a: number, b: number): V3 => [x + a, (site.land(x + a, z + b) || HIGH) + 0.012, z + b]
      // In four, for the point itself may be a crest.
      for (const a of [-1, 0]) for (const b of [-1, 0]) s.quad(p(a, b), p(a + 1, b), p(a + 1, b + 1), p(a, b + 1), [0, 1, 0], [1, 0.66, 0.4], 0)
    }
  }, { solid: 'only', floor: 'sand' })
}

/** Fifty metres out in the sea stands the next piece of the road: its lamp is still on, and in the house beside it one window. */
const AWAY = { along: 191, right: -4 }
function away(site: Site): void {
  const f = beside(AWAY.along, AWAY.right, 0.1)
  site.draw((s) => {
    crag(s, { ...f, o: [f.o[0], -5, f.o[2]] }, 11.5, 16.2, STRATA.map(([y, w, c]) => [Math.max(0, y), w * (y < 0.3 ? 0.72 + y * 0.6 : 0.92), c] as const), { seed: 4, long: 1.15, n: 22, stuff: STUFF.stone })
    const top = at(f, [0, -0.55, 0])
    box(s, at(top, [0, 0.2, 1.5], 0.05), [11.5, 0.3, 4.6], hex(0x5e5a78), STUFF.road)
    for (const x of [-8, -2.4, 3.2]) box(s, at(top, [x, 0.52, 1.5], 0.05), [1.9, 0.012, 0.17], gold)
    for (const z of sides) box(s, at(top, [0, 0.515, 1.5 + 4.2 * z], 0.05), [11, 0.01, 0.075], white)
    // Iron out of its broken ends, as at the end up here.
    for (const x of sides) for (let i = 0; i < 5; i++) line(s, top, [11.3 * x, 0.2, -2 + i * 1.6], [12.4 * x + 0.5 * x * hash(i, x, 4), 0.1 - 0.5 * hash(i, x, 5), -2 + i * 1.6], 0.05, hex(0x9ab0c9), 4)
    line(s, top, [4.5, 0.4, 7.2], [4.5, 7.4, 7.2], 0.16, violet, 7)
    line(s, top, [4.5, 7.4, 7.2], [4.5, 7.9, 5.2], 0.11, violet, 6)
    puff(s, at(top, [4.5, 7.65, 5]), [0.7, 0.4, 0.8], LAMP, 10, STUFF.glow)
    const h = at(top, [-1.5, 0, -6.6], -Math.PI / 2 + 0.06), { wall, roof } = PAINTWORK[1]!
    box(s, at(h, [0, 2.4, 0]), [3, 2.4, 4], wall)
    gable(s, at(h, [0, 4.8, 0], Math.PI / 2), 4.4, 3.5, 2.6, roof, wall)
    box(s, at(h, [-1, 7.6, 2]), [0.4, 1, 0.4], hex(0xc25a43))
    for (const z of [-2.2, 2.2]) for (const x of sides) box(s, at(h, [3.03 * x, 2.7, z]), [0.03, 0.8, 0.8], z > 0 ? LAMP : hex(0x4a4470), z > 0 ? STUFF.glow : STUFF.gloss)
    for (const z of sides) box(s, at(h, [0.4, 2.7, 4.03 * z]), [0.8, 0.8, 0.03], LAMP, STUFF.glow)
    pole(s, at(top, [-7.5, 0.2, 8.2]), 9)
    wire(s, hang(atIn(top, [-7.5, 9.1, 8.2]), atIn(top, [-14, 1.5, 9.6]), 1.6, 9), 0.05)
  }, { solid: true, floor: 'road', seen: 900 })
}

export function* wear(site: Site): Generator<void, void, void> {
  road(site)
  yield
  strewn(site)
  yield
  sand(site)
  yield
  away(site)
}
