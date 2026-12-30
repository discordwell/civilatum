import { atIn, box, dice, hex, mix3, mul, stamp, WORLD, type Frame, type RGB, type Sink, type V3 }
  from '../../deadwatch/ending/mesh'
import { at, block, Distant, gold, ink, lathe, metal, orange, partOf, puff,
  red, sides, tau, tri, tyreBlack, wheat, white } from './kit'
import { STUFF } from '../types'

export function cone(s: Sink, f = WORLD, size = 1) {
  const k = size
  box(s, at(f, [0, 0.075 * k, 0]), [0.53 * k, 0.075 * k, 0.53 * k], tyreBlack, STUFF.rubber)
  box(s, at(f, [0, 0.167 * k, 0]), [0.49 * k, 0.042 * k, 0.49 * k], orange, STUFF.gloss)
  lathe(s, f, [[0.2 * k, 0.44 * k], [0.55 * k, 0.34 * k, white], [0.76 * k, 0.28 * k],
    [0.97 * k, 0.22 * k, white], [1.14 * k, 0.17 * k], [1.38 * k, 0.11 * k, ink]], orange, 11, STUFF.gloss, 'top')
}

/** Loose roadside cones. The sticker fits in a single panel, between the reflective bands. */
export function roadside(s: Sink, f = WORLD, size = 1) {
  if (s instanceof Distant) return cone(s, f, size)
  box(s, at(f, [0, 0.075 * size, 0]), [0.53 * size, 0.075 * size, 0.53 * size], tyreBlack, STUFF.rubber)
  box(s, at(f, [0, 0.167 * size, 0]), [0.49 * size, 0.042 * size, 0.49 * size], orange, STUFF.gloss)
  const k = size
  lathe(s, f, [[0.2 * k, 0.44 * k, hex(0xc55427)], [0.238 * k, 0.429 * k], [0.55 * k, 0.34 * k, white],
    [0.76 * k, 0.28 * k], [0.97 * k, 0.22 * k, white], [1.14 * k, 0.17 * k], [1.38 * k, 0.11 * k, ink]],
  orange, 32, STUFF.gloss, 'top')
  for (let i = 0; i < 16; i++) {
    const g = at(f, [0, 0, 0], (i + 0.25) * tau / 16)
    const p = (x: number, y: number, dz = 0.002) =>
      atIn(g, mul([x, y, (0.44 - (y - 0.2) * 2 / 7) * 0.995185 + dz], size))
    if (i % 8 === 0) {
      const n: V3 = mix3(g.z, g.y, 0.22)
      s.quad(p(-0.056, 0.32), p(0.056, 0.32), p(0.056, 0.443), p(-0.056, 0.443), n, white, STUFF.paper)
      for (let j = 0; j < 6; j++) {
        const a = -0.044 + 0.015 * j, b = a + (j % 3 ? 0.005 : 0.012)
        s.quad(p(a, 0.35, 0.004), p(b, 0.35, 0.004), p(b, 0.42, 0.004), p(a, 0.42, 0.004), n, ink, STUFF.paper)
      }
    } else if (dice(i) > 0.47) {
      const y = 0.32 + 0.14 * dice(i + 16)
      tri(s, p(-0.062, y), p(0.043, y + 0.038), p(0.009, y + 0.017), g.z, wheat, STUFF.gloss)
    }
    const height = 0.216 + 0.063 * dice(i + 21)
    tri(s, p(-0.083, 0.21), p(0.083, 0.21), p(0.052, height), g.z, hex(0xa74b2b), STUFF.rubber)
  }
}

export function helmetCone(s: Sink, f = WORLD) {
  cone(s, f, 0.62)
}

// A loose tyre for the flank. The three that catch him have the treads left on.
export function tyre(s: Sink, f = WORLD) {
  lathe(s, f, [[0, 0.93], [0.51, 0.96], [0.63, 0.83, hex(0x41435a)], [0.63, 0.48],
    [0, 0.48]], tyreBlack, s instanceof Distant ? 14 : 32, STUFF.rubber, 'loop')
}

// Keep the solid stack at its old dimensions. Its tread bars are part of what he bumps into.
export function tyreSolid(s: Sink) {
  for (let i = 0; i < 3; i++) tyrePart(s, i, at(WORLD, centre(i, 0.76), i * 0.21), true)
}

const centre = (i: number, h: number): [number, number, number] => [i === 1 ? 0.13 : -0.06, i * h, 0]
const tyres: Sink[] = []
export function tyreStack(s: Sink, f = WORLD, squash = 0) {
  const h = 0.76 - 0.43 * squash, r = 1 + 0.22 / 1.35 * squash
  for (let i = 0; i < 3; i++) {
    const k = s instanceof Distant ? i + 3 : i
    if (!tyres[k]) tyres[k] = partOf(m => tyrePart(m, i, WORLD), k >= 3)
    stamp(s, tyres[k], at(f, centre(i, h), i * 0.21), [r, h / 0.76, r])
  }
}

