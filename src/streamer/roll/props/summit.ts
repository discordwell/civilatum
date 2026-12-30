import { atIn, box, hex, mix3, WORLD, type Frame, type Sink } from '../../deadwatch/ending/mesh'
import { STUFF } from '../types'
import { at, block, gold, green, ink, lathe, sides, tau, tyreBlack, white } from './kit'

const forest = hex(0x095953)
const mint = hex(0x89ffb2)

export function greenPad(s: Sink, f = WORLD) {
  block(s, at(f, [0, 0.22, 0]), [3.22, 0.22, 2.97], forest, 0.156, STUFF.gloss)
  block(s, at(f, [0, 0.51, 0]), [3.26, 0.142, 3.01], green, 0.114, STUFF.gloss)
  for (const side of sides) {
    for (const z of sides) {
      lathe(s, at(f, [2.822 * side, 0.652, 2.57 * z]), [[0, 0.184], [0.063, 0.161]], forest, 10, STUFF.metal)
      box(s, at(f, [2.822 * side, 0.72, 2.57 * z], z * side * 0.71), [0.112, 0.008, 0.027], mint, STUFF.metal)
    }
    for (const x of [-2.88, 2.88]) for (const sign of sides)
      box(s, at(f, [x, 0.66, 0.29 * sign], sign * Math.sign(x) * 0.58), [0.097, 0.014, 0.387], white, STUFF.gloss)
  }
}

// P U B L I S H in broad strokes. Stretched along z so it's readable from the shallow riding camera.
function publish(s: Sink, f: Frame) {
  const bar = (x: number, z: number, w: number, h: number) => {
    const p = (u: number, v: number) => atIn(f, [(x + u * w) * 0.905, 0, (z + v * h) * 2.02])
    s.quad(p(-1, -1), p(-1, 1), p(1, 1), p(1, -1), f.y, ink, STUFF.flat)
  }
  for (const [i, strokes] of ['abfge', 'cdefb', 'abcdefg', 'def', 'i', 'afgcd', 'bcefg'].entries()) {
    const x = [-1.68, -1.09, -0.5, 0.09, 0.509, 0.944, 1.54][i]
    const vertical = (z: number, side: number) => bar(x + side * 0.161, z, 0.066, 0.189)
    if (strokes.includes('i')) bar(x, 0, 0.066, 0.36)
    if (strokes.includes('a')) bar(x, -0.294, 0.196, 0.066)
    if (strokes.includes('b')) vertical(-0.17, 1)
    if (strokes.includes('c')) vertical(0.17, 1)
    if (strokes.includes('d')) bar(x, 0.294, 0.216, 0.066)
    if (strokes.includes('e')) vertical(0.17, -1)
    if (strokes.includes('f')) vertical(-0.17, -1)
    if (strokes.includes('g')) bar(x, 0, 0.211, 0.063)
  }
}

// The collar stays put. On the downstroke the runway lights come on all the way around it.
export function publishButton(s: Sink, f = WORLD, lit = 1, pressed = 0) {
  const light = mix3(hex(0x78839a), hex(0xbbff44), lit)
  const cap = mix3(hex(0x91a0b3), hex(0x24ef63), lit)
  const top = 1.08 - 0.57 * pressed
  lathe(s, f, [[0, 2.59], [0.17, 2.67], [0.32, 2.56, gold], [0.39, 2.45, ink],
    [0.39, 2.24], [0.09, 2.24]], tyreBlack, 48, STUFF.metal, 'loop')
  lathe(s, f, [[0, 2.14], [top - 0.195, 2.14, cap], [top - 0.061, 2.106, light],
    [top, 2.03, cap]], mix3(tyreBlack, forest, lit), 48, STUFF.gloss, 'top')
  lathe(s, f, [[top + 0.003, 2], [top + 0.003, 1.93]], light, 48, STUFF.flat, 'none')
  for (let i = 0; i < 24; i++) {
    const ring = at(f, [0, 0, 0], tau * i / 24)
    box(s, at(ring, [0, 0.39, 2.346]), [0.189, 0.019, 0.061], i % 2 && pressed < 0.5 ? forest : light, STUFF.flat)
  }
  publish(s, at(f, [0.07, top + 0.009, 0]))
}

export function summit(s: Sink, f = WORLD, lit = 1, pressed = 0) {
  greenPad(s, f)
  publishButton(s, at(f, [0, 0.652, 0]), lit, pressed)
}
