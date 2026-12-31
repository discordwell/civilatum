import { add, atIn, box, hex, mul, sub, turned, WORLD, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, block, face, gold, green, ink, line, metal, oak, orange, puff, red, sides, tri, wheat, white } from '../../../roll/props/kit'
import { hash, hills } from '../../land/noise'
import { write } from '../../signs'
import type { LooseKind, Prop, Site } from '../../types'
import { STUFF } from '../../types'
import { by, END, gone, HIGH, HOUSE, onRoad, SAND, SPIT, toBay, YAW } from './ground'
import { blot, pulled, rounded, soft as softly } from './forms'
import { barrier, cactus, cactusSolid, caravan, caravanSolid, GANTRY, gantry, gantrySolid, rock, rockSolid, skull, tumbleweed } from './roadside'
import { canopy, canopySolid, kiosk, kioskSolid, loo, looWalls, nozzle, oddments, PRICE, priceBoard, priceSolid, pump, pumpSolid, HOT, WARM } from './station'
import { hang, pole, poleSolid, sideWire, wire } from './wires'

// All of the desert that stands still.

/** A frame beside the main road, facing along it; `more` turns it to its left. */
export const beside = (along: number, right: number, more = 0, y = HIGH): Frame => {
  const [x, z] = by(along, right)
  return turned([x, y, z], YAW + more)
}
export const CANOPY_AT = { along: 49, right: 13.4 }
export const canopyFrame = beside(CANOPY_AT.along, CANOPY_AT.right)
export const MAST: V3 = [7.6, 7, -4.4]
export const PRICE_AT = beside(35.5, 8.2)
export const PUMP_AT = beside(47.5, 11.6, -Math.PI / 2)
export const LOO_AT: Frame = turned([-176, HIGH, -169], Math.PI)

/** The three wires, from the far corner of the canopy to the last pole: how high, and how hard. */
const ROOF = HIGH + 7
export const POLES: readonly V3[] = [[-194, ROOF + 1.2, -164], [-213, ROOF + 2.2, -179], [-232, ROOF + 3, -193]]
const from = atIn(canopyFrame, [8.7, 7.02, 1.2])
const dirTo = (a: V3, b: V3): number => Math.atan2(a[2] - b[2], b[0] - a[0])
export const poleFrames = POLES.map((p, i): Frame => turned([p[0], HIGH, p[2]], dirTo(i ? POLES[i - 1]! : from, POLES[i + 1] ?? p) || dirTo(POLES[1]!, POLES[2]!)))
const span = (a: V3, b: V3, startIn: number): V3[] => {
  // From edge to edge of the boards: they are 1.2 m long.
  const l = Math.hypot(b[0] - a[0], b[2] - a[2])
  const u = (d: number): V3 => [a[0] + ((b[0] - a[0]) * d) / l, a[1] + ((b[1] - a[1]) * d) / l, a[2] + ((b[2] - a[2]) * d) / l]
  return hang(u(startIn), u(l - 0.45), 0.8, 14)
}
export const WIRES: readonly V3[][] = [span(from, POLES[0]!, 0), span(POLES[0]!, POLES[1]!, 0.45), span(POLES[1]!, POLES[2]!, 0.45)]

export function* desert(site: Site): Generator<void, void, void> {
  yield* station(site)
  yield
  road(site)
  yield
  wires(site)
  yield
  billboard(site)
  yield
  end(site)
  yield
  yield* grown(site)
  yield
  soft(site)
  yield
}

/** What the pump stands on: a kerb of concrete with a painted edge, and a lip that has been driven off at one end. */
function island(s: Sink): void {
  const g = at(PUMP_AT, [0, 0, 0])
  pulled(s, g, rounded(1.5, 4.4, 1.1, 6), [[0, 0], [0.09, 0, hex(0xf2b521)], [0.12, 0.02], [0.14, 0.07]], hex(0xb7a79f), STUFF.stone, 'top')
  for (let i = 0; i < 12; i++) box(s, at(g, [1.503 * sides[i % 2]!, 0.06, -3 + (i >> 1) * 1.1], 0, 0.6), [0.008, 0.055, 0.13], ink)
}

