import { box, hex, mul, turned, type Sink } from '../../deadwatch/ending/mesh'
import { at, block, Distant, gold, honey, ink, lathe, puff, red, tyreBlack, wheat, white } from '../../roll/props/kit'
import { roadside } from '../../roll/props/road'
import { barrel } from '../../roll/props/trail'
import { STUFF, type LooseKind } from '../types'

// What can be knocked about, for whoever builds a place: site.loose(CARTON, x, z). A thing's middle is at the origin.

const low = (y: number) => turned([0, -y, 0], 0)
const card = hex(0xd79a5f), tape = hex(0xf0d9a4)

export const CONE: LooseKind = { id: 'cone', shape: 'post', half: [0.5, 0.69, 0.5],
  mass: 0.09, bounce: 0.35, noise: 'cone', back: 25, pointed: true, draw: (s) => roadside(s, low(0.69)) }

/** A light one, taped shut. They stack. */
export const CARTON: LooseKind = {
  id: 'carton', shape: 'box', half: [0.8, 0.62, 0.8], mass: 0.1, bounce: 0.12, noise: 'card', back: 25,
  draw(s) {
    const f = turned([0, 0, 0], 0)
    block(s, f, [0.79, 0.61, 0.79], card, 0.03)
    for (const y of [-1, 1]) box(s, at(f, [0, 0.612 * y, 0]), [0.8, 0.006, 0.11], tape)
    for (const x of [-1, 1]) box(s, at(f, [0.795 * x, 0.44, 0]), [0.006, 0.18, 0.11], tape)
    for (const z of [-1, 1]) {
      box(s, at(f, [-0.34, -0.12, 0.795 * z]), [0.24, 0.19, 0.006], white)
      box(s, at(f, [0.36, -0.02, 0.795 * z]), [0.045, 0.24, 0.006], ink)
      box(s, at(f, [0.36, 0.19, 0.795 * z], 0, 0, Math.PI / 4), [0.1, 0.1, 0.0055], ink)
    }
  },
}

/** As tall as he is. */
export const PIN: LooseKind = {
  id: 'pin', shape: 'post', half: [0.44, 1.3, 0.44], mass: 0.16, bounce: 0.35, noise: 'pin', back: 25,
  draw: (s) => lathe(s, low(1.3), [[0, 0.24], [0.1, 0.33], [0.62, 0.46], [1.02, 0.42], [1.5, 0.21, red], [1.6, 0.185, white], [1.7, 0.18, red], [1.8, 0.19], [2.1, 0.28],
    [2.36, 0.27], [2.54, 0.17], [2.6, 0.06]], white, s instanceof Distant ? 14 : 28, 1),
}
export const BARREL: LooseKind = { id: 'barrel', shape: 'post', half: [0.86, 0.96, 0.86], mass: 0.45, bounce: 0.2, noise: 'barrel', back: 25, draw: (s) => barrel(s, low(0.96)) }
export const TYRE: LooseKind = {
  id: 'tyre', shape: 'post', half: [0.94, 0.31, 0.94], mass: 0.22, bounce: 0.6, noise: 'tyre', back: 25,
  draw: (s) => lathe(s, low(0.31), [[0, 0.9], [0.31, 0.96], [0.62, 0.88, hex(0x41435a)], [0.62, 0.48], [0, 0.48]],
    tyreBlack, s instanceof Distant ? 16 : 32, STUFF.rubber, 'loop'),
}

function beachBall(s: Sink) {
  const f = turned([0, 0, 0], 0)
  puff(s, f, [1.1, 1.1, 1.1], white, 14, 1)
  for (let i = 0; i < 3; i++) for (const y of [-1, 1])
    puff(s, at(f, [0, 0.02 * y, 0], (i * Math.PI) / 3, 0.0, 0), [1.108, 1.1, 0.34], [red, gold, hex(0x2374de)][i], 12, 1)
  puff(s, at(f, [0, 0, 0]), [0.26, 1.125, 0.26], wheat, 10, 1)
}
/** Nearly nothing in it. */
export const BALL: LooseKind = { id: 'ball', shape: 'ball', half: [1.1, 1.1, 1.1], mass: 0.05, bounce: 0.72, noise: 'ball', back: 25, draw: beachBall }

export const crate = (s: Sink) => {
  const f = turned([0, 0, 0], 0)
  block(s, f, [0.9, 0.9, 0.9], honey, 0.05)
  for (const z of [-1, 1]) box(s, at(f, [0, 0, 0.9 * z], 0, 0, 0.78), [1.05, 0.13, 0.03], mul(honey, 0.8))
}
