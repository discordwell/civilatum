import { along, atIn, box, hex, mul, stamp, tube, WORLD, type Frame, type Sink, type V3 }
  from '../../deadwatch/ending/mesh'
import { STUFF } from '../types'
import { at, block, blue, Distant, face, gold, ink, lathe, line, metal, oak, orange, partOf, pink, puff, red, sides,
  tau, teal, tri, violet, wheat, white } from './kit'
import { carWheels } from './road'

const cases: Sink[] = []
export function suitcase(s: Sink, f = WORLD, model = 0) {
  const id = model + (s instanceof Distant ? 3 : 0)
  if (!cases[id]) cases[id] = partOf(m => buildCase(m, model), s instanceof Distant)
  stamp(s, cases[id], f)
}

export function suitcaseSolid(s: Sink, model: number) {
  buildCase(s, model, true)
}

function buildCase(s: Sink, model: number, solid = false) {
  const [w, h, d] = [[0.89, 0.548, 0.366], [0.61, 0.744, 0.32], [0.99, 0.39, 0.41]][model]
  const f = WORLD, body = [red, teal, violet][model], brass = hex(0xd69952), belt = hex(0x522b2f)
  const close = !solid && !(s instanceof Distant)
  block(s, at(f, [0, h, 0]), [w, h, d], body, 0.146, STUFF.rubber)
  for (const side of sides) {
    const x = side * w * 0.605, y = h * 1.36
    box(s, at(f, [x, h, 0]), [0.072, h + 0.013, d + 0.013], belt, STUFF.cloth)
    box(s, at(f, [x, y, d + 0.026]), [0.093, 0.08, 0.026], brass, STUFF.metal)
    box(s, at(f, [0.196 * side, h * 2 + 0.096, 0]), [0.046, 0.106, 0.06], ink, STUFF.gloss)
    if (!close) continue
    const patch = (u: number, v: number, z: number, a: number, b: number, c = wheat, stuff: number = STUFF.cloth) =>
      s.quad([u - a, v - b, z], [u + a, v - b, z], [u + a, v + b, z], [u - a, v + b, z], f.z, c, stuff)
    patch(x, y, d + 0.054, 0.068, 0.055, belt)
    patch(x, y, d + 0.058, 0.011, 0.064, brass, STUFF.metal)
    for (let v = 0.046; v < h * 2; v += 0.057) for (const a of sides)
      patch(x + a * 0.054, v, d + 0.017, 0.005, 0.017)
    // A lock on either side of the handle and piping following the bevel of the lid.
    patch(0.24 * side, 2 * h - 0.194, d + 0.009, 0.052, 0.048, brass, STUFF.metal)
    patch(0.24 * side, 2 * h - 0.19, d + 0.013, 0.01, 0.018, ink)
    const a = w - 0.143, b = h - 0.143, z = side * d
    const rim: V3[] = []
    for (const k of sides) {
      rim.push([a * k, h - b, z], [a * k, h + b, z])
      const l = k * a, t = h + b
      // Corner cap folded back over the diagonal, worn through to the base metal.
      const p = (u: number, v: number, depth: number): V3 => [l + u * k, t + v, z - depth * side]
      const c = k === side ? metal : brass
      const corner = p(0.004, 0.004, -0.008)
      const top = p(0, 0.145, 0.14), end = p(0.145, 0, 0.14)
      tri(s, p(-0.14, 0, -0.008), p(0, -0.14, -0.008), corner, mul(f.z, side), c, STUFF.metal)
      tri(s, corner, top, end, [k * 0.577, 0.577, side * 0.577], c, STUFF.metal)
      tri(s, corner, p(-0.14, 0, -0.008), top, [0, 0.707, side * 0.707], c, STUFF.metal)
      tri(s, corner, p(0, -0.14, -0.008), end, [k * 0.707, 0, side * 0.707], c, STUFF.metal)
      if (k === side) tri(s, p(-0.087, 0, -0.012), p(-0.04, -0.018, -0.012), p(-0.02, -0.063, -0.012),
        mul(f.z, side), hex(0x85563d), STUFF.metal)
      s.quad(p(0, 0.145, 0.14), p(0.145, 0, 0.14), p(0.145, 0, 0.26), p(0, 0.145, 0.26),
        [k * 0.707, 0.707, 0], c, STUFF.metal)
    }
    const path = [rim[0], rim[1], rim[3], rim[2], rim[0]]
    tube(s, along(path, () => 0.014, f.z), { c: mul(body, 0.54), segs: 5, caps: false, stuff: STUFF.gloss })
  }
  box(s, at(f, [0, h * 2 + 0.21, 0]), [0.242, 0.056, 0.066], belt, STUFF.cloth)
  if (solid) {
    box(s, at(f, [0, h * 1.16, d], 0, 0, -0.25), [0.19, 0.127, 0.016], white, STUFF.paper)
    const label = at(f, [0, h * 1.16, d + 0.02], 0, 0, -0.25)
    const p = (x: number, y: number) => atIn(label, [x, y, 0])
    s.quad(p(-0.135, -0.047), p(0.135, -0.047), p(0.135, 0.047), p(-0.135, 0.047), f.z, blue, STUFF.paper)
    return
  }
  // A little holiday in the mountains.
  const label = at(f, [0, h * (model === 1 ? 0.87 : 1.09), d + 0.013], 0, 0, model === 2 ? 0.18 : -0.25)
  const p = (x: number, y: number, z = 0) => atIn(label, [x, y, z])
  s.quad(p(-0.206, -0.121), p(0.206, -0.121), p(0.206, 0.121), p(-0.206, 0.121), f.z, white, STUFF.paper)
  if (!close) return
  s.quad(p(-0.18, -0.09, 0.004), p(0.18, -0.09, 0.004), p(0.18, 0.09, 0.004),
    p(-0.18, 0.09, 0.004), f.z, model === 1 ? orange : blue, STUFF.paper)
  tri(s, p(-0.18, -0.09, 0.008), p(-0.047, 0.087, 0.008), p(0.09, -0.09, 0.008), f.z, white, STUFF.paper)
  tri(s, p(-0.12, -0.09, 0.012), p(0.051, 0.045, 0.012), p(0.18, -0.09, 0.012), f.z, teal, STUFF.paper)
  for (let j = 0; j < 10; j++) {
    const sun = (i: number) => p(0.116 + 0.032 * Math.sin(i * tau / 10), 0.038 + 0.032 * Math.cos(i * tau / 10), 0.009)
    tri(s, p(0.116, 0.038, 0.009), sun(j), sun(j + 1), f.z, gold, STUFF.paper)
  }
}

