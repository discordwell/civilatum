import { along, atIn, box, hex, mix3, tube, WORLD, type Sink } from '../../deadwatch/ending/mesh'
import { STUFF } from '../types'
import { at, face, gold, ink, line, orange, puff, red, sides, tau, tri, white } from './kit'

export function cloud(s: Sink, f = WORLD, flash = 0) {
  const storm = mix3(hex(0x686299), hex(0xffedab), flash)
  const eye = mix3(white, hex(0xff550c), flash)
  const g = at(f, [0, 1.16, 0], 0, 0, -0.08 * flash)
  for (const sign of sides) {
    puff(s, at(g, [1.94 * sign, -0.18, 0]), [1.14, 0.95, 1.06], storm, 14)
    puff(s, at(g, [1.205 * sign, 0.37 + 0.21 * sign, -0.09]), [1.07, 1.08, 1.08], storm, 14)
  }
  puff(s, at(g, [-0.24, 0.64, 0]), [1.29, 1.49, 1.21], storm, 16)
  puff(s, g, [2.36, 1.155, 1.46], storm, 16)
  for (const sign of sides) {
    const socket = at(g, [0.79 * sign, 0.05, 1.35], sign * 0.23)
    puff(s, socket, [0.45, 0.46, 0.18], eye, 12, 3)
    puff(s, at(socket, [-0.124 * sign, -0.105, 0.14]), [0.177, 0.222, 0.1], ink)
    const brow = at(socket, [0, 0.315, 0.15], 0, 0, sign * (0.38 + flash * 0.34))
    box(s, brow, [0.678, 0.159, 0.128], ink)
    line(s, g, [0, -0.36, 1.45], [0.38 * sign, -0.581, 1.39], 0.088, ink)
    // Fold the bolt into a point at rest so both poses have the same vertices.
    const bolt = at(g, [1.66 * sign, -0.87, 0.31], 0, 0, sign * 0.38)
    const p = (x: number, y: number) => atIn(bolt, [x * sign * flash, y * flash, 0])
    s.quad(p(-0.24, 0), p(0.26, 0), p(0.47, -1.15), p(-0.22, -0.96), f.z, gold, 3)
    tri(s, p(-0.51, -0.68), p(0.47, -1.15), p(0.54, -2.35), f.z, gold, 3)
  }
}

// A concertina of eight scalloped gores. Its height stays put while the tips sweep up.
export function umbrella(s: Sink, f = WORLD, open = 1) {
  const hook = Array.from({ length: 12 }, (_, j) => {
    const a = tau * j / 22
    return atIn(f, [0.36 * Math.cos(a) - 0.36, 0.514 - 0.36 * Math.sin(a), 0])
  })
  tube(s, along(hook, () => 0.137, f.z), { c: red, stuff: STUFF.gloss, segs: 8 })
  puff(s, at(f, [-0.72, 0.52, 0]), [0.15, 0.15, 0.15], red, 8, STUFF.gloss)
  line(s, f, [0, 0.46, 0], [0, 3.53, 0], 0.078, ink, 8, STUFF.metal)
  puff(s, at(f, [0, 3.55, 0]), [0.137, 0.154, 0.137], red, 8, STUFF.gloss)
  const point = (i: number, j: number) => {
    const a = i * tau / 32, u = j / 5, fold = Math.abs(Math.sin(i * tau / 8))
    const r = u * (0.29 + open * 2.14 + (1 - open) * 0.164 * fold)
    const y = 3.41 - u * (2.36 - 1.72 * open) - u * u * open * (0.81 - fold * 0.346)
    return atIn(f, [Math.cos(a) * r, y, Math.sin(a) * r])
  }
  for (let i = 0; i < 32; i++) {
    const c = i % 8 < 4 ? red : gold
    tri(s, point(0, 0), point(i, 1), point(i + 1, 1), f.y, c, STUFF.cloth)
    for (let j = 1; j < 5; j++)
      face(s, point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1), c, STUFF.cloth)
    if (!(i % 4)) {
      const tip = point(i, 5)
      puff(s, { ...f, o: tip }, [0.091, 0.101, 0.091], orange, 6, STUFF.gloss)
      tube(s, along([atIn(f, [0, 1.67 + open * 0.82, 0]), point(i, 3), tip], () => 0.032,
        i % 8 === 0 ? f.z : f.x), { c: ink, segs: 5, stuff: STUFF.metal })
    }
  }
}