function tyrePart(s: Sink, i: number, f: Frame, solid = false) {
  const h = 0.76, r = 1.35, stripe = [red, white, gold][i], far = s instanceof Distant
  const material = STUFF.rubber
  if (solid || far) {
    lathe(s, f, [[0, r * 0.88], [h * 0.16, r], [h * 0.84, r], [h, r * 0.88, stripe],
      [h, r * 0.72], [h, r * 0.5], [0, r * 0.5]], tyreBlack, 24, material, 'loop')
    if (far) return
  } else {
    // Powder caught under the shoulder. Two tiny lips where the halves of the mould met.
    const dust = hex(0x454245), bloom = hex(0x454655)
    lathe(s, f, [[0, 1.18], [0.076, 1.308, dust], [0.126, r, hex(0x302f3a)], [0.635, r, dust],
      [0.663, 1.33], [0.716, 1.26, bloom], [0.727, 1.255], [0.747, 1.187, stripe],
      [0.754, 1.082], [h, 0.827, bloom], [0.771, 0.816], [0.756, 0.802], [0.712, 0.675], [0, 0.675]],
    tyreBlack, 32, material, 'loop')
    if (i === 2) lettering(s, f, bloom)
  }
  for (let j = 0; j < 20; j++) {
    const tread = at(f, [0, h / 2, 0], j * tau / 20)
    const rib = at(tread, [0, 0, r], 0, 0, 0.47)
    box(s, rib, [0.069, h * 0.35, 0.023], hex(0x494958), material)
    if (!solid) {
      const grit = hex(0x574f47)
      box(s, at(rib, [0.076, -0.02, -0.007]), [0.014, 0.24, 0.011], grit, material)
    }
  }
}

// Low raised type on the exposed side of the top tyre.
function lettering(s: Sink, f: Frame, bloom: RGB) {
  const size = ['012543', '576', '105234']
  const points = [[0, 0], [4, 0], [4, 3], [4, 6], [0, 6], [0, 3], [2, 6], [2, 0]]
  const letters = ['401253', '576', '1054325']
  for (let i = 0; i < 3; i++) {
    const paths = i === 1 ? size : letters
    paths.forEach((path, j) => {
      const a = i * tau / 3 + j * 0.15
      const g = at(at(f, [0, 0, 0], a), [0, 0.758, 0.949])
      for (let k = 1; k < path.length; k++) {
        const [x, y] = points[+path[k - 1]], [u, v] = points[+path[k]]
        const b = at(g, [(x + u - 4) * 0.011, 0, (y + v - 6) * 0.012], Math.atan2(y - v, u - x))
        box(s, b, [Math.hypot((x - u) * 0.011, (y - v) * 0.012) + 0.008, 0.005, 0.011], bloom, STUFF.rubber)
      }
    })
  }
}

// A bend, no entry, or a warning that the cheese is coming.
export function roadSign(s: Sink, f = WORLD, model = 0) {
  box(s, at(f, [0, 1.51, -0.11]), [0.087, 1.51, 0.082], metal, STUFF.metal)
  const g = at(f, [0, 2.43, 0])
  if (model === 1) {
    lathe(s, at(g, [0, 0, 0], 0, tau / 4), [[-0.08, 0.85], [0.08, 0.85]], red, 16, STUFF.metal)
    box(s, at(g, [0, 0, 0.09]), [0.61, 0.145, 0.02], white, STUFF.metal)
  } else {
    const diamond = at(g, [0, 0, 0], 0, 0, tau / 8)
    box(s, diamond, [0.716, 0.716, 0.085], ink, STUFF.metal)
    box(s, at(diamond, [0, 0, 0.09]), [0.648, 0.648, 0.014], gold, STUFF.metal)
    if (model === 2) {
      const p = (x: number, y: number) => atIn(g, [x, y, 0.114])
      tri(s, p(-0.56, -0.19), p(0.34, -0.31), p(0.35, 0.36), f.z, ink, STUFF.metal)
      for (const [x, y] of [[-0.13, -0.14], [0.19, 0.12], [0.15, -0.18]])
        lathe(s, at(g, [x, y, 0.114], 0, tau / 4), [[0, 0.076], [0.01, 0.076]], gold, 6, STUFF.metal, 'top')
    } else {
      const p = (x: number, y: number) => atIn(g, [x, y, 0.117])
      for (const k of sides)
        s.quad(p(-0.135, k * 0.482), p(0.379, 0), p(0.023, 0), p(-0.31, k * 0.312), f.z, ink, STUFF.metal)
    }
  }
}

export function carWheels(s: Sink, f: Frame, x: number, z: number, wheels = 0) {
  for (const a of sides) for (const b of sides) {
    const g = at(f, [a * x, 0.67, b * z], 0, 0, -tau * wheels)
    carWheel(s, g, b)
  }
}