export function tent(s: Sink, f = WORLD) {
  const point = (x: number, y: number, z: number) => atIn(f, [x, y, z])
  for (const k of sides) {
    const z = 1.63 * k
    const peak = point(0, 2.31, z)
    tri(s, point(-1.87, 0, z), peak, point(1.87, 0, z), f.z, gold, STUFF.cloth)
    face(s, point(0, 2.31, -z), point(0, 2.31, z), point(1.87 * k, 0, z), point(1.87 * k, 0, -z), orange, STUFF.cloth)
    for (const sign of sides)
      line(s, f, [-1.846 * sign, 0, z + k * 0.015], [0.236 * sign, 2.61, z + k * 0.015], 0.058, white, 4, STUFF.metal)
    tri(s, point(0, 1.74, 1.65), point(k * 1.04, 0, 1.65), point(k * 1.48, 0.22, 1.92), f.z, teal, STUFF.cloth)
  }
  tri(s, point(-1.06, 0, 1.642), point(0, 1.74, 1.642), point(1.06, 0, 1.642), f.z, ink, STUFF.cloth)
  box(s, at(f, [0, 0.057, 0]), [1.9, 0.057, 1.66], teal, STUFF.cloth)
}

export function deckChair(s: Sink, f = WORLD, model = 0) {
  for (const side of sides) {
    const z = side * 0.667
    line(s, f, [-0.96, 2.19, z], [0.83, 0.022, z], 0.066, oak, 5, STUFF.wood)
    line(s, f, [-0.91, 0.03, z], [0.936, 1.06, z], 0.067, wheat, 5, STUFF.wood)
    line(s, f, [0.12, 0.897, z], [0.51, 0.296, z], 0.042, ink, 4, STUFF.metal)
  }
  for (let j = 0; j < 7; j++) {
    const stripe = j % 2 ? white : [red, blue][model]
    const a = (j - 3.5) * 0.19, b = a + 0.19
    const p = (x: number, y: number, z: number) => atIn(f, [x, y, z])
    face(s, p(-0.91, 2.14, b), p(-0.21, 0.79, b), p(-0.21, 0.79, a), p(-0.91, 2.14, a), stripe, STUFF.cloth)
    face(s, p(-0.21, 0.79, b), p(0.93, 1.06, b), p(0.93, 1.06, a), p(-0.21, 0.79, a), stripe, STUFF.cloth)
  }
}