function* station(site: Site): Generator<void, void, void> {
  const f = canopyFrame
  site.draw((s) => canopy(s, f, 1, true), { seen: 500 })
  site.draw((s) => canopySolid(s, f), { solid: 'only', floor: 'metal' })
  site.put({ id: 'exit-pump', plain: 18, draw(s) {
    pump(s, WORLD, 1)
    oddments(s, at(WORLD, [0.2, 0, 2.6], 2))
  } },
    PUMP_AT.o[0], PUMP_AT.o[2], { y: HIGH, abs: true, yaw: YAW - Math.PI / 2 })
  // Up there: seams of tar, a square that has been mended, the chalk of a game somebody played while it was closed, and what pigeons leave.
  site.draw((s) => {
    const top = at(f, [0, 7.012, 0]), high = (): number => top.o[1]
    for (const x of [-4.4, 0.2, 4.7]) box(s, at(top, [x, 0, 0], 0.004 * x), [0.09, 0.004, 5.55], hex(0x4a3d4c), STUFF.gloss)
    box(s, at(top, [0, 0, 5.3]), [8.4, 0.003, 0.06], hex(0x4a3d4c), STUFF.gloss)
    box(s, at(top, [-6.4, 0.004, 3.1], 0.08), [1.1, 0.004, 0.9], hex(0x8d7a80), STUFF.road)
    for (let i = 0; i < 6; i++) for (const k of i % 3 === 2 ? sides : [0]) {
      const g = at(top, [-2.9 + i * 0.95, 0.006, -3.4 + k * 0.48], 0.05)
      for (const [u, v, w, d] of [[0, 0.44, 0.45, 0.025], [0, -0.44, 0.45, 0.025], [0.45, 0, 0.025, 0.45], [-0.45, 0, 0.025, 0.45]] as const) box(s, at(g, [u, 0, v]), [w, 0.003, d], white, STUFF.paper)
    }
    for (let i = 0; i < 16; i++) {
      const [x, , z] = atIn(top, [5.6 + 2.6 * hash(i, 2, 8), 0, 0.2 + 2.4 * hash(i, 3, 8)])
      blot(s, x, z, 0.05 + 0.1 * hash(i, 4, 8), white, () => high() + 0.008, { seed: i, n: 8, stuff: STUFF.paper })
    }
  }, { seen: 90, flat: true })
  site.draw((s) => {
    // The nozzle hangs right over whoever sits there with his beak open.
    const hose: V3[] = [[0, 0.95, 0.56], [0.12, 1.5, 0.98], [0.3, 2.05, 1.24], [0.45, 1.86, 1.27]]
    for (let i = 1; i < hose.length; i++) line(s, PUMP_AT, hose[i - 1]!, hose[i]!, 0.055, ink, 6, STUFF.rubber)
    nozzle(s, at(PUMP_AT, [0.45, 1.68, 1.27], 0, 0, -1.4))
    // The island the pump stands on.
    island(s)
  })
  site.draw((s) => pumpSolid(s, PUMP_AT), { solid: 'only', floor: 'metal' })
  yield
  // Its window looks at the road: whoever comes by at night sees light in it.
  const k = beside(42.7, 25.2, Math.PI / 2)
  site.draw((s) => kiosk(s, k), { seen: 260 })
  site.draw((s) => kioskSolid(s, k), { solid: 'only', floor: 'stone' })
  yield
  const p = PRICE_AT
  site.draw((s) => {
    priceBoard(s, p, false)
    for (const x of sides) {
      const g = at(p, [PRICE.out * x, PRICE.y - 0.05, 0], (x * Math.PI) / 2)
      write(s, at(g, [0, 0.62, 0]), 'GAS', { high: 0.92, colour: WARM, fat: 0.72, middle: true, seed: 2, stuff: STUFF.glow })
      write(s, at(g, [0.1, -0.7, 0.01]), 'yes', { high: 1.1, colour: HOT, fat: 0.72, middle: true, seed: 5, stuff: STUFF.glow })
    }
  }, { seen: 500 })
  site.draw((s) => priceSolid(s, p), { solid: 'only', floor: 'metal' })
  site.draw((s) => {
    loo(s, LOO_AT, null)
    // On a sheet of paper: on the plum of its wall nobody could read it in the shade.
    box(s, at(LOO_AT, [1.505, 2.35, 1.5], Math.PI / 2), [0.5, 0.47, 0.008], white, STUFF.paper)
    write(s, at(LOO_AT, [1.52, 2.35, 1.5], Math.PI / 2), 'out of\norder\n(works)', { high: 0.21, colour: ink, fat: 0.62, middle: true, seed: 6 })
  }, { seen: 260 })
  site.draw((s) => looWalls(s, LOO_AT), { solid: 'only', floor: 'metal' })
  // A mast at the far corner of the roof: what hangs on it shows how the storm breathes.
  site.draw((s) => {
    const m = at(f, MAST)
    block(s, at(m, [0, 0.12, 0]), [0.4, 0.12, 0.4], ink, 0.04)
    line(s, m, [0, 0, 0], [0, 1.5, 0], 0.06, white, 7)
    for (const y of [0.45, 0.95]) line(s, m, [0, y, 0], [0, y + 0.22, 0], 0.066, red, 7)
  })
  // A sheet of something for the ice, by the kiosk's wall, and a bench nobody sits on.
  site.draw((s) => {
    const g = at(k, [4.1, 0, -4.2])
    softly(s, at(g, [0, 0.8, 0]), [0.5, 0.72, 0.8], white, 0.14, 0.1, 1)
    for (const z of sides) for (const x of sides) line(s, g, [0.36 * x, 0, 0.64 * z], [0.36 * x, 0.12, 0.64 * z], 0.05, ink, 6)
    softly(s, at(g, [0.02, 1.36, 0], 0, 0, 0.03), [0.52, 0.05, 0.82], white, 0.14, 0.04, 1)
    box(s, at(g, [0.505, 0.85, 0]), [0.008, 0.32, 0.56], hex(0x6fb7e8))
    for (const [y, z] of [[0.85, -0.2], [0.95, 0.12], [0.76, 0.3]]) for (let i = 0; i < 3; i++) box(s, at(at(g, [0.516, y!, z!]), [0, 0, 0], 0, (i * Math.PI) / 3), [0.004, 0.105, 0.016], white)
  }, { solid: true, floor: 'metal' })
}

