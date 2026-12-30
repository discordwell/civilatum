import { hex, mix3, turned, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { block, lathe, line, red, tri, white } from '../../../roll/props/kit'
import { hash } from '../../land/noise'
import { heap } from '../../isle/bits'
import { write } from '../../signs'
import { net, paint } from '../../things/small/form'
import { STUFF, type Prop, type Site } from '../../types'
import { WAY, shoreZ } from './plan'

// What lies on the sand: the line of what the sea has brought, the grass on the dunes, and the castle.

const FLAT = turned([0, 0, 0], 0)
const SAND = hex(0xf0d7a2), DAMP = hex(0xc9a76e), CREAM = hex(0xfaeeda), WEED = hex(0x8c8250), REED = hex(0xc2a468)

/** Long grass that bends over the edge of a dune, thin enough for the sun to be in it. */
const MARRAM: Prop = { id: 'coast-marram', seen: 150, plain: 30, draw: (s) => blades(s, 26, 3, 0.026), far: (s) => blades(s, 9, 1, 0.055) }
function blades(s: Sink, many: number, parts: number, wide: number): void {
  for (let k = 0; k < many; k++) {
    const a = k * 2.39996, r = 0.05 + 0.34 * Math.sqrt((k + 0.5) / many), high = 1.1 + 1.05 * hash(k, 3, 61), over = 0.25 + 0.85 * hash(k, 4, 61)
    const [c, n] = [Math.cos(a), Math.sin(a)]
    const foot = mix3(hex(0x8c8a4e), hex(0xa59a58), hash(k, 5, 61)), tip = mix3(hex(0xd8c878), hex(0xeedda6), hash(k, 6, 61))
    // It stands up and then falls over, the more the longer it is.
    const at = (u: number, side: number): V3 => {
      const out = r + over * u * u, w = wide * (1 - u * u) * side
      return [c * out - n * w, high * (u - 0.22 * over * u * u) - 0.1 * (1 - u), n * out + c * w]
    }
    for (let j = 0; j < parts; j++) {
      const [u, v] = [j / parts, (j + 1) / parts], colour = mix3(foot, tip, (u + v) / 2), up: V3 = [c * 0.4, 0.8, n * 0.4]
      if (j === parts - 1) tri(s, at(u, -1), at(u, 1), at(1, 0), up, colour, STUFF.paper)
      else s.quad(at(u, -1), at(u, 1), at(v, 1), at(v, -1), up, colour, STUFF.paper)
    }
  }
}

/** A cockle, its hinge at the back: ribs one can feel, and a band for every summer. */
const SHELL: Prop = { id: 'coast-shell', seen: 70, plain: 20, draw: (s) => shell(s, 11, 7), far: (s) => shell(s, 3, 3) }
function shell(s: Sink, ribs: number, rows: number): void {
  const form = net(ribs * 4, rows, (u, v) => {
    const a = (u - 0.5) * 2.7, rib = Math.cos(u * ribs * Math.PI * 2), r = v * (0.5 + 0.03 * rib * v) * (1 - 0.1 * Math.abs(a) ** 2 * 0.3)
    return [Math.cos(a) * r - 0.2, 0.02 + (0.23 * Math.sin(Math.min(1, v ** 0.75) * Math.PI * 0.94) + 0.013 * rib * v) * Math.cos(a * 0.62), -Math.sin(a) * r]
  })
  paint(s, form, (p) => {
    const v = Math.hypot(p[0] + 0.2, p[2]) * 2
    return mix3(CREAM, hex(0xbd8258), Math.max(0.12 + 0.2 * v, 0.62 * Math.max(0, Math.cos(v * 17)) * v))
  }, { stuff: STUFF.gloss, soft: 60 })
}
/** A starfish that has gone to sleep. */
const STAR: Prop = { id: 'coast-star', seen: 80, plain: 22, draw: (s) => star(s, 40, 3), far: (s) => star(s, 10, 1) }
function star(s: Sink, round: number, rings: number): void {
  const at = (i: number, j: number): V3 => {
    const a = (i / round) * Math.PI * 2, arm = Math.abs(Math.cos(a * 2.5)) ** 1.7, r = (j / rings) * (0.24 + 0.62 * arm), u = j / rings
    return [Math.cos(a + 0.16 * u * arm) * r, 0.02 + 0.17 * (1 - u * u) * (0.6 + 0.4 * arm), Math.sin(a + 0.16 * u * arm) * r]
  }
  for (let i = 0; i < round; i++) for (let j = 0; j < rings; j++) {
    const [p, q] = [at(i, j), at(i + 1, j + 1)], u = (j + 0.5) / rings, x = (p[0] + q[0]) / 2, z = (p[2] + q[2]) / 2, l = Math.hypot(x, 0.42, z)
    s.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), [x / l, 0.42 / l, z / l], mix3(hex(0xf2a95c), hex(0xd9702c), u), STUFF.rubber)
  }
}
/** What the last high water has left, in small heaps: bits of dry reed, and a little weed. Near the colour of the sand, or it looks as if somebody had tried out his pen there. */
const WRACK: Prop = { id: 'coast-wrack', seen: 70, plain: 20, draw: (s) => wrack(s, 34, 2), far: (s) => wrack(s, 11, 1) }
function wrack(s: Sink, many: number, parts: number): void {
  for (let k = 0; k < many; k++) {
    // Three heaps, the middle one the largest.
    const heap = k % 5 < 3 ? 0 : k % 5 === 3 ? -1 : 1, near = Math.sqrt(hash(k, 1, 62)) * (heap ? 0.3 : 0.5), round = hash(k, 2, 62) * 6.283
    const long = 0.1 + 0.3 * hash(k, 4, 62), wide = 0.012 + 0.016 * hash(k, 5, 62), bow = (hash(k, 3, 62) - 0.5) * 1.2, y = 0.02 + 0.05 * (1 - near) * hash(k, 8, 62)
    let a = (hash(k, 6, 62) - 0.5) * 1.9, [px, pz] = [heap * 1.05 + Math.cos(round) * near * 1.5 - (Math.cos(a) * long) / 2, heap * 0.12 + Math.sin(round) * near * 0.45 - (Math.sin(a) * long) / 2]
    const colour = mix3(k % 6 === 0 ? WEED : REED, SAND, 0.35 * hash(k, 7, 62))
    for (let j = 0; j < parts; j++) {
      const [qx, qz] = [px + (Math.cos(a) * long) / parts, pz + (Math.sin(a) * long) / parts], [u, v] = [-Math.sin(a) * wide, Math.cos(a) * wide]
      s.quad([px - u, y, pz - v], [px + u, y, pz + v], [qx + u, y, qz + v], [qx - u, y, qz - v], [0, 1, 0], colour, STUFF.matt)
      a += bow / parts
      ;[px, pz] = [qx, qz]
    }
  }
}

