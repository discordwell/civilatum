import { atIn, box, hex, mix3, mul, WORLD, type Sink, type Frame } from '../../deadwatch/ending/mesh'
import { at, block, gold, ink, lathe, metal, orange, puff, red, sides, tau, tri, tyreBlack, white } from './kit'

export function cone(s: Sink, f = WORLD, size = 1) {
  const k = size
  box(s, at(f, [0, 0.075 * k, 0]), [0.53 * k, 0.075 * k, 0.53 * k], tyreBlack)
  box(s, at(f, [0, 0.167 * k, 0]), [0.49 * k, 0.042 * k, 0.49 * k], orange)
  lathe(s, f, [[0.2 * k, 0.44 * k], [0.55 * k, 0.34 * k, white], [0.76 * k, 0.28 * k],
    [0.97 * k, 0.22 * k, white], [1.14 * k, 0.17 * k], [1.38 * k, 0.11 * k, ink]], orange, 11, 1, 'top')
}

export function helmetCone(s: Sink, f = WORLD) {
  cone(s, f, 0.62)
}

// A loose tyre for the flank. The three that catch him have the treads left on.
export function tyre(s: Sink, f = WORLD) {
  lathe(s, f, [[0, 0.93], [0.51, 0.96], [0.63, 0.83, hex(0x41435a)], [0.63, 0.48],
    [0, 0.48]], tyreBlack, 14, 0, 'loop')
}

export function tyreStack(s: Sink, f = WORLD, squash = 0) {
  const h = 0.76 - 0.43 * squash, r = 1.35 + 0.22 * squash
  for (let i = 0; i < 3; i++) {
    const g = at(f, [i === 1 ? 0.13 : -0.06, i * h, 0], i * 0.21)
    const stripe = [red, white, gold][i]
    lathe(s, g, [[0, r * 0.88], [h * 0.16, r], [h * 0.84, r], [h, r * 0.88, stripe],
      [h, r * 0.72], [h, r * 0.5], [0, r * 0.5]], tyreBlack, 24, 0, 'loop')
    for (let j = 0; j < 20; j++) {
      const tread = at(g, [0, h / 2, 0], j * tau / 20)
      box(s, at(tread, [0, 0, r], 0, 0, 0.47), [0.069, h * 0.35, 0.023], hex(0x424259))
    }
  }
}

// A bend, no entry, or a warning that the cheese is coming.
export function roadSign(s: Sink, f = WORLD, model = 0) {
  box(s, at(f, [0, 1.51, -0.11]), [0.087, 1.51, 0.082], metal)
  const g = at(f, [0, 2.43, 0])
  if (model === 1) {
    lathe(s, at(g, [0, 0, 0], 0, tau / 4), [[-0.08, 0.85], [0.08, 0.85]], red, 16)
    box(s, at(g, [0, 0, 0.09]), [0.61, 0.145, 0.02], white)
  } else {
    const diamond = at(g, [0, 0, 0], 0, 0, tau / 8)
    box(s, diamond, [0.716, 0.716, 0.085], ink)
    box(s, at(diamond, [0, 0, 0.09]), [0.648, 0.648, 0.014], gold)
    if (model === 2) {
      const p = (x: number, y: number) => atIn(g, [x, y, 0.114])
      tri(s, p(-0.56, -0.19), p(0.34, -0.31), p(0.35, 0.36), f.z, ink)
      for (const [x, y] of [[-0.13, -0.14], [0.19, 0.12], [0.15, -0.18]])
        lathe(s, at(g, [x, y, 0.114], 0, tau / 4), [[0, 0.076], [0.01, 0.076]], gold, 6, 0, 'top')
    } else {
      const p = (x: number, y: number) => atIn(g, [x, y, 0.117])
      for (const k of sides)
        s.quad(p(-0.135, k * 0.482), p(0.379, 0), p(0.023, 0), p(-0.31, k * 0.312), f.z, ink, 0)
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
    [0.247, 0.39, metal]], tyreBlack, 16)
  lathe(s, hub, [[0.24, 0.285], [0.31, 0.22, white]], metal, 10, 1, 'top')
  box(s, at(g, [0.3, 0, 0.253 * b]), [0.062, 0.067, 0.012], ink)
  box(s, at(g, [-0.44, 0, 0.239 * b]), [0.115, 0.046, 0.01], gold)
}

