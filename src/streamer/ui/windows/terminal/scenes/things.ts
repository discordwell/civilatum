// What Claude has made, as a small picture to lift over his head: one for each feature of the ladder. Each is drawn in
// THING.w x THING.h pixels, standing on their lower edge, and moves a little with the second.
import { box, outBack, puff, span } from './pixels'
import type { Ctx } from './pixels'

export const THING = { w: 30, h: 24 } as const

const INK = '#1d1210'
const CREAM = '#fff1d6'
const PAPER = '#f4f7f6'
const WOOD = '#a9713f'
const WOOD_DARK = '#6b4426'
const RED = '#e5484d'
const RED_DARK = '#a32c36'
const ORANGE = '#f08a3c'
const YELLOW = '#ffd35c'
const YELLOW_DARK = '#c98f22'
const CHEESE = '#ffc93f'
const CHEESE_LIGHT = '#ffe37e'
const CHEESE_DARK = '#d9952a'
const GREEN = '#54c06a'
const BLUE = '#4aa8ff'
const STEEL = '#c9d2dc'
const STEEL_DARK = '#6d7886'
const FUR = '#b9c0c8'
const FUR_DARK = '#8a939e'
const PINK = '#ff9fc0'
const SKIN = '#f3c19a'

type Draw = (g: Ctx, t: number) => void

const disc = (g: Ctx, x: number, y: number, r: number, ink: string): void => puff(g, x, y, r, ink, 1)

/** A tyre and its hub, with one bright spot that goes round. */
function wheel(g: Ctx, x: number, y: number, r: number, t: number, tyre: string, hub: string): void {
  disc(g, x, y, r, tyre)
  disc(g, x, y, r - 2, hub)
  box(g, x + Math.cos(t * 5) * (r - 1) - 0.5, y + Math.sin(t * 5) * (r - 1) - 0.5, 1, 1, PAPER)
}

/** A row of rows: each [x, y, w, h, ink]. */
const boxes = (g: Ctx, list: readonly (readonly [number, number, number, number, string])[]): void => {
  for (const [x, y, w, h, ink] of list) box(g, x, y, w, h, ink)
}

function mouse(g: Ctx, x: number, y: number): void {
  // Two ears, a head with a nose, a tail.
  disc(g, x - 5, y - 11, 3.6, FUR)
  disc(g, x - 5, y - 11, 1.8, PINK)
  disc(g, x + 5, y - 11, 3.6, FUR)
  disc(g, x + 5, y - 11, 1.8, PINK)
  boxes(g, [
    [x - 6, y - 10, 12, 10, FUR],
    [x - 7, y - 8, 14, 7, FUR],
    [x - 6, y - 2, 12, 2, FUR_DARK],
    [x - 4, y - 7, 2, 3, INK],
    [x + 2, y - 7, 2, 3, INK],
    [x - 1, y - 4, 2, 2, PINK],
  ])
}