const pads: Sink[] = []
export function mattress(s: Sink, f = WORLD, squash = 0) {
  const id = +(s instanceof Distant)
  if (!pads[id]) pads[id] = partOf(pad, !!id)
  stamp(s, pads[id], f, [1 + squash * 0.21 / 2.11, 1 - squash * 0.336 / 0.54, 1 + squash * 0.14 / 1.41])
}

export function mattressSolid(s: Sink) {
  pad(s, true)
}

function pad(s: Sink, solid = false) {
  const h = 0.54, w = 2.11, d = 1.41
  const g = at(WORLD, [0, h, 0])
  block(s, g, [w, h, d], hex(0xffe0c4), h * 0.61, STUFF.gloss)
  for (const sign of sides) {
    block(s, at(g, [0, sign * h * 0.67, 0]), [w, 0.05, d], pink, solid ? 0.08 : 0.04, STUFF.gloss)
    if (s instanceof Distant) continue
    for (const x of [-1.42, -0.48, 0.48, 1.42]) {
      const tuft = at(g, [x, solid ? h : h + 0.003, sign * 0.56])
      lathe(s, tuft, [[0, solid ? 0.128 : 0.104], [0.03, 0.087]], pink, 8, STUFF.gloss, 'top')
      if (!solid)
        lathe(s, tuft, [[0, 0.104, hex(0xdb9f8d)], [0.035, 0.19], [0, 0.37]],
          hex(0xffdbc0), 9, STUFF.gloss, 'none')
    }
    box(s, at(g, [0, 0, d * sign]), [0.355, 0.09, 0.052], pink, STUFF.cloth)
    if (!solid) for (let i = -16; i <= 16; i++) {
      const p = (x: number, y: number): V3 => [i * 0.12 + x, 0.902 + y, sign * (d + 0.006)]
      s.quad(p(-0.04, 0), p(0.04, 0), p(0.04, 0.016), p(-0.04, 0.016), [0, 0, sign], white, STUFF.cloth)
    }
  }
  if (s instanceof Distant) return
  block(s, at(g, [w, 0, 0.68], 0, 0, -0.23), [0.31, 0.02, 0.2], white, solid ? 0.08 : 0.01, STUFF.paper)
  for (let i = 0; i < 3; i++) box(s, at(g, [w + 0.12 + i * 0.05, -0.004 - i * 0.012, 0.68]),
    [0.014, 0.011, 0.12], ink, STUFF.paper)
}

// The steering wheel goes with the dog. Both live in the far half of the cabin.
const fur = hex(0xcb682a)
export function driver(s: Sink, f = WORLD) {
  puff(s, at(f, [0, 0.56, 0]), [0.52, 0.657, 0.46], fur, 10)
  lathe(s, at(f, [0, 0.793, 0]), [[0, 0.484], [0.171, 0.45]], red, 10)
  for (const side of sides) {
    line(s, f, [0.21, 0.64, side * 0.36], [1.072, 0.694, side * 0.423], 0.13, fur)
    puff(s, at(f, [1.072, 0.694, side * 0.423]), [0.173, 0.142, 0.145], white)
  }
  steers(s, f)
}