const pane = hex(0x244769)
export function boxCar(s: Sink, f = WORLD, sag = 0, honk = 0, wheels = 0, rolling = 0) {
  carWheels(s, f, 1.83, 1.4, wheels)
  const g = at(f, [0, -sag * 0.19, 0])
  block(s, at(g, [0, 1.06, 0]), [2.89, 0.6, 1.49], red, 0.16, 1)
  const drop = 0.56 * sag
  const roof = rolling ? 3.13 : 2.78 - drop
  const back = rolling ? -1.8 : -1.96, front = rolling ? 1.9 : 1.52
  for (const sign of sides) {
    const z = sign * 1.34
    const side = (x: number, y: number) => atIn(g, [x, y, z])
    s.quad(side(back, 1.6), side(front, 1.6), side(rolling ? 1.2 : 0.96, roof), side(rolling ? -1.1 : -1.69, roof),
      mul(f.z, sign), pane, 1)
    for (const [x, tilt] of rolling ? [[-1.45, -0.7], [0, 0], [1.55, 0.7]] : [[-1.83, -0.27], [-0.52, 0], [1.24, 0.56]])
      box(s, at(g, [x, (1.6 + roof) / 2, z], 0, 0, Math.atan(tilt / (roof - 1.6))),
        [0.099, Math.hypot(roof - 1.6, tilt) / 2, 0.05], red)
    const edge = (t: number, d: number) => atIn(g,
      [sign < 0 ? back + t * 0.27 : front - t * 0.56, 1.6 + t * (roof - 1.6), d])
    if (!rolling) s.quad(edge(0, -1.34), edge(0, 1.34), edge(1, 1.34), edge(1, -1.34),
      mix3(mul(f.x, sign), f.y, 0.3), pane, 1)
    for (const x of [0.06, 0.4])
      box(s, at(g, [x, (1.65 + roof) / 2, sign * 1.347], 0, 0, -0.47),
        [x < 0.1 ? 0.11 : 0.039, 0.53 * (roof - 1.76), 0.005], hex(0x659fc1))
    box(s, at(g, [0, 1.45, sign * 1.495]), [2.75, 0.064, 0.01], white)
    box(s, at(g, [-0.21, 1.24, 1.5 * sign]), [0.19, 0.05, 0.048], ink)
    block(s, at(g, [2.8 * sign, 0.688, 0]), [0.2, 0.15, 1.52], white)
    box(s, at(g, [-2.872, 1.19, sign * 1.1]), [0.041, 0.21, 0.19], orange, 3)
    lathe(s, at(g, [2.85, 1.205, sign * 0.995], 0, 0, -Math.PI / 2),
      [[0, 0.324], [0.11 + honk * 0.22, 0.324, gold], [0.15 + honk * 0.24, 0.257, white]], ink, 12, 1)
  }
  if (!rolling) block(s, at(g, [-0.34, roof, 0]), [1.51, 0.112, 1.47], red, 0.088, 1)
  puff(s, at(g, [2.9, 1.13, 0]), [0.057, 0.08 + 0.24 * honk, 0.53], ink, 12)
  puff(s, at(g, [2.944, 1.11 - 0.14 * honk, 0]), [0.026, 0.013 + 0.089 * honk, 0.26], orange, 8)
  // Squeeze the rubber bulb. The trumpet telescopes and the headlights pop out.
  const horn = at(g, [0.72, 1.54, 1.6], 0, 0, 0.22 + 0.32 * honk)
  puff(s, horn, [0.31 - 0.16 * honk, 0.211, 0.2], ink, 10)
  lathe(s, at(horn, [0.06, 0, 0], 0, 0, -tau / 4), [[0, 0.078], [0.4 + honk * 0.32, 0.091],
    [0.67 + honk * 0.32, 0.291], [0.72 + honk * 0.32, 0.3, ink]], gold, 12, 1)
}