export function carWheel(s: Sink, g: Frame, b: number) {
  const hub = at(g, [0, 0, 0], 0, b * tau / 4)
  lathe(s, hub, [[-0.25, 0.67], [0.16, 0.67], [0.23, 0.61, white], [0.23, 0.442],
    [0.247, 0.39, metal]], tyreBlack, 16, STUFF.rubber)
  lathe(s, hub, [[0.24, 0.285], [0.31, 0.22, white]], metal, 10, STUFF.metal, 'top')
  box(s, at(g, [0.3, 0, 0.253 * b]), [0.062, 0.067, 0.012], ink, STUFF.rubber)
  box(s, at(g, [-0.44, 0, 0.239 * b]), [0.115, 0.046, 0.01], gold, STUFF.metal)
}

const pane = hex(0x244769)
export function boxCar(s: Sink, f = WORLD, sag = 0, honk = 0, wheels = 0, rolling = 0) {
  carWheels(s, f, 1.83, 1.4, wheels)
  const g = at(f, [0, -sag * 0.19, 0])
  block(s, at(g, [0, 1.06, 0]), [2.89, 0.6, 1.49], red, 0.16, STUFF.gloss)
  const drop = 0.56 * sag
  const roof = rolling ? 3.13 : 2.78 - drop
  const back = rolling ? -1.8 : -1.96, front = rolling ? 1.9 : 1.52
  for (const sign of sides) {
    const z = sign * 1.34
    const side = (x: number, y: number) => atIn(g, [x, y, z])
    s.quad(side(back, 1.6), side(front, 1.6), side(rolling ? 1.2 : 0.96, roof), side(rolling ? -1.1 : -1.69, roof),
      mul(f.z, sign), pane, STUFF.glass)
    for (const [x, tilt] of rolling ? [[-1.45, -0.7], [0, 0], [1.55, 0.7]] : [[-1.83, -0.27], [-0.52, 0], [1.24, 0.56]])
      box(s, at(g, [x, (1.6 + roof) / 2, z], 0, 0, Math.atan(tilt / (roof - 1.6))),
        [0.099, Math.hypot(roof - 1.6, tilt) / 2, 0.05], red, STUFF.gloss)
    const edge = (t: number, d: number) => atIn(g,
      [sign < 0 ? back + t * 0.27 : front - t * 0.56, 1.6 + t * (roof - 1.6), d])
    if (!rolling) s.quad(edge(0, -1.34), edge(0, 1.34), edge(1, 1.34), edge(1, -1.34),
      mix3(mul(f.x, sign), f.y, 0.3), pane, STUFF.glass)
    for (const x of [0.06, 0.4])
      box(s, at(g, [x, (1.65 + roof) / 2, sign * 1.347], 0, 0, -0.47),
        [x < 0.1 ? 0.11 : 0.039, 0.53 * (roof - 1.76), 0.005], hex(0x659fc1), STUFF.glass)
    box(s, at(g, [0, 1.45, sign * 1.495]), [2.75, 0.064, 0.01], white, STUFF.gloss)
    box(s, at(g, [-0.21, 1.24, 1.5 * sign]), [0.19, 0.05, 0.048], ink, STUFF.metal)
    block(s, at(g, [2.8 * sign, 0.688, 0]), [0.2, 0.15, 1.52], white, 0.08, STUFF.metal)
    box(s, at(g, [-2.872, 1.19, sign * 1.1]), [0.041, 0.21, 0.19], orange, STUFF.flat)
    lathe(s, at(g, [2.85, 1.205, sign * 0.995], 0, 0, -Math.PI / 2),
      [[0, 0.324], [0.11 + honk * 0.22, 0.324, gold], [0.15 + honk * 0.24, 0.257, white]], ink, 12, STUFF.gloss)
  }
  if (!rolling) block(s, at(g, [-0.34, roof, 0]), [1.51, 0.112, 1.47], red, 0.088, STUFF.gloss)
  puff(s, at(g, [2.9, 1.13, 0]), [0.057, 0.08 + 0.24 * honk, 0.53], ink, 12, STUFF.rubber)
  puff(s, at(g, [2.944, 1.11 - 0.14 * honk, 0]), [0.026, 0.013 + 0.089 * honk, 0.26], orange, 8, STUFF.gloss)
  // Squeeze the rubber bulb. The trumpet telescopes and the headlights pop out.
  const horn = at(g, [0.72, 1.54, 1.6], 0, 0, 0.22 + 0.32 * honk)
  puff(s, horn, [0.31 - 0.16 * honk, 0.211, 0.2], ink, 10, STUFF.rubber)
  lathe(s, at(horn, [0.06, 0, 0], 0, 0, -tau / 4), [[0, 0.078], [0.4 + honk * 0.32, 0.091],
    [0.67 + honk * 0.32, 0.291], [0.72 + honk * 0.32, 0.3, ink]], gold, 12, STUFF.metal)
}