/** What is written large here and wants to be read: its middle, what faces the reader, along the line, and half its width and height. Nothing that somebody says
 * lies over it (speak.ts). */
export interface Written { at: V3; out: V3; along: V3; half: readonly [wide: number, high: number] }
const written = (g: Frame, wide: number, high: number): Written => ({ at: g.o, out: mul(g.x, -1), along: g.z, half: [wide, high] })
/** The title: so low, so far behind the folder and so far to the left that the eye, which is to the right of him, has it in the gate from the ring on. */
const TITLE = { along: 19, y: 6.75, aside: -1.7, high: 1.35, wide: 4.75 }
const GATEWAY = beside(TITLE.along, 0.4)
const MORE = { f: beside(124.9, -6.6, 0.3), y: 4.35, wide: 3, high: 1.25 }
export const WRITTEN: readonly Written[] = [written(at(GATEWAY, [GANTRY.out, TITLE.y, TITLE.aside]), TITLE.wide, TITLE.high), written(at(MORE.f, [-0.2, MORE.y, 0]), MORE.wide, MORE.high)]
function road(site: Site) {
  const g = GATEWAY
  site.draw((s) => {
    gantry(s, g, TITLE)
    write(s, at(g, [GANTRY.out - 0.02, TITLE.y, TITLE.aside - 0.7], -Math.PI / 2), 'LAST EXIT', { high: 1.55, wide: 7.5, lines: 1, colour: white, fat: 0.82, middle: true, seed: 1 })
    // Its arrow points down, a little to the left, at nothing in particular.
    const a = at(g, [GANTRY.out - 0.02, TITLE.y + 0.12, TITLE.aside + 3.85], -Math.PI / 2, 0, -0.5)
    box(s, at(a, [0, 0.35, 0]), [0.13, 0.52, 0.01], white)
    tri(s, atIn(a, [-0.44, -0.1, 0.01]), atIn(a, [0.44, -0.1, 0.01]), atIn(a, [0, -0.75, 0.01]), a.z, white)
  }, { seen: 900 })
  site.draw((s) => gantrySolid(s, g), { solid: 'only', floor: 'metal' })
  // The eye ducks under it behind him: its beam had lain across the whole picture.
  site.lens({ id: 'exit.gate', at: g.o, half: [18, 9, 18], blend: 0.4, eye(s, _shape, own) {
    const [x, , z] = sub(s.ride.at, g.o), past = x * g.x[0] + z * g.x[2]
    return s.fall || past < -4 || past > 16 ? null : { ...own, at: [own.at[0], Math.min(own.at[1], g.o[1] + 3.6), own.at[2]] }
  } })
  // The line in the middle, worn, and the edges.
  site.draw((s) => {
    for (let a = 8; a < END - 9; a += 5.4) dash(s, a, 0, 2.6, 0.17, gold, site)
    for (const r of [-4.55, 4.55]) for (let a = 4; a < END - 9; a += 3) if ((r > 0 && a > 100 && a < 106) || hash(a | 0, r > 0 ? 1 : 0, 5) > 0.93) continue
    else dash(s, a, r, 1.52, 0.075, white, site)
  }, { seen: 260 })
}
function dash(s: Sink, along: number, right: number, half: number, wide: number, c: typeof gold, site: Site) {
  const p = (a: number, r: number): V3 => {
    const [x, z] = by(along + a, right + r)
    return [x, site.land(x, z) + 0.035, z]
  }
  s.quad(p(-half, -wide), p(half, -wide), p(half, wide), p(-half, wide), [0, 1, 0], c, 0)
}