/** "a sandcastle": it was asked for, and here it is. Beside it stand a bucket nobody has needed for it, and a spade: far enough from every bird of the row, for one rolls into that from both sides. */
const CASTLE = { x: -27, z: -241, half: 1.5 } as const
function castle(s: Sink, site: Site): void {
  const y = site.land(CASTLE.x, CASTLE.z), h = CASTLE.half
  const f = turned([CASTLE.x, y + h - 0.12, CASTLE.z], 0.42)
  block(s, f, [h, h, h], SAND, 0.05, STUFF.sand)
  // It has been damp, and one corner has already had enough.
  const p = (x: number, up: number, z: number): V3 => [f.o[0] + f.x[0] * x + f.z[0] * z, y + up, f.o[2] + f.x[2] * x + f.z[2] * z]
  for (const [k, [x, z, r, up]] of ([[h, h, 0.95, 0.62], [h + 0.5, h + 0.2, 0.55, 0.3], [-h, h + 0.1, 0.4, 0.2], [h + 0.1, -h, 0.5, 0.24]] as const).entries())
    lathe(s, { ...FLAT, o: p(x, -0.1, z) }, [[0, r * 1.25], [up * 0.45, r * 0.72], [up * 0.85, r * 0.3], [up, 0]], mix3(SAND, DAMP, 0.25 + 0.15 * (k % 2)), 11, STUFF.sand)
  // Its flag.
  const top = p(-0.3, h * 2 - 0.2, -0.2)
  line(s, FLAT, top, [top[0], top[1] + 1.75, top[2]], 0.035, hex(0xd9b67a), 6, STUFF.wood)
  const g = turned([top[0] + 0.04, top[1] + 1.32, top[2]], 0.2), q = (x: number, v: number, w = 0): V3 => [g.o[0] + g.x[0] * x + g.z[0] * w, g.o[1] + v, g.o[2] + g.x[2] * x + g.z[2] * w]
  for (const back of [0, 1]) {
    const c: [V3, V3, V3, V3] = [q(0, -0.4), q(1.62, -0.36, 0.1), q(1.55, 0.36, 0.1), q(0, 0.4)]
    const n: V3 = back ? [-g.z[0], 0, -g.z[2]] : g.z
    if (back) s.quad(c[1], c[0], c[3], c[2], n, white, STUFF.paper)
    else s.quad(...c, n, white, STUFF.paper)
  }
  write(s, { ...g, o: q(0.8, -0.13, 0.075) }, 'castle', { high: 0.36, middle: true })
}
const BUCKET: Prop = { id: 'coast-bucket', seen: 260, plain: 60, solid: (s) => box(s, [1.05, 1.1, 1.05]), floor: 'rubber', draw: (s) => bucket(s, 24), far: (s) => bucket(s, 9) }
const box = (s: Sink, half: V3): void => block(s, { ...FLAT, o: [0, half[1], 0] }, half, red, 0)
function bucket(s: Sink, n: number): void {
  lathe(s, FLAT, [[0, 0.8], [0.06, 0.86], [1.96, 1.1], [2, 1.18], [2.12, 1.18], [2.14, 1.1], [1.7, 1.04]], red, n, STUFF.gloss)
  lathe(s, FLAT, [[1.72, 1.05], [1.86, 0.6], [1.92, 0]], SAND, n, STUFF.sand)
  // Its handle hangs down in front, and three stars are moulded into its side.
  const at = (u: number): V3 => [Math.cos(u * Math.PI) * 1.2, 2.02 - Math.sin(u * Math.PI) * 0.92, 0.3 + Math.sin(u * Math.PI) * 0.92]
  const parts = n > 12 ? 10 : 4
  for (let k = 0; k < parts; k++) line(s, FLAT, at(k / parts), at((k + 1) / parts), 0.055, white, n > 12 ? 6 : 4, STUFF.gloss)
}
const SPADE: Prop = { id: 'coast-spade', seen: 160, plain: 50, draw(s) {
  const f = turned([0, 0, 0], 0, 0, 1.18), at = (x: number, y: number, z = 0): V3 => [f.x[0] * x + f.y[0] * y, f.x[1] * x + f.y[1] * y, z]
  // Stuck into the sand to half its blade.
  line(s, FLAT, at(0.35, 0), at(2.6, 0), 0.085, hex(0x2f6fd0), 9, STUFF.gloss)
  line(s, FLAT, at(2.62, 0, -0.36), at(2.62, 0, 0.36), 0.09, hex(0x2f6fd0), 8, STUFF.gloss)
  block(s, { ...f, o: at(-0.1, 0) }, [0.62, 0.05, 0.42], hex(0x2f6fd0), 0.045, STUFF.gloss)
} }