/** The wheel he holds on to. */
export function steers(s: Sink, f = WORLD) {
  const steering = at(f, [1.023, 0.55, 0], 0, 0, -2.29)
  lathe(s, steering, [[-0.056, 0.52], [0.056, 0.52], [0.056, 0.416], [-0.056, 0.416]], ink, 14, 0, 'loop')
  box(s, steering, [0.061, 0.06, 0.46], ink)
  box(s, at(steering, [-0.26, 0, 0]), [0.238, 0.06, 0.056], ink)
  lathe(s, steering, [[-0.11, 0.155], [0.15, 0.155], [0.8, 0.085]], ink, 8)
}

export function dogHead(s: Sink, head = WORLD) {
  puff(s, head, [0.642, 0.619, 0.67], fur, 14)
  for (const side of sides) {
    puff(s, at(head, [-0.25, -0.08, side * 0.59], 0, -side * 0.28, -0.29),
      [0.263, 0.566, 0.195], oak, 10)
    const eye = at(head, [0.53, 0.115, side * 0.304], -0.61 * side)
    puff(s, eye, [0.068, 0.128, 0.084], ink)
    puff(s, at(eye, [0.057, 0.051, 0.01]), [0.02, 0.03, 0.028], white, 5, 3)
    puff(s, at(head, [0.565, -0.171, side * 0.145]), [0.324, 0.224, 0.234], white)
  }
  puff(s, at(head, [0.731, -0.355, 0]), [0.135, 0.212, 0.14], pink)
  puff(s, at(head, [0.858, -0.04, 0]), [0.139, 0.13, 0.21], ink, 10, 1)
}

export function dog(s: Sink, f = WORLD, look = 0) {
  driver(s, f)
  dogHead(s, at(f, [0.1, 1.4, 0], -0.47 - 2.03 * look, 0.32 * look))
}

export const skin = hex(0xffb483)
const silver = hex(0xcfd5f1)
/** She looks along +z. */
export function grandmaHead(s: Sink, head: Frame) {
  puff(s, at(head, [0, 0.16, -0.13]), [0.774, 0.719, 0.692], silver, 12)
  puff(s, at(head, [0, 0.886, -0.32]), [0.388, 0.37, 0.39], silver, 10)
  lathe(s, at(head, [0, 0.745, -0.32]), [[0, 0.39], [0.105, 0.39]], pink, 10)
  puff(s, head, [0.686, 0.672, 0.666], skin, 14)
  for (const side of sides) {
    puff(s, at(head, [0.36 * side, 0.54, 0.318], 0, 0, -side * 0.47), [0.424, 0.215, 0.29], silver, 10)
    puff(s, at(head, [0.64 * side, -0.18, 0.01]), [0.123, 0.161, 0.106], skin)
    puff(s, at(head, [0.684 * side, -0.32, 0.068]), [0.083, 0.125, 0.085], gold, 6, 1)
    const eye = at(head, [0.302 * side, 0, 0.605], 0.36 * side)
    lathe(s, at(eye, [0, 0, 0.041], 0, tau / 4),
      [[-0.05, 0.277], [0.056, 0.277], [0.056, 0.213], [-0.05, 0.213]], ink, 14, 0, 'loop')
    puff(s, eye, [0.076, 0.112, 0.072], ink)
    puff(s, at(eye, [side * 0.092, -0.238, -0.084]), [0.154, 0.093, 0.058], pink)
  }
  puff(s, at(head, [0, -0.107, 0.659]), [0.145, 0.124, 0.138], skin)
  puff(s, at(head, [0, -0.331, 0.561]), [0.181, 0.114, 0.064], ink)
  puff(s, at(head, [0, -0.291, 0.59]), [0.15, 0.055, 0.047], white)
}