function wires(site: Site) {
  const high = (i: number) => POLES[i]![1] - HIGH
  POLES.forEach((_, i) => {
    site.draw((s) => pole(s, poleFrames[i]!, high(i)), { seen: 500 })
    site.draw((s) => poleSolid(s, poleFrames[i]!, high(i)), { solid: 'only', floor: 'wood' })
  })
  site.draw((s) => {
    for (const w of WIRES) wire(s, w, 0.07)
    for (const k of sides) for (let i = 1; i < 3; i++) sideWire(s, POLES[i - 1]!, POLES[i]!, k, 1.6)
    // Where it comes out of the roof.
    line(s, WORLD, add(from, [0, -0.35, 0]), from, 0.16, metal, 7)
  }, { seen: 260 })
}

/** A big picture of where they wanted to go. It fell off its legs, and now one rolls up it. */
export const BILLBOARD = { along: 22.35, right: 13.4, long: 19, wide: 5.2, up: (21.6 * Math.PI) / 180 }
function billboard(site: Site) {
  const { along, right, long, wide, up } = BILLBOARD
  const f = at(beside(along, right), [0, 0.02, 0], 0, 0, up)
  site.draw((s) => {
    const p = (u: number, v: number): V3 => atIn(f, [u * long, 0, v * wide])
    // Sky, sea, sand, from the top down: it was meant to stand upright.
    const strip = (u0: number, u1: number, c: typeof gold) => face(s, p(u0, 0.5), p(u1, 0.5), p(u1, -0.5), p(u0, -0.5), c, STUFF.paper)
    strip(0, 0.34, hex(0xffe0a0))
    strip(0.34, 0.4, white)
    strip(0.4, 0.62, hex(0x35a9d6))
    strip(0.62, 1, hex(0x9fdcf2))
    const disc = (u: number, v: number, r: number, c: typeof gold, y: number) => {
      for (let i = 0; i < 14; i++) {
        const q = (k: number): V3 => atIn(f, [u * long + Math.cos((k / 14) * 6.2832) * r, y, v * wide + Math.sin((k / 14) * 6.2832) * r])
        tri(s, atIn(f, [u * long, y, v * wide]), q(i), q(i + 1), f.y, c)
      }
    }
    disc(0.84, 0.22, 1.05, gold, 0.012)
    disc(0.84, 0.22, 0.78, hex(0xffe26a), 0.02)
    // A palm, and a towel that waits.
    box(s, at(f, [0.42 * long, 0.01, -0.26 * wide], 0.12), [3.1, 0.012, 0.13], oak)
    for (let i = 0; i < 6; i++) {
      const g = at(f, [0.58 * long, 0.02 + i * 0.002, -0.21 * wide], (i / 6) * 6.28 + 0.3)
      tri(s, atIn(g, [0, 0.01, -0.22]), atIn(g, [0, 0.01, 0.22]), atIn(g, [1.35, 0.01, 0.18]), f.y, green)
    }
    box(s, at(f, [0.15 * long, 0.01, 0.17 * wide], 0.25), [1.05, 0.012, 0.52], red)
    for (const u of [-0.5, 0.1, 0.7]) box(s, at(f, [0.15 * long, 0.02, 0.17 * wide], 0.25), [0.12 + 0 * u, 0.012, 0.52], white)
    // Behind it are boards, and what is left of its legs.
    box(s, at(f, [long / 2, -0.12, 0]), [long / 2, 0.11, wide / 2], wheat)
    for (const v of sides) box(s, at(f, [long / 2, -0.02, (v * wide) / 2]), [long / 2, 0.09, 0.09], orange)
    for (const u of [0.25, 0.5, 0.75]) for (const v of sides) {
      const a = atIn(f, [u * long, -0.2, v * wide * 0.4])
      line(s, WORLD, a, [a[0], HIGH - 0.4, a[2]], 0.16, oak, 6)
    }
    line(s, WORLD, atIn(f, [0.5 * long, -0.2, 2]), add(atIn(f, [0.75 * long, -0.2, -2]), [0, -4.6, 0]), 0.09, oak, 5)
  }, { seen: 260 })
  site.draw((s) => box(s, at(f, [long / 2, -0.12, 0]), [long / 2, 0.12, wide / 2], wheat), { solid: 'only', floor: 'wood' })
  // It does not lie on the ground, it ends over it; the wind has filled that up.
  site.draw((s) => {
    const n = 14, foot = beside(along, right), p = (u: number, v: number): V3 => {
      const [x, , z] = atIn(foot, [0.75 - u * (2.1 + 0.5 * Math.sin(v * 5)), 0, (v - 0.5) * (wide + 1.7)]), y = site.land(x, z), high = Math.max(0, HIGH + 0.02 - y) + 0.03
      return [x, y + high * Math.max(0, 1 - Math.max(0, u - 0.33) / 0.67) ** 1.4 * Math.min(1, Math.sin(Math.min(1, Math.max(0, v)) * Math.PI) * 3) + 0.015, z]
    }
    for (let i = 0; i < 6; i++) for (let k = 0; k < n; k++) {
      const [a, b, c, d] = [p(i / 6, k / n), p((i + 1) / 6, k / n), p((i + 1) / 6, (k + 1) / n), p(i / 6, (k + 1) / n)]
      s.quad(a, b, c, d, [0, 1, 0], [0.99, 0.68, 0.42], STUFF.sand)
    }
  }, { seen: 160, flat: true })
}