/** A gull has walked along here and thought about something. */
function prints(s: Sink, site: Site): void {
  let [x, z, a] = [-3, -252.6, 2.5]
  for (let k = 0; k < 46; k++) {
    a += (hash(k, 1, 63) - 0.5) * 0.5
    x += Math.cos(a) * 0.62
    z -= Math.sin(a) * 0.62 * 0.6
    const side = k % 2 ? 0.17 : -0.17, [px, pz] = [x - Math.sin(a) * side, z - Math.cos(a) * side], y = site.land(px, pz) + 0.012
    for (const toe of [-0.6, 0, 0.6]) {
      const [c, n] = [Math.cos(a + toe), -Math.sin(a + toe)]
      tri(s, [px - n * 0.022, y, pz + c * 0.022], [px + n * 0.022, y, pz - c * 0.022], [px + c * 0.27, y, pz + n * 0.27], [0, 1, 0], hex(0x9a7a52), STUFF.sand)
    }
  }
}

/** So far from his way that he does not roll over it. */
const free = (x: number, z: number, wide: number): boolean => Math.abs(WAY.near(x, z).off) > wide

export function* shore(site: Site): Generator<void, void, void> {
  site.draw((s) => castle(s, site), { seen: 260 })
  site.draw((s) => block(s, turned([CASTLE.x, site.land(CASTLE.x, CASTLE.z) + CASTLE.half - 0.12, CASTLE.z], 0.42), [CASTLE.half, CASTLE.half, CASTLE.half], SAND, 0), { solid: 'only', floor: 'sand' })
  site.put(BUCKET, CASTLE.x + 2.6, CASTLE.z + 1.9, { yaw: 0.9, tilt: [0.05, -0.07] })
  site.put(SPADE, CASTLE.x - 2.4, CASTLE.z + 1.8, { yaw: 2.4 })
  yield
  // The dunes on both sides of the way in, and the brow of those behind the beach.
  for (let k = 0, n = 0; k < 700 && n < 110; k++) {
    const near = k % 3 === 0, x = near ? (hash(k, 1, 64) - 0.5) * 50 : -92 + hash(k, 1, 64) * 184, z = -214 + hash(k, 2, 64) * 25, y = site.land(x, z)
    if (y < 3.4 || site.road(x, z) < 1.6 || !free(x, z, 5) || Math.hypot(x + 9.6, z + 200.5) < 5) continue
    n++
    site.put(MARRAM, x, z, { yaw: hash(k, 3, 64) * 6.3, size: 0.75 + 0.6 * hash(k, 4, 64) })
    if (n % 36 === 0) yield
  }
  for (let k = 0; k < 62; k++) {
    // As high as the highest wave of last night.
    const x = -57 + k * 2.45 + (hash(k, 1, 65) - 0.5), z = shoreZ(x) + 9.7 + 0.8 * Math.sin(x * 0.23) + 0.5 * Math.sin(x * 0.7)
    if (Math.abs(x - 10) < 6 || !free(x, z, 1.6)) continue
    site.put(WRACK, x, z, { yaw: Math.atan2(0.42 * x / 85, 1) + (hash(k, 2, 65) - 0.5) * 0.3, y: 0.01 })
    if (k % 3 === 0) site.put(SHELL, x + 0.9, z + (hash(k, 3, 65) - 0.4) * 1.6, { yaw: hash(k, 4, 65) * 6.3, size: 0.6 + 0.8 * hash(k, 5, 65), tint: k % 2 ? [1, 1, 1] : [0.86, 0.84, 0.9] as RGB })
    if (k % 13 === 6) site.put(STAR, x - 0.7, z - 2.4, { yaw: k, size: 0.8 + 0.4 * hash(k, 6, 65) })
  }
  yield
  site.draw((s) => prints(s, site), { seen: 45, flat: true })
  // Somebody has had an ice cream and a think; somebody has looked for his coins; and somebody was here before the AI.
  heap(site, 5.4, -222.6, [['crushedCan', 0, 0], ['ringPull', 1.3, 0.8], ['match', -1.1, 1]])
  heap(site, -27, -224.4, [['coin', 0, 0], ['coin', 1.4, 0.6], ['coin', -0.6, 1.5], ['noteWhy', -2, -0.4]])
  heap(site, -52, -246, [['die', 0, 0], ['coin', 1.1, 0.7], ['elasticBand', -1.3, 0.6]])
}