// Seat 0.9 above f.o. Knees hang over the roof edge. To throw, both hands go from a low scoop to over her head.
export function grandma(s: Sink, f = WORLD, wave = 0.65, lift = 0, toss = 0) {
  const g = at(f, [0, 0.9, 0], 0.25)
  const body = at(g, [0, 0.25, 0], 0, 0.16 - 0.47 * toss - 0.18 * lift)
  lathe(s, body, [[-0.23, 0.56, pink], [-0.12, 0.62], [0.72, 0.453], [0.91, 0.265]], violet)
  const head = at(body, [0, 1.55, 0.03], 0, -0.08, 0.094)
  grandmaHead(s, head)
  for (const side of sides) {
    const arm = at(body, [side * 0.36, 0.655, 0], 0, 0.37 + 0.81 * Math.sin(toss * Math.PI),
      -side * ((side < 0 ? 2.34 - 1.87 * wave : 2.48) * (1 - toss) + 0.31 * toss))
    puff(s, at(arm, [0, 0.252, 0]), [0.205, 0.41, 0.198], violet)
    const reach = 1.06 + 0.57 * toss
    line(s, arm, [0, 0.38, 0], [0, reach - 0.08, 0.29], 0.125, skin)
    puff(s, at(arm, [0, reach, 0.32]), [0.188, 0.26, 0.138], skin)
    puff(s, at(arm, [-0.156 * side, reach - 0.03, 0.38]), [0.079, 0.114, 0.095], skin, 6)
    const knee = at(g, [side * 0.271, 0.137, 0.5], side * 0.14, -lift * 2)
    line(s, knee, [0, 0, 0], [0, -0.804, 0], 0.125, white)
    for (const y of [-0.28, -0.47]) lathe(s, knee, [[y, 0.13], [y + 0.1, 0.13]], pink, 8, 0, 'none')
    puff(s, at(knee, [0, -0.85, 0.1]), [0.198, 0.159, 0.346], red, 8, 1)
  }
  for (let j = -3; j <= 3; j++)
    puff(s, at(body, [j * 0.117, 0.635 + j * j * 0.022, 0.468 - j * j * 0.029]), [0.085, 0.085, 0.085], white, 6)
}

// The bonnet and cushions meet at 1.85. Open on the camera side. The raised roof clears a standing rider.
export function stationWagon(s: Sink, f = WORLD, rolling = 0) {
  carWheels(s, f, 2.64, 1.655)
  estateBody(s, f, rolling)
  cabin(s, f, rolling)
}

export function estateBody(s: Sink, f = WORLD, rolling = 0) {
  block(s, at(f, [0, 0.98, 0]), [3.86, 0.57, 1.766], teal, 0.178, STUFF.gloss)
  if (!rolling) block(s, at(f, [2.905, 1.55, 0]), [0.94, 0.3, 1.755], teal, 0.12, STUFF.gloss)
  for (const k of sides) {
    block(s, at(f, [3.83 * k, 0.722, 0]), [0.17, 0.148, 1.82], white, 0.08, STUFF.metal)
    box(s, at(f, [0, 1.162, 1.777 * k]), [3.704, 0.22, 0.025], oak, STUFF.wood)
    for (const y of [0.956, 1.325]) box(s, at(f, [0, y, 1.8 * k]), [3.71, 0.036, 0.02], wheat, STUFF.wood)
    // The lower sill and the wood trim catch the edges of passing luggage.
    if (!(s instanceof Distant)) {
      const p = (x: number, y: number, z: number) => atIn(f, [k * x, y, k * z])
      const n = mul(f.z, k)
      for (let i = 0; i < 6; i++) {
        const x = (i % 3) * 0.14 - (i < 3 ? 1.85 : 0.12), y = 0.73 + (i % 3) * 0.061
        tri(s, p(x, y, 1.773), p(x + 1.28 - i * 0.09, y + 0.034, 1.773),
          p(x + 0.22, y + 0.041, 1.773), n, i % 2 ? metal : white, STUFF.metal)
      }
      tri(s, p(-1.89, 1.17, 1.809), p(-0.24, 1.04, 1.809), p(-1.58, 1.18, 1.809), n, wheat, STUFF.wood)
    }
    box(s, at(f, [-3.842, 1.163, k * 1.437]), [0.06, 0.242, 0.15], red, STUFF.gloss)
    lathe(s, at(f, [3.81, 1.346, k * 1.33], 0, 0, -tau / 4), [[0, 0.276], [0.09, 0.276, white]], gold, 12, STUFF.glass)
  }
  box(s, at(f, [3.843, 1.3, 0]), [0.026, 0.21, 0.84], ink, STUFF.rubber)
  for (const y of [1.212, 1.392]) box(s, at(f, [3.892, y, 0]), [0.038, 0.031, 0.78], metal, STUFF.metal)
}