function end(site: Site) {
  // The last metres hang in the air, in three pieces that have not decided yet.
  const slab = (a0: number, a1: number, r0: number, r1: number, drop: number, roll: number) => (s: Sink) => {
    const f = beside((a0 + a1) / 2, (r0 + r1) / 2)
    const g = at(f, [0, -0.3 - drop / 2, 0], 0, roll, -drop / (a1 - a0))
    block(s, g, [(a1 - a0) / 2, 0.28, (r1 - r0) / 2], hex(0x6a6684), 0.05, STUFF.road)
    block(s, at(g, [0, -0.35, 0]), [(a1 - a0) / 2 - 0.2, 0.2, (r1 - r0) / 2 - 0.15], hex(0xb98a72), 0.04)
    for (let i = 0; i < 4; i++) {
      const z = ((i + 0.5) / 4 - 0.5) * (r1 - r0)
      line(s, g, [(a1 - a0) / 2 - 0.2, -0.15, z], [(a1 - a0) / 2 + 0.5 + 0.35 * hash(i, a1 | 0, 3), -0.15 - 0.3 * hash(i, 4, 9), z + 0.2 * (hash(i, 6, 1) - 0.5)], 0.045, metal, 4)
    }
  }
  for (const piece of [slab(125.5, 131.2, -5, 0.6, 0.05, 0), slab(125.5, 133.4, 0.6, 5, 0.1, 0), slab(131.4, 135.4, -4.6, -0.4, 0.9, 0.05)]) site.draw(piece, { solid: true, floor: 'road', seen: 260 })
  site.draw((s) => { for (const a of [121.8, 127.2]) dash(s, a, 0, 1.5, 0.17, gold, { ...site, land: () => HIGH + 0.012 }) })
  const b = beside(129.4, 0.2)
  site.draw((s) => barrier(s, b))
  site.draw((s) => {
    // On legs so long that one reads it over whoever sits before it.
    const { f: g, y, wide, high } = MORE
    for (const z of sides) line(s, g, [0, 0, 1.9 * z], [0, y + 0.9, 1.9 * z], 0.12, oak, 6, STUFF.wood)
    line(s, g, [0.05, 0.4, -1.9], [0.05, y - 1.2, 1.9], 0.07, oak, 5, STUFF.wood)
    block(s, at(g, [-0.12, y, 0], 0, 0.03), [0.07, high, wide], white, 0.05, STUFF.wood)
    write(s, at(g, [-0.205, y, 0], -Math.PI / 2, 0, -0.03), 'MORE ROAD SOON', { high: 0.98, wide: 5.4, lines: 2, colour: ink, fat: 0.68, middle: true, seed: 8 })
  }, { solid: true, floor: 'wood' })
  // The Hendersons' caravan; they themselves are in people.ts.
  const c = beside(127.4, 8.5, Math.PI + 0.12)
  site.draw((s) => caravan(s, c))
  site.draw((s) => caravanSolid(s, c), { solid: 'only', floor: 'metal' })
}

