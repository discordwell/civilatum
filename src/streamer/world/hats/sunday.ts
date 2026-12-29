import { along, atIn, box, FLOATS, hex, tube, turned, WORLD } from '../../deadwatch/ending/mesh'
import { at, blue, gold, green, honey, ink, lathe, oak, orange, pink, puff, red, sides, tau, teal, tri, violet,
  wheat, white } from '../../roll/props/kit'
import { cherry, hat, lemon, mint, navy, pos, star } from './millinery'

export const cowboy = hat('cowboy', 0.86, 0.8, s => {
  const brim = s.n
  lathe(s, WORLD, [[0, 0.49, oak], [0.069, 1.09, honey], [0.16, 1.09, wheat], [0.158, 0.49]], oak, 20)
  // Turn up the sides, leaving the long end of the brim over his nose.
  for (let i = brim; i < s.n; i += FLOATS) {
    const z = s.data[i + 2]
    s.data[i + 1] += 0.325 * z ** 4
    s.data[i + 2] *= 0.88
    s.data[i + 5] -= s.data[i + 4] * 1.3 * z ** 3
  }
  lathe(s, WORLD, [[0.11, 0.61, cherry], [0.35, 0.6], [0.75, 0.51, wheat], [0.86, 0.42, honey],
    [0.86, 0.33, oak], [0.78, 0.25, honey], [0.86, 0.1]], honey, 13, 0, 'top')
  const pin = turned([0.45, 0.375, 0.43], 0.81)
  puff(s, pin, [0.188, 0.188, 0.055], oak, 7)
  star(s, at(pin, [0, 0, 0.06]), 0.193, lemon, 5)
})

export const crown = hat('crown', 0.84, 1.4, s => {
  // A plush red cushion between the points takes the next hat.
  lathe(s, WORLD, [[0, 0.56, orange], [0.06, 0.66, gold], [0.24, 0.65, cherry], [0.48, 0.513, red],
    [0.69, 0.4, cherry], [0.74, 0.19, gold], [0.84, 0.12]], gold, 14)
  for (let i = 0; i < 7; i++) {
    const f = turned([0, 0, 0], tau * i / 7)
    const pt = (x: number, y: number, z: number) => atIn(f, [x, y, z])
    const tip = pt(0, 0.757, 0.766)
    for (const k of sides)
      tri(s, pt(k * 0.335, 0.215, 0.598), pt(0, 0.155, 0.653), tip, f.z, k < 0 ? gold : hex(0xffda25))
    puff(s, { ...f, o: tip }, [0.082, 0.083, 0.082], gold, 5, 1, 3)
    const gem = at(f, [0, 0.337, 0.712], 0, -0.18, tau / 8)
    box(s, gem, [0.095, 0.095, 0.038], i % 2 ? teal : cherry, 1)
  }
})

export const top = hat('top', 1.14, 0.65, s => {
  lathe(s, WORLD, [[0, 0.43], [0.045, 0.83, hex(0x4d4367)], [0.14, 0.84], [0.16, 0.537, cherry],
    [0.213, 0.54, red], [0.43, 0.52], [0.97, 0.593], [1.08, 0.632, hex(0x595473)],
    [1.14, 0.603]], navy, 17)
  const buckle = turned([0.29, 0.289, 0.45], 0.57)
  box(s, buckle, [0.162, 0.132, 0.026], gold)
  box(s, at(buckle, [0, 0, 0.03]), [0.092, 0.068, 0.012], navy)
  const satin = turned([0.116, 0.706, 0.544], 0.21, 0.13)
  box(s, satin, [0.043, 0.208, 0.013], hex(0x58577c))
})

