import { atIn, hex, Sink, stamp, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { cutout, type P2 } from '../../places/plate/shape'
import { INK, measure, write } from '../../signs'
import { STUFF, type Body } from '../../types'

// A window, standing in the world: a yellow bar with its name and a cross, a sheet of glass one sees through a little, what it has to say, and its buttons. It is the pause's
// window called Trash (isle.css), as large as somebody wants it.
//
//   window(sink, frame, { title: 'Trash', text: ['The trash cannot be emptied.', '"mouse" is still in use.'], buttons: ['OK'], wide: 60, high: 26 })
//
// The frame's origin is its middle, x to the right as one reads, y up, z to whoever reads. `partsOf` says where its buttons are, `bodiesOf` makes it solid.

export interface WindowLook {
  /** Its name, in the bar. */
  title: string
  /** What it says, a line each; the first one is what it is about. */
  text: readonly string[]
  /** From right to left; the first is the one that means yes. */
  buttons: readonly string[]
  /** Metres. */
  wide: number
  high: number
  /** The button that is pressed now, by its name; `x` is the cross. */
  pressed?: string | null
  /** Its last line does not break and does not shrink: it goes on where the window ends. */
  runs?: boolean
  /** Without the sign of a warning before the text. */
  plain?: boolean
  /** Its sheet is of paper and not of glass: for one that stands before another. */
  thick?: boolean
}
/** Where something is in a window, from its middle to the right and up, and half its sides. In metres. */
export interface Part { u: number; v: number; a: number; b: number }

/** Everything is drawn ten units high, and set down as large as it shall be. */
const H = 10
const EDGE = 0.26, BAR = 1.75, ROUND = 0.62
const yellow = hex(0xffc93a), glass = hex(0xf6ecd8), paper = hex(0xfffaf0), white = hex(0xffffff), foot = hex(0xf7e7c3), shut = hex(0xef273a), wait = hex(0xffb300)
const { screen, pane } = STUFF

const oblong = (u: number, v: number, a: number, b: number, r: number, n = 5): P2[] => {
  const out: P2[] = []
  for (const [k, [x, y]] of ([[1, 1], [-1, 1], [-1, -1], [1, -1]] as const).entries()) for (let i = 0; i <= n; i++) {
    const w = ((k + i / n) * Math.PI) / 2
    out.push([u + x * (a - r) + Math.cos(w) * r, v + y * (b - r) + Math.sin(w) * r])
  }
  return out
}
/** Faces the reader, as cutout() wants it: +x to him. */
const FRONT: Frame = { o: [0, 0, 0], x: [0, 0, 1], y: [0, 1, 0], z: [-1, 0, 0] }
const at = (w: number): Frame => ({ ...FRONT, o: [0, 0, w] })
/** To write on. */
const on = (u: number, v: number, w: number): Frame => ({ o: [u, v, w], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] })

/** In units. */
function parts(look: WindowLook): Record<string, Part> {
  const W = (look.wide / look.high) * H, out: Record<string, Part> = {}
  out.x = { u: W / 2 - EDGE - 1.05, v: H / 2 - EDGE - BAR / 2, a: 0.62, b: 0.62 }
  let right = W / 2 - EDGE - 0.75
  for (const name of look.buttons) {
    const a = Math.max(1.75, measure(name, 0.95).w / 2 + 0.75)
    out[name] = { u: right - a, v: -H / 2 + EDGE + 1.45, a, b: 0.82 }
    right -= 2 * a + 0.6
  }
  return out
}
/** Where its buttons are, by their names; `x` is the cross. */
export function partsOf(look: WindowLook): Record<string, Part> {
  const k = look.high / H
  return Object.fromEntries(Object.entries(parts(look)).map(([name, { u, v, a, b }]) => [name, { u: u * k, v: v * k, a: a * k, b: b * k }]))
}

function button(s: Sink, { u, v, a, b }: Part, tint: RGB, down: boolean, r = 0.36): void {
  const sinks = down ? 0.13 : 0
  // It stands on its own dark edge, and pressed it goes down onto it.
  cutout(s, at(0.2), oblong(u, v - 0.17, a + 0.12, b + 0.12, r), { thick: 0.16, front: INK, edge: INK, stuff: screen, side: screen })
  cutout(s, at(down ? 0.27 : 0.34), oblong(u, v - sinks, a + 0.12, b + 0.12, r), { thick: 0.16, front: INK, edge: INK, stuff: screen, side: screen })
  cutout(s, at(down ? 0.37 : 0.46), oblong(u, v - sinks, a - 0.03, b - 0.03, r - 0.1), { thick: 0.12, front: tint, edge: INK, stuff: screen, side: screen })
}

/** A yellow triangle with rounded corners, and in it what everybody knows. */
function warning(s: Sink, u: number, v: number, r: number): void {
  const shape = (k: number): P2[] => [90, 210, 330].flatMap((c) => [-60, -20, 20, 60].map((d): P2 => {
    const [p, q] = [((c * Math.PI) / 180), (((c + d) * Math.PI) / 180)]
    return [u + Math.cos(p) * r * 0.86 + Math.cos(q) * k, v - r * 0.12 + Math.sin(p) * r * 0.86 + Math.sin(q) * k]
  }))
  cutout(s, at(0.2), shape(0.44), { thick: 0.16, front: INK, edge: INK, stuff: screen, side: screen })
  cutout(s, at(0.32), shape(0.2), { thick: 0.16, front: wait, edge: INK, stuff: screen, side: screen })
  cutout(s, at(0.46), oblong(u, v + r * 0.1, r * 0.115, r * 0.36, r * 0.1, 3), { thick: 0.1, front: INK, edge: INK, stuff: screen, side: screen })
  cutout(s, at(0.46), oblong(u, v - r * 0.52, r * 0.125, r * 0.125, r * 0.12, 3), { thick: 0.1, front: INK, edge: INK, stuff: screen, side: screen })
}