/** Deep soft sand, raked in rings by somebody with a lot of time: whoever is shot over here comes down in it. */
export const SOFT = { x: -213, z: -153, r: 7 }
function soft(site: Site) {
  const { x, z, r } = SOFT
  const y = site.land(x, z) + 0.06
  const ring = (s: Sink, r0: number, r1: number, h0: number, h1: number, c: typeof gold) => {
    const n = 52
    for (let i = 0; i < n; i++) {
      const p = (k: number, q: number, h: number): V3 => {
        const w = q + (q === r ? 0.35 * Math.sin(k * 1.05) + 0.2 * Math.sin(k * 0.48) : 0)
        return [x + Math.cos((k / n) * 6.2832) * w, y + h, z + Math.sin((k / n) * 6.2832) * w]
      }
      s.quad(p(i, r0, h0), p(i + 1, r0, h0), p(i + 1, r1, h1), p(i, r1, h1), [0, 1, 0], c, STUFF.sand)
    }
  }
  site.draw((s) => {
    // Raked in rings, a ridge and a furrow each; the outermost is the sand it lies in.
    for (let i = 0; i < 14; i++) {
      const u = i / 14, c = i % 2 ? [1, 0.76, 0.5] as const : [0.9, 0.6, 0.38] as const, k = Math.max(0, (u - 0.6) / 0.4)
      ring(s, i / 2, (i + 1) / 2, 0.12 - i * 0.01 + (i % 2 ? 0.02 : 0), 0.11 - i * 0.01 + (i % 2 ? 0 : 0.02), [c[0] + (SAND[0] - c[0]) * k, c[1] + (SAND[1] * 0.94 - c[1]) * k, c[2] + (SAND[2] - c[2]) * k])
    }
  }, { solid: true, floor: 'cloud', seen: 260 })
  // The rake.
  site.draw((s) => {
    const f = turned([x + 5.2, y + 0.1, z - 5.4], 0.7)
    line(s, f, [0, 0, 0], [0.5, 2.5, 0.2], 0.05, wheat, 6)
    box(s, at(f, [0.02, 0.1, 0]), [0.05, 0.05, 0.5], red)
    for (let i = -3; i <= 3; i++) box(s, at(f, [0.02, -0.02, i * 0.15]), [0.02, 0.1, 0.02], red)
  })
}

const cacti = [0, 1, 2].map((i): Prop => ({ id: `cactus-${i}`, floor: 'cloth', draw: (s) => cactus(s, WORLD, i), solid: (s) => cactusSolid(s, WORLD, i),
  far: (s) => cactus(s, WORLD, i, true) }))
const rocks = [0, 1, 2].map((i): Prop => ({ id: `mesa-${i}`, floor: 'stone', draw: (s) => rock(s, WORLD, i), solid: (s) => rockSolid(s), far: (s) => rockSolid(s) }))
export const WEED: LooseKind = { id: 'tumbleweed', shape: 'ball', half: [0.62, 0.62, 0.62], mass: 0.02, bounce: 0.5, noise: 'bush', back: 30, draw: (s) => tumbleweed(s) }