export const sombrero = hat('sombrero', 0.98, 1.1, s => {
  const straw = hex(0xffbc48)
  lathe(s, WORLD, [[0, 0.49], [0.115, 1.59, honey], [0.31, 1.98, red], [0.45, 2.04, teal],
    [0.49, 1.97, wheat], [0.21, 1.61], [0.155, 0.55, teal], [0.37, 0.478, red],
    [0.44, 0.452], [0.9, 0.3, wheat], [0.98, 0.18]], straw, 19)
  for (let i = 0; i < 19; i++) {
    const point = (a: number, y: number, r: number) => atIn(turned([0, y, 0], tau * (i + a) / 19), [r, 0, 0])
    tri(s, point(0, 0.28, 1.95), point(1, 0.28, 1.95), point(0.5, 0.11, 1.65), [0, -1, 0], i % 2 ? green : red)
    tri(s, point(0, 0.267, 1.66), point(1, 0.267, 1.66), point(0.5, 0.47, 1.92), WORLD.y, i % 2 ? teal : red)
  }
})

export const viking = hat('viking', 0.83, 1.6, s => {
  const iron = hex(0x4c668b)
  lathe(s, WORLD, [[0, 0.51, navy], [0.052, 0.673, honey], [0.21, 0.679, gold],
    [0.243, 0.631], [0.5, 0.581], [0.706, 0.424], [0.782, 0.22, gold], [0.83, 0.13, gold]], iron, 12)
  for (const k of sides) {
    const horn = along([[0, 0.39, 0.45 * k], [0, 0.33, 0.77 * k], [0, 0.451, 1.03 * k],
      [0, 0.769, 1.19 * k]], u => 0.248 - u * u * 0.235, WORLD.x)
    horn[0].c = honey
    horn[1].c = white
    tube(s, horn, { c: white, segs: 8 })
  }
  for (let i = 0; i < 9; i++) {
    const bolt = at(turned([0, 0.13, 0], i * tau / 9), [0, 0, 0.68])
    puff(s, bolt, [0.055, 0.055, 0.04], white, 5, 0, 2)
  }
})

export const bowler = hat('bowler', 0.738, 0.52, s => {
  lathe(s, WORLD, [[0, 0.44, navy], [0.1, 0.8, teal], [0.173, 0.815], [0.152, 0.566, navy],
    [0.297, 0.565], [0.53, 0.492], [0.68, 0.34], [0.738, 0.145]], hex(0x00936d), 15)
  for (const k of sides) {
    const bow = turned([0.11 + k * 0.153, 0.225, 0.58], 0.19, 0, 0.24 * k)
    puff(s, bow, [0.162, 0.124, 0.065], mint, 8)
  }
  puff(s, pos(0.11, 0.225, 0.64), [0.07, 0.082, 0.069], gold, 7)
})

export const party = hat('party', 1.28, 0.36, s => {
  lathe(s, WORLD, [[0, 0.464, teal], [0.112, 0.51, mint], [0.17, 0.445, violet], [1.11, 0.05]], pink, 14)
  for (let i = 0; i < 16; i++) {
    const f = turned([0, 0.292 + 0.242 * (i % 3), 0], i * tau / 16)
    puff(s, at(f, [0, 0, 0.52 - f.o[1] * 0.418], 0, -0.406), [0.063, 0.071, 0.018],
      [lemon, pink, white][i % 3], 6, 3, 2)
  }
  puff(s, pos(0, 1.108, 0), [0.17, 0.172, 0.17], pink, 9)
})

export const tiny = hat('tiny', 0.354, 0.23, s => {
  lathe(s, WORLD, [[0, 0.2, cherry], [0.055, 0.433], [0.115, 0.373, cherry], [0.179, 0.26],
    [0.282, 0.245], [0.354, 0.158]], pink, 14)
  for (let i = 0; i < 5; i++) {
    const f = turned([0.052, 0.185, 0.257], 0.19, -0.22, tau * i / 5)
    puff(s, at(f, [0, 0.089, 0]), [0.055, 0.081, 0.029], white, 6, 0, 3)
  }
  puff(s, pos(0.061, 0.197, 0.29), [0.06, 0.06, 0.034], gold, 6)
})

export const tinier = hat('tinier', 0.208, 0.12, s => {
  puff(s, pos(0.126, 0.023, 0), [0.179, 0.023, 0.165], red, 10)
  lathe(s, WORLD, [[0, 0.16], [0.085, 0.16], [0.149, 0.11], [0.18, 0.045, gold], [0.208, 0.034]], blue, 10)
  star(s, turned([0.141, 0.095, 0.076], 1.08, -0.48), 0.073, white, 5)
})