function cabin(s: Sink, f: Frame, rolling: number) {
  // The rolling version needs the full width between the seat backs and the open side.
  const extra = rolling ? 0.8 : 0
  const wall = at(f, [0, 0, -extra])
  if (rolling) box(s, at(f, [-0.32, 1.36, -2.06]), [3.51, 0.141, 0.48], teal, STUFF.gloss)
  box(s, at(wall, [-0.891, 2.28, -1.681]), [2.91, 0.86, 0.09], teal, STUFF.gloss)
  box(s, at(wall, [-0.995, 4.396, -1.717]), [2.7, 1.26, 0.042], hex(0x86cce7), STUFF.glass)
  for (const x of [-3.72, -1.6, 0.3, 1.78]) box(s, at(wall, [x, 3.622, -1.654]), [0.112, 2.11, 0.111], teal, STUFF.gloss)
  // Leave the near side of the windscreen out, too. The far pillar runs down into the long bonnet.
  line(s, wall, [1.79, 5.71, -1.64], [3.09, 1.79, -1.64], 0.118, teal, 8, STUFF.gloss)
  tri(s, atIn(wall, [1.78, 5.65, -1.68]), atIn(wall, [1.78, 1.8, -1.68]),
    atIn(wall, [3.08, 1.8, -1.68]), f.z, hex(0x86cce7), STUFF.glass)
  for (const x of [-2.89, -0.985, 0.866]) {
    for (const d of [0, 0.326])
      box(s, at(wall, [x + d, 4.396, -1.665], 0, 0, -0.371),
        [d ? 0.052 : 0.151, 1.291, 0.009], hex(0xbbf1ff), STUFF.glass)
  }
  for (const x of rolling ? [-2.85, -0.94] : [-2.85, -0.94, 0.988]) {
    if (!rolling) block(s, at(wall, [x, 1.684, 0]), [0.864, 0.166, 1.54], orange, 0.117, STUFF.cloth)
    block(s, at(wall, [x - 0.794, 2.348, rolling ? -1.37 : -1.02], 0, 0, 0.162),
      [0.211, 0.756, rolling ? 0.29 : 0.603], red, 0.08, STUFF.cloth)
    block(s, at(wall, [x - 0.9, 3.208, rolling ? -1.37 : -1.02]), [0.198, 0.234, rolling ? 0.24 : 0.465], orange, 0.08, STUFF.cloth)
  }
  const roof = at(f, [0, 0, -extra / 2])
  block(s, at(roof, [-1, 5.816, -0.45]), [3.006, 0.166, 1.458 + extra / 2], white, 0.116, STUFF.gloss)
  // A block, too: bent round the mountain, a box would split along the other diagonal and come up through the white.
  block(s, at(roof, [-1, 5.7, -0.463]), [2.97, 0.068, 1.473 + extra / 2], teal, 0, STUFF.gloss)
  // The remnants of the roof rack.
  for (const z of [-1.64, -0.126]) {
    for (const x of [-3.31, 1.32]) line(s, f, [x, 5.93, z], [x, 6.23, z], 0.074, ink, 6, STUFF.metal)
    line(s, f, [-3.42, 6.23, z], [1.46, 6.23, z], 0.065, metal, 6, STUFF.metal)
  }
  // Rear hatch propped open, with the little wiper still on it.
  const hatch = at(roof, [-3.94, 5.691, -0.38], 0, 0, -0.264)
  block(s, at(hatch, [-1.227, 0, 0]), [1.29, 0.103, 1.39 + extra / 2], teal, 0.08, STUFF.gloss)
  box(s, at(hatch, [-1.171, 0.1, 0]), [0.874, 0.022, 1.216], hex(0x5889b3), STUFF.glass)
  box(s, at(hatch, [-1.697, 0.144, 0], 0.3), [0.057, 0.024, 0.863], ink, STUFF.rubber)
  line(s, wall, [-3.747, 4.1, -1.64], [-5.83, 6.17, -1.64], 0.067, metal, 6, STUFF.metal)
}

// Mount the two actors separately so a wave doesn't rebuild the car.
export const driverSeat = (f: Frame) => at(f, [1.089, 1.85, -0.9])
export const roofSeat = (f: Frame) => at(f, [-1.345, 5.082, 0.94])