/** Where nothing may stand: the ways one takes, and room round what is there. */
export const free = (site: Site, x: number, z: number, room = 3): boolean => {
  const [a, r] = onRoad(x, z)
  if (site.road(x, z) < room || gone(x, z) > -5 || toBay(x, z) < 4 || !(site.land(x, z) > HIGH - 1.2)) return false
  if (a > 14 && a < 64 && r > 3 && r < 34) return false
  // Under the wires, and where the storm spits one out.
  if ((a >= 64 && r > 3 && r < 15) || Math.hypot(x - SPIT[0], z - SPIT[1]) < 11) return false
  const [hx, hz] = [x - HOUSE.at[0], z - HOUSE.at[2]]
  if (Math.hypot(hx, hz) < 22) return false
  // The storm and what it breathes on; the soft place.
  // Where the dust devil walks.
  if (Math.hypot((x + 204) / 20, (z + 135) / 11) < 1) return false
  if (Math.hypot(x + 256, z + 153) < 27 || Math.hypot(x + 240, z + 173) < 17 || Math.hypot(x + 213, z + 153) < 10) return false
  return Math.hypot(x + 166, z + 119) > 12
}

function* grown(site: Site): Generator<void, void, void> {
  const there: [number, number, number][] = []
  const put = (prop: Prop, x: number, z: number, size: number, room: number) => {
    if (!free(site, x, z, room + 1) || there.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + room)) return
    there.push([x, z, room])
    site.put(prop, x, z, { size, yaw: site.dice() * 6.28, y: -0.1 })
  }
  // Groups, not a sprinkling: a rock, a cactus that leans on it, a small one before them.
  for (let i = 0; i < 26; i++) {
    const [x, z] = [-285 + site.dice() * 175, -222 + site.dice() * 142]
    if (Math.hypot(x, z) < 190) continue
    const big = 0.8 + site.dice() * 1.5
    put(rocks[i % 3]!, x, z, big, big * 1.9)
    put(cacti[0]!, x + big * 2.8, z + big * 1.2, 0.85 + site.dice() * 0.5, 1)
    if (i % 2) put(cacti[2]!, x - big * 1.4, z + big * 2.6, 0.8 + site.dice() * 0.4, 0.9)
    if (i % 3 === 0) put(rocks[(i + 1) % 3]!, x + big * 1.2, z - big * 2.7, big * 0.45, big * 0.9)
  }
  for (let i = 0; i < 40; i++) put(cacti[i % 5 ? 1 : 2]!, -285 + site.dice() * 175, -222 + site.dice() * 142, 0.8 + site.dice() * 0.5, 3)
  yield
  for (const [a, r] of [[24, -9], [58, -8], [88, 12], [96, -11]] as const) {
    const [x, z] = by(a, r)
    site.loose(WEED, x, z)
  }
  const [x, z] = by(70, -9.5)
  site.draw((s) => skull(s, turned([x, site.land(x, z), z], 1.1)))
  // Ripples the wind left: a few long thin lines in the sand.
  site.draw((s) => {
    for (let i = 0; i < 130; i++) {
      const [px, pz] = [-285 + site.dice() * 175, -222 + site.dice() * 142]
      if (!free(site, px, pz, 2) || Math.hypot(px, pz) < 186) continue
      const l = 1.5 + site.dice() * 3
      const yaw = 0.5 + hills(px / 30, pz / 30, 67) * 0.8
      const pts = Array.from({ length: 5 }, (_, k): V3 => {
        const u = k / 4 - 0.5
        const [qx, qz] = [px + Math.cos(yaw) * u * l + Math.sin(yaw) * Math.sin(u * 5) * 0.25, pz - Math.sin(yaw) * u * l + Math.cos(yaw) * Math.sin(u * 5) * 0.25]
        return [qx, (site.land(qx, qz) || HIGH) + 0.03, qz]
      })
      for (let k = 1; k < pts.length; k++) {
        const w = 0.07 * (1 - Math.abs((k - 0.5) / 4 - 0.5) * 1.6)
        const [a, b] = [pts[k - 1]!, pts[k]!]
        s.quad([a[0], a[1], a[2] - w], [b[0], b[1], b[2] - w], [b[0], b[1], b[2] + w], [a[0], a[1], a[2] + w], [0, 1, 0], [SAND[0] * 0.86, SAND[1] * 0.78, SAND[2] * 0.82], 0)
      }
    }
  }, { seen: 120 })
}