const GAP = 0.5
/** The words in it: where they begin, how high they are, and how much room there is. */
const PAGE = (look: WindowLook): { u: number; v: number; wide: number; first: number; more: number } => {
  const W = (look.wide / look.high) * H, u = -W / 2 + EDGE + (look.plain ? 1 : 4.3)
  return { u, v: H / 2 - EDGE - BAR - 0.72, wide: W / 2 - EDGE - 0.9 - u, first: 1.18, more: 1.02 }
}

function made(look: WindowLook): Sink {
  const s = new Sink(), W = (look.wide / look.high) * H, [a, b] = [W / 2, H / 2], { x, ...rest } = parts(look)
  // The frame is a hand thick, and its lower edge a little more: it is a thing.
  cutout(s, at(-0.1), oblong(0, 0, a, b, ROUND, 7), { thick: 0.62, front: INK, edge: INK, holes: [oblong(0, 0, a - EDGE, b - EDGE, ROUND - EDGE * 0.7, 7)], bevel: 0.08, lip: hex(0x4a3a52), stuff: screen, side: screen })
  // The sheet between it.
  const [low, high] = [-b + EDGE - 0.05, b - EDGE - BAR]
  const sheet = (v0: number, v1: number, w: number, tint: RGB, stuff: number): void =>
    s.quad([-a + EDGE - 0.05, v0, w], [a - EDGE + 0.05, v0, w], [a - EDGE + 0.05, v1, w], [-a + EDGE - 0.05, v1, w], [0, 0, 1], tint, stuff)
  sheet(low, high, 0, glass, look.thick ? screen : pane)
  sheet(high, b - EDGE + 0.05, 0.06, yellow, screen)
  sheet(high - 0.17, high, 0.09, INK, screen)
  const label = { high: 0.95, wobble: 0.35, fat: 0.72, colour: INK, stuff: screen }
  write(s, on(-a + EDGE + 0.85 + measure(look.title, label).w / 2, high + BAR / 2, 0.12), look.title, label)
  button(s, x!, look.pressed === 'x' ? shut : paper, look.pressed === 'x', 0.28)
  for (const k of [-1, 1]) {
    const c = Math.SQRT1_2 * 0.36, g: Frame = { o: [x!.u, x!.v - (look.pressed === 'x' ? 0.13 : 0), 0.55], x: [0.7071, 0.7071 * k, 0], y: [-0.7071 * k, 0.7071, 0], z: [0, 0, 1] }
    bar(s, g, c + 0.13, 0.085, look.pressed === 'x' ? white : INK)
  }
  Object.entries(rest).forEach(([name, p], i) => {
    const down = look.pressed === name
    button(s, p, i ? foot : yellow, down)
    write(s, on(p.u, p.v - (down ? 0.13 : 0), down ? 0.45 : 0.54), name, label)
  })
  if (!look.plain) warning(s, -a + EDGE + 2.35, high - 2.35, 1.6)
  const page = PAGE(look)
  let v = page.v
  look.text.forEach((line, i) => {
    const runs = look.runs && i === look.text.length - 1, size = i ? page.more : page.first
    const hand = { high: size, wobble: 0.35, fat: i ? 0.6 : 0.76, colour: INK, stuff: screen, middle: false, seed: 3 + i, ...(runs ? null : { wide: page.wide, lines: i ? 2 : 1 }) }
    const done = write(s, on(page.u, v, 0.1), line, hand)
    v -= done.h + GAP
  })
  return s
}
function bar(s: Sink, f: Frame, a: number, b: number, c: RGB): void {
  const p = (x: number, y: number): V3 => atIn(f, [x, y, 0])
  s.quad(p(-a, -b), p(a, -b), p(a, b), p(-a, b), f.z, c, screen)
}

const kept = new Map<string, Sink>()
export function window(sink: Sink, f: Frame, look: WindowLook): void {
  const key = JSON.stringify([look.title, look.text, look.buttons, (look.wide / look.high).toFixed(3), look.pressed, look.runs, look.plain, look.thick])
  let part = kept.get(key)
  if (!part) {
    if (kept.size > 16) kept.clear()
    kept.set(key, (part = made(look)))
  }
  stamp(sink, part, f, look.high / H)
}

/** Where the word stands in its last line, from its middle: for whoever wants to point at it. */
export function wordIn(look: WindowLook, line: number, word: string): Part {
  const k = look.high / H, page = PAGE(look)
  let v = page.v
  for (let i = 0; i < line; i++) v -= measure(look.text[i]!, { high: i ? page.more : page.first, wide: page.wide, lines: i ? 2 : 1, middle: false }).h + GAP
  const text = look.text[line]!, high = line ? page.more : page.first, from = text.indexOf(word)
  const before = from > 0 ? measure(text.slice(0, from), high).w : 0, wide = measure(word, high).w
  return { u: (page.u + before + wide / 2) * k, v: (v - high / 2) * k, a: (wide / 2) * k, b: (high / 2) * k }
}

/** Its frame, its glass and its buttons, for whoever rolls into it, onto its edge or its sill. */
export function bodiesOf(f: Frame, look: WindowLook): Body[] {
  const k = look.high / H, thick = 0.31 * k
  const slab = (u: number, v: number, a: number, b: number, w = 0): Body => ({ shape: 'box', f: { ...f, o: atIn(f, [u, v, w]) }, half: [a, b, thick], floor: 'glass' })
  return [slab(0, 0, look.wide / 2, look.high / 2), ...Object.values(partsOf(look)).map(({ u, v, a, b }) => slab(u, v, a, b, thick))]
}
