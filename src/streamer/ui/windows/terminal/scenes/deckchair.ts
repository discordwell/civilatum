// Claude off the clock: the pixel Claude in a deck chair, with sunglasses and a drink. Drawn by Codex (2026-12-31) on a grid of 80 by 66 of his own pixels; here he
// also breathes, wiggles a foot and moves his mouth while he says something, all of it by the stream's second, so he stands still while that is paused.
import { INK } from './pixelClaude'
import { box } from './pixels'
import type { Ctx } from './pixels'

export const CHAIR = { w: 80, h: 66 } as const

const PINE = '#428aa0'
const SEAT = '#66ceea'
const WOOD = '#bc7650'
const SUN = '#ffcf8e'

/** `says`: he is saying something. */
export function drawInChair(g: Ctx, sec: number, says: boolean): void {
  const R = (x: number, y: number, w: number, h: number, ink: string): void => box(g, x, y, w, h, ink)
  const diagonal = (x: number, y: number, u: number, v: number, w: number, h: number, ink: string): void => {
    const n = Math.max(Math.abs(u - x), Math.abs(v - y))
    for (let i = 0; i <= n; i++) R(x + ((u - x) * i) / n, y + ((v - y) * i) / n, w, h, ink)
  }
  const frame = (x: number, y: number, u: number, v: number): void => {
    diagonal(x, y, u, v, 3, 4, WOOD)
    diagonal(x, y, u, v, 2, 2, SUN)
  }
  const stripes = (x: number, y: number, h: number, dx: number): void => {
    for (let i = 0; i < h; i++) for (let j = 0; j < 7; j++) R(x + dx * i + j * 6, y + i, 6, 1, j % 2 ? INK.cream : SEAT)
  }
  const up = sec % 3.4 < 1.7 ? 0 : 1 // his chest
  R(4, 62, 65, 2, 'rgba(0,0,0,.4)')
  R(7, 61, 53, 4, 'rgba(0,0,0,.4)')
  frame(4, 4, 33, 55)
  frame(48, 4, 65, 37)
  stripes(7, 4, 37, 0.47)
  R(6, 3, 43, 2, SUN)
  R(8, 5, 42, 1, WOOD)
  stripes(25, 41, 6, 2)
  R(35, 47, 42, 3, PINE)
  R(35, 47, 42, 1, '#afe6e7')
  diagonal(27, 44, 60, 60, 3, 3, WOOD)
  frame(24, 48, 72, 46)
  frame(51, 46, 68, 60)
  frame(68, 46, 52, 60)
  R(9, 60, 25, 2, SUN)
  R(9, 62, 25, 1, WOOD)
  R(55, 38, 15, 3, SUN)
  // Himself.
  for (let r = 0; r < 27; r++) {
    const x = 12 + Math.round(r / 5)
    const trim = r === 0 || r === 26 ? 1 : 0
    const y = 14 + r - (r < 20 ? up : 0)
    R(x + trim, y, 42 - trim * 2, 1 + (r === 19 ? up : 0), r < 3 ? INK.light : r > 22 ? INK.shade : INK.body)
    R(x, y, 3, 1, INK.shade)
  }
  // His sunglasses.
  R(12, 21 - up, 44, 3, '#231b28')
  R(25, 24 - up, 25, 2, '#231b28')
  for (const x of [20, 40]) {
    R(x, 22 - up, 15, 6, '#21192b')
    R(x + 2, 27 - up, 11, 3, '#21192b')
    diagonal(x + 4, 23 - up, x + 1, 26 - up, 2, 1, '#cefbff')
    diagonal(x + 8, 23 - up, x + 4, 27 - up, 1, 1, '#cefbff')
  }
  if (says && sec % 0.36 < 0.2) R(37, 32 - up, 6, 4, '#251417')
  else {
    R(35, 33 - up, 8, 1, '#251417')
    R(42, 32 - up, 2, 1, '#251417')
    R(44, 31 - up, 1, 1, '#251417')
  }
  diagonal(57, 31, 65, 32, 6, 7, INK.shade)
  diagonal(57, 31, 65, 32, 6, 5, INK.body)
  const wiggles = sec % 7 > 5.6 && sec % 0.5 < 0.25 ? 1 : 0
  ;[28, 36, 48, 56].forEach((x, i) => {
    const y = 37 - (i === 3 ? wiggles : 0)
    R(x, y + 1, 7, 6, INK.deep)
    R(x, y, 6, 6, INK.body)
    R(x + 1, y, 6, 4, INK.light)
  })
  frame(11, 37, 34, 60)
  frame(33, 38, 6, 60)
  for (const [x, y] of [[58, 52], [18, 48]] as const) {
    R(x, y, 3, 3, INK.deep)
    R(x, y, 2, 2, INK.cream)
  }
  R(9, 38, 30, 4, WOOD)
  R(9, 38, 30, 2, SUN)
  diagonal(15, 32, 24, 34, 6, 6, INK.shade)
  diagonal(15, 31, 24, 33, 6, 5, INK.body)
  R(24, 32, 8, 7, INK.shade)
  R(24, 32, 8, 5, INK.light)
  // The drink, its straw and its umbrella.
  R(64, 23, 10, 12, '#ecfcff')
  R(65, 26, 8, 9, '#ff895d')
  R(65, 29, 8, 5, '#ffc954')
  diagonal(68, 24, 72, 16, 1, 1, '#fffef2')
  R(72, 16, 4, 1, '#fffef2')
  R(63, 30, 8, 7, INK.shade)
  R(63, 30, 8, 5, INK.light)
  diagonal(66, 22, 62, 10, 1, 1, INK.cream)
  for (let i = 0; i < 6; i++) {
    R(61 - i * 1.5, 8 + i, i * 3 + 3, 1, '#fa5276')
    R(62 - i * 0.5, 8 + i, i + 1, 1, '#ffb7a5')
  }
  R(62, 6, 1, 3, INK.cream)
}