export const THINGS: Record<string, Draw> = {
  wagon: (g, t) => {
    for (let i = 0; i < 20; i++) {
      const lift = Math.round(Math.sin((i / 19) * Math.PI) * 2)
      box(g, 5 + i, 3 - lift, 1, 11 + lift, i % 5 === 0 ? '#d9c7a4' : CREAM)
    }
    boxes(g, [[4, 13, 22, 2, WOOD], [5, 15, 20, 3, WOOD_DARK], [25, 14, 5, 1, WOOD_DARK]])
    wheel(g, 9, 19, 4.6, t, INK, YELLOW_DARK)
    wheel(g, 21, 19, 4.6, t, INK, YELLOW_DARK)
  },
  // (Claude's own line) '1 box, grey, as is tradition', with wheels now.
  car: (g, t) => {
    boxes(g, [
      [8, 4, 14, 7, STEEL], [8, 4, 14, 1, PAPER], [10, 6, 5, 5, BLUE], [16, 6, 5, 5, BLUE],
      [2, 10, 26, 8, STEEL], [2, 10, 26, 1, PAPER], [2, 16, 26, 2, STEEL_DARK], [26, 12, 2, 2, YELLOW], [2, 12, 2, 2, RED],
    ])
    wheel(g, 8, 19, 4, t, INK, STEEL)
    wheel(g, 22, 19, 4, t, INK, STEEL)
  },
  track: (g) => {
    boxes(g, [[3, 4, 3, 20, STEEL], [24, 4, 3, 20, STEEL], [5, 4, 1, 20, STEEL_DARK], [26, 4, 1, 20, STEEL_DARK]])
    for (let y = 0; y < 3; y++) for (let x = 0; x < 9; x++) box(g, 2 + x * 3 - (x > 7 ? 1 : 0), 1 + y * 3, 3, 3, (x + y) % 2 ? PAPER : INK)
  },
  ramps: (g) => {
    for (let i = 0; i < 26; i++) box(g, 2 + i, 23 - Math.round((i / 25) ** 1.6 * 18), 1, Math.round((i / 25) ** 1.6 * 18) + 1, i % 8 < 2 ? '#c96a22' : ORANGE)
    box(g, 26, 5, 2, 19, '#c96a22')
    // Up, and then away.
    boxes(g, [
      [17, 6, 5, 1, PAPER], [18, 5, 4, 1, PAPER], [19, 4, 3, 1, PAPER], [14, 9, 2, 1, PAPER], [15, 8, 2, 1, PAPER],
      [16, 7, 2, 1, PAPER], [21, 3, 1, 4, PAPER],
    ])
  },
  tricks: (g, t) => {
    // The box again, upside down, on purpose.
    wheel(g, 10, 5, 3.4, t * 3, INK, STEEL)
    wheel(g, 21, 5, 3.4, t * 3, INK, STEEL)
    boxes(g, [
      [5, 6, 21, 6, RED], [5, 6, 21, 1, RED_DARK], [10, 12, 11, 5, RED], [11, 12, 4, 4, BLUE], [16, 12, 4, 4, BLUE],
      [10, 16, 11, 1, '#ff8a86'],
    ])
    for (const [x, y, w] of [[1, 19, 7], [11, 21, 9], [23, 19, 6]] as const) box(g, x, y, w, 1, PAPER)
  },
  family: (g) => {
    // Dad, Mom, the kid, Grandma.
    const head = (x: number, y: number, hair: string, shirt: string): void =>
      boxes(g, [
        [x, y, 6, 6, SKIN], [x, y - 1, 6, 2, hair], [x + 1, y + 3, 1, 1, INK], [x + 4, y + 3, 1, 1, INK],
        [x - 0.4, y + 6, 7, 23 - y - 6, shirt],
      ])
    head(1, 6, WOOD_DARK, BLUE)
    head(9, 7, '#d9863a', RED)
    head(16, 12, WOOD_DARK, YELLOW)
    head(23, 8, PAPER, '#a98bff')
    box(g, 24, 11, 1, 1, INK)
  },
  packing: (g) => {
    boxes(g, [
      [3, 15, 24, 9, WOOD], [3, 15, 24, 1, '#c98f5c'], [7, 15, 2, 9, WOOD_DARK], [21, 15, 2, 9, WOOD_DARK],
      [5, 8, 18, 7, RED], [5, 8, 18, 1, '#ff8a86'], [12, 8, 4, 7, RED_DARK], [12, 10, 4, 2, YELLOW],
      [10, 2, 10, 6, BLUE], [10, 2, 10, 1, '#9fd2ff'], [13, 0, 4, 1, INK], [12, 1, 1, 1, INK], [17, 1, 1, 1, INK],
    ])
  },
  storm: (g, t) => {
    for (const [x, y, r] of [[8, 9, 6], [15, 6, 6.4], [22, 9, 6]] as const) disc(g, x, y, r, '#5d6b78')
    for (const [x, y, r] of [[8, 7, 4], [15, 4, 4.4], [22, 7, 4]] as const) disc(g, x, y, r, '#8595a3')
    box(g, 4, 11, 23, 3, '#5d6b78')
    if (Math.floor(t * 7) % 5 !== 3) boxes(g, [
      [14, 13, 5, 3, YELLOW], [12, 15, 5, 3, YELLOW], [15, 17, 4, 2, YELLOW], [13, 19, 4, 2, YELLOW],
      [12, 21, 2, 3, YELLOW],
    ])
    for (const x of [6, 23]) box(g, x, 15 + (Math.floor(t * 12) % 4) * 2, 1, 3, BLUE)
  },
  wheel: (g) => {
    // A whole one on its edge, in its red rind.
    disc(g, 15, 12, 11.8, RED_DARK)
    disc(g, 14.5, 11.5, 11, RED)
    disc(g, 15, 12, 9, CHEESE_DARK)
    disc(g, 14.6, 11.6, 8.6, CHEESE)
    disc(g, 12, 8.6, 3.6, CHEESE_LIGHT)
    for (const [x, y, r] of [[18, 7.5, 2], [10, 14, 2.2], [17.5, 15.5, 2.8], [13, 9, 1.4], [21, 11.5, 1.2]] as const) disc(g, x, y, r, CHEESE_DARK)
  },
  mouse: (g, t) => {
    for (let i = 0; i < 9; i++) box(g, 21 + i, 22 - Math.round(Math.sin(i * 0.5 + t * 4) * 2 + i * 0.4), 2, 1, PINK)
    g.save()
    g.translate(0, 1)
    disc(g, 14, 16, 7.4, FUR)
    disc(g, 14, 18, 4.6, PAPER)
    mouse(g, 14, 14)
    g.restore()
  },
  balance: (g, t) => {
    // A plank on a ball, not falling off yet.
    const tip = Math.sin(t * 3.4) * 3
    disc(g, 15, 18, 5.6, RED)
    disc(g, 13.5, 16.5, 1.8, '#ff9a96')
    for (let i = -13; i <= 13; i++) box(g, 15 + i, 11 + Math.round((i / 13) * tip), 1, 2, i % 6 === 0 ? WOOD_DARK : WOOD)
    const y = 11 - Math.round((8 / 13) * tip)
    boxes(g, [[4, y - 6, 6, 6, CHEESE], [4, y - 6, 6, 1, CHEESE_LIGHT], [6, y - 4, 2, 2, CHEESE_DARK]])
    disc(g, 23, 8 + Math.round((8 / 13) * tip), 3.2, BLUE)
  },
  jump: (g, t) => {
    // A spring that cannot sit still.
    const u = (t * 1.6) % 1
    const h = Math.round(5 * (1 - outBack(span(u, 0, 0.45))) + 3 * span(u, 0.75, 1))
    const top = 5 + h
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 6
      const back = Math.cos(a) < 0
      box(g, 14 + Math.sin(a) * 8, 21 - (i / 60) * (20 - top), 3, 2, back ? STEEL_DARK : STEEL)
    }
    boxes(g, [[4, 22, 22, 2, STEEL_DARK], [4, top - 2, 22, 3, RED], [4, top - 2, 22, 1, '#ff8a86']])
  },
  heap: (g) => {
    // Everything anybody threw away, with a flag on it.
    for (let y = 0; y < 17; y++) box(g, 15 - (y + 2) * 0.86, 7 + y, (y + 2) * 1.72, 1, y % 4 === 3 ? '#4c5a55' : '#64746d')
    boxes(g, [
      [6, 19, 6, 4, WOOD], [6, 19, 6, 1, '#c98f5c'], [14, 20, 4, 3, RED], [20, 18, 5, 5, STEEL], [21, 19, 3, 2, INK],
      [11, 14, 5, 3, BLUE], [17, 13, 3, 3, YELLOW], [13, 9, 3, 3, ORANGE], [15, 0, 1, 8, PAPER], [16, 0, 6, 4, GREEN],
    ])
  },
  camera: (g, t) => {
    boxes(g, [
      [3, 7, 24, 14, '#3a474f'], [3, 7, 24, 2, '#5d6b78'], [6, 3, 8, 4, '#3a474f'], [21, 4, 4, 3, STEEL],
      [23, 10, 2, 2, Math.floor(t * 3) % 2 ? RED : RED_DARK],
    ])
    disc(g, 14, 14, 6, STEEL)
    disc(g, 14, 14, 4.8, INK)
    disc(g, 14, 14, 3.2, '#2b5f8a')
    box(g, 11, 11, 2, 2, PAPER)
  },
  sound: (g, t) => {
    const hop = Math.round(Math.abs(Math.sin(t * 6)) * 2)
    boxes(g, [
      [8, 3 - hop, 16, 4, YELLOW], [8, 3 - hop, 2, 15, YELLOW], [22, 3 - hop, 2, 15, YELLOW],
      [8, 6 - hop, 16, 1, YELLOW_DARK],
    ])
    disc(g, 6.5, 19 - hop, 3.8, YELLOW)
    disc(g, 20.5, 19 - hop, 3.8, YELLOW)
    disc(g, 5.5, 18 - hop, 1.4, CHEESE_LIGHT)
    disc(g, 19.5, 18 - hop, 1.4, CHEESE_LIGHT)
  },
  menus: (g, t) => {
    boxes(g, [
      [2, 2, 26, 14, BLUE], [2, 2, 26, 1, '#9fd2ff'], [2, 14, 26, 2, '#2c74c4'], [6, 16, 3, 8, WOOD],
      [21, 16, 3, 8, WOOD],
    ])
    // PLAY, as an arrow, since nobody reads.
    const on = Math.floor(t * 3) % 3 > 0 ? PAPER : YELLOW
    for (let i = 0; i < 8; i++) box(g, 12 + i, 5 + Math.round(i / 2), 1, 8 - Math.round(i / 2) * 2, on)
  },
}

/** A feature with no picture of its own: 1 box, grey, as is tradition. */
const crate: Draw = (g) =>
  boxes(g, [
    [5, 6, 20, 18, STEEL], [5, 6, 20, 2, PAPER], [5, 21, 20, 3, STEEL_DARK], [22, 8, 3, 13, STEEL_DARK],
    [9, 11, 3, 5, INK], [16, 11, 3, 5, INK],
  ])

export const thingOf = (feature: string): Draw => THINGS[feature] ?? crate
