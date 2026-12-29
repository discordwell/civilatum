// Where a word may stand on the picture of Big Cheese: what it must not lie on, and the place where it hides the least.
import { ASKS } from './aside'
import { clamp } from './math'

export interface Box {
  x: number
  y: number
  w: number
  h: number
}
/** Where it is all drawn. */
export interface Room {
  w: number
  h: number
  /** Your face over it as it stands now, grown under a light or not: null with nobody in the chair. */
  face: Box | null
  /** Where viewers ask something, over your head, whether you are there or not. */
  asks: Box | null
  /** What else is written over the picture. */
  written: () => Box[]
}
/** The place over your head for what viewers ask. */
export const asksOver = (face: Box): Box => ({ ...face, y: face.y - ASKS * face.h, h: ASKS * face.h })

/**
 * What is written over an element, wherever on the page it comes from: the height, the keys, B, a clock, an answer. All of
 * it is marked data-cover, and measured, for each page has it somewhere else and most of it comes and goes.
 */
export function written(el: Element): Box[] {
  const { left, top } = el.getBoundingClientRect()
  return [...document.querySelectorAll('[data-cover]')].map((e) => {
    const r = e.getBoundingClientRect()
    return { x: r.left - left, y: r.top - top, w: r.width, h: r.height }
  })
}

/** Something that is to be seen, and how much it matters. */
export type Seen = readonly [box: Box, matters: number]
/** What a word takes of the picture, round its middle: all in all, and in pieces, for it stands crooked. */
export interface Shape {
  w: number
  h: number
  parts: readonly Box[]
}
export function crooked(w: number, h: number, turn: number): Shape {
  const a = (turn * Math.PI) / 180
  const [c, s] = [Math.cos(a), Math.sin(a)]
  const [high, wide] = [h * c + (w / 3) * Math.abs(s), (w / 3) * c + h * Math.abs(s)]
  const part = (i: number) => ({ x: (i * w * c) / 3 - wide / 2, y: (i * w * s) / 3 - high / 2, w: wide, h: high })
  return { w: w * c + h * Math.abs(s), h: h * c + w * Math.abs(s), parts: [-1, 0, 1].map(part) }
}

/** How much a word hides of all that with its middle there. */
function hides({ parts }: Shape, x: number, y: number, seen: readonly Seen[]) {
  let sum = 0
  for (const [b, matters] of seen) {
    const all = b.w * b.h || 1
    for (const p of parts) {
      const over =
        Math.max(0, Math.min(x + p.x + p.w, b.x + b.w) - Math.max(x + p.x, b.x)) *
        Math.max(0, Math.min(y + p.y + p.h, b.y + b.h) - Math.max(y + p.y, b.y))
      if (over) sum += (matters * over) / Math.min(p.w * p.h * parts.length, all)
    }
  }
  return sum
}

/** Your face, and what viewers ask over it. */
export const always = ({ face, asks }: Room): Seen[] => [face, asks].flatMap((b): Seen[] => (b ? [[b, 8]] : []))

/** The middle of a word so wide and high, moved until all of it is in the picture. */
export const inside = ({ x, y }: { x: number; y: number }, { w, h }: { w: number; h: number }, room: Room) => ({
  x: clamp(x, w / 2 + 6, Math.max(w / 2 + 6, room.w - w / 2 - 6)),
  y: clamp(y, h / 2 + 6, room.h - h / 2 - 6),
})

/** All over the picture, a step of so many pixels from one to the next. */
export function everywhere({ w, h }: Room, step = 36): [number, number][] {
  const [n, m] = [Math.ceil(w / step), Math.ceil(h / step)]
  return Array.from({ length: (n + 1) * (m + 1) }, (_, i) => [((i % (n + 1)) / n) * w, (Math.floor(i / (n + 1)) / m) * h])
}

/** A moment of a word's life: how far it has gone by then, and what is to be seen then. */
export interface Then {
  goes: { x: number; y: number }
  seen: readonly Seen[]
}

/**
 * Which of these places for the middle of a word hides the least for as long as it is there. `near`: the closer to this
 * the better, or else the earlier in the list. `now`: which of them it has, for it only changes if that is worth it.
 * With it comes how much it hides there: 0 is nothing, 1.5 a piece of the way ahead, 12 all of him.
 */
export function best(
  places: readonly [x: number, y: number][],
  shape: Shape,
  room: Room,
  life: readonly Then[],
  { now = -1, near }: { now?: number; near?: { x: number; y: number } } = {},
) {
  let least = Infinity
  let found = { x: 0, y: 0, i: 0, hides: 0 }
  places.forEach(([px, py], i) => {
    const at = inside({ x: px, y: py }, shape, room)
    const far = near ? (1.5 * Math.hypot(at.x - near.x, at.y - near.y)) / room.h : i === now ? -0.4 : i * 0.03
    let [sum, most] = [0, 0]
    for (const { goes, seen } of life) {
      const { x, y } = inside({ x: at.x + goes.x, y: at.y + goes.y }, shape, room)
      const k = hides(shape, x, y, seen)
      sum += k
      most = Math.max(most, k)
      if (far + most / 2 >= least) return
    }
    const cost = (sum / life.length + most) / 2
    if (far + cost < least) [least, found] = [far + cost, { ...at, i, hides: cost }]
  })
  return found
}
