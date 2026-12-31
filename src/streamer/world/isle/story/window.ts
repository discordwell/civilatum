import { atIn, clamp, hex, mix3, mul, Sink, stamp, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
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
  /** In place of the cross three round knobs at the left end of its bar, larger than that is high, so that they look out over its top: `x`, `-` and `+`. By isle/finale. */
  knobs?: boolean
  /** Down its right side runs the track of a scroll bar; the handle is whose it is who scrolls. By isle/finale. */
  track?: boolean
  /** The button somebody points at, by its name. */
  over?: string | null
  /** Each of its lines stays one, and is as much smaller. */
  single?: boolean
}
/** Where something is in a window, from its middle to the right and up, and half its sides. In metres. */
export interface Part { u: number; v: number; a: number; b: number }

/** Everything is drawn ten units high, and set down as large as it shall be. */
const H = 10
const EDGE = 0.26, BAR = 1.75, ROUND = 0.62
const yellow = hex(0xffc93a), glass = hex(0xf6ecd8), paper = hex(0xfffaf0), white = hex(0xffffff), foot = hex(0xf7e7c3), shut = hex(0xef273a), wait = hex(0xffb300)
const { screen, pane } = STUFF
/** The knobs: how large, how far apart, how far the first one is from the left edge, and by how much they are higher than the window. And how wide the track is. */
const KNOB = { r: 0.66, by: 1.45, from: 1.45, over: 0.086 }, TRACK = 0.95
const KNOBS = [['x', hex(0xff6b5e)], ['-', hex(0xfffaf0)], ['+', hex(0x5fd68a)]] as const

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
  if (look.knobs) KNOBS.forEach(([name], i) => { out[name] = { u: -W / 2 + KNOB.from + i * KNOB.by, v: H / 2 + KNOB.over - KNOB.r, a: KNOB.r, b: KNOB.r } })
  else out.x = { u: W / 2 - EDGE - 1.05, v: H / 2 - EDGE - BAR / 2, a: 0.62, b: 0.62 }
  let right = W / 2 - EDGE - 0.75 - (look.track ? TRACK : 0)
  for (const name of look.buttons) {
    const a = Math.max(1.75, measure(name, 0.95).w / 2 + 0.75)
    out[name] = { u: right - a, v: -H / 2 + EDGE + 1.45, a, b: 0.82 }
    right -= 2 * a + 0.6
  }
  return out
}
/** The track of its scroll bar: up to the top, past the bar with its name. */
export const trackOf = ({ wide, high }: WindowLook): Part => {
  const k = high / H, [low, top] = [-H / 2 + EDGE, H / 2 - EDGE]
  return { u: wide / 2 - (EDGE + TRACK / 2) * k, v: ((low + top) / 2) * k, a: (TRACK / 2) * k, b: ((top - low) / 2) * k }
}
/** Where its buttons are, by their names; `x` is the cross. */
export function partsOf(look: WindowLook): Record<string, Part> {
  const k = look.high / H
  return Object.fromEntries(Object.entries(parts(look)).map(([name, { u, v, a, b }]) => [name, { u: u * k, v: v * k, a: a * k, b: b * k }]))
}

/** Lighter at its upper edge and deeper at its lower one, as paper in the light of a window: large faces of one tone look like nothing. */
const shaded = (c: RGB, v: number, b: number) => (_: number, y: number): RGB => mix3(mul(c, 0.9), mix3(c, white, 0.3), clamp((y - v + b) / (2 * b)))

function button(s: Sink, { u, v, a, b }: Part, tint: RGB, down: boolean, r = 0.36): void {
  const sinks = down ? 0.13 : 0
  // It stands on its own dark edge, and pressed it goes down onto it.
  cutout(s, at(0.2), oblong(u, v - 0.17, a + 0.12, b + 0.12, r), { thick: 0.16, front: INK, edge: INK, stuff: screen, side: screen })
  cutout(s, at(down ? 0.27 : 0.34), oblong(u, v - sinks, a + 0.12, b + 0.12, r), { thick: 0.16, front: INK, edge: INK, stuff: screen, side: screen })
  cutout(s, at(down ? 0.37 : 0.46), oblong(u, v - sinks, a - 0.03, b - 0.03, r - 0.1), { thick: 0.12, front: shaded(tint, v - sinks, b), edge: INK, stuff: screen, side: screen })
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

/** The square cross at the right end of the bar. */
function cross(s: Sink, x: Part, down: boolean): void {
  button(s, x, down ? shut : paper, down, 0.28)
  for (const k of [-1, 1]) {
    const c = Math.SQRT1_2 * 0.36, g: Frame = { o: [x.u, x.v - (down ? 0.13 : 0), 0.55], x: [0.7071, 0.7071 * k, 0], y: [-0.7071 * k, 0.7071, 0], z: [0, 0, 1] }
    bar(s, g, c + 0.13, 0.085, down ? white : INK)
  }
}
/** Round, as thick as the frame and a little more, a sign on each. */
function knobs(s: Sink, at_: Record<string, Part>, pressed?: string | null): void {
  for (const [name, tint] of KNOBS) {
    const { u, v, a: r } = at_[name]!, down = pressed === name ? 0.12 : 0
    cutout(s, at(0.02), oblong(u, v, r, r, r - 0.001, 9), { thick: 0.88, front: INK, edge: INK, stuff: screen, side: screen })
    cutout(s, at(0.32 - down), oblong(u, v, r - 0.1, r - 0.1, r - 0.101, 9), { thick: 0.5, front: tint, edge: INK, bevel: 0.05, lip: white, stuff: screen, side: screen })
    const sign = (turned: number): void => {
      const [c, n] = [Math.cos(turned), Math.sin(turned)]
      bar(s, { o: [u, v - 0.02, 0.6 - down], x: [c, n, 0], y: [-n, c, 0], z: [0, 0, 1] }, 0.3, 0.075, INK)
    }
    if (name === 'x') [Math.PI / 4, -Math.PI / 4].forEach(sign)
    else (name === '+' ? [0, Math.PI / 2] : [0]).forEach(sign)
  }
}
/** Where the handle of a scroll bar goes up and down. */
function track(s: Sink, right: number, low: number, high: number): void {
  const [u, v, b] = [right - TRACK / 2, (low + high) / 2, (high - low) / 2]
  bar(s, on(u, v, 0.05), TRACK / 2, b, foot)
  bar(s, on(u - TRACK / 2, v, 0.09), 0.07, b, INK)
  for (const k of [-1, 1]) {
    const y = v + k * (b - 0.62)
    s.room(3)
    for (const [p, q] of k > 0 ? [[-0.22, -0.16], [0.22, -0.16], [0, 0.2]] : [[0.22, 0.16], [-0.22, 0.16], [0, -0.2]]) s.corner(u + p!, y + q!, 0.1, 0, 0, 1, INK, screen)
  }
}

const GAP = 0.38
/** The words in it: where they begin, how high they are, and how much room there is. */
const PAGE = (look: WindowLook): { u: number; v: number; wide: number; first: number; more: number } => {
  const W = (look.wide / look.high) * H, u = -W / 2 + EDGE + (look.plain ? 1 : 4.3)
  return { u, v: H / 2 - EDGE - BAR - 0.56, wide: W / 2 - EDGE - 0.9 - (look.track ? TRACK : 0) - u, first: 1.18, more: 0.99 }
}
/** How line `i` is written. One that is too long goes on in a second line, and never breaks in a name or between a number and its thing. */
function written(look: WindowLook, i: number): { text: string; hand: { high: number; wide?: number; lines?: number; middle: false } } {
  const page = PAGE(look), text = look.text[i]!, high = i ? page.more : page.first
  if (look.runs && i === look.text.length - 1) return { text, hand: { high, middle: false } }
  const hand = { high, wide: page.wide, lines: i && !look.single ? 2 : 1, middle: false as const }, wide = (t: string): number => measure(t, high).w
  if (hand.lines < 2 || wide(text) <= page.wide) return { text, hand }
  const ways = [...text.matchAll(/ (?=(?:[^"]*"[^"]*")*[^"]*$)/g)].map((m) => m.index).filter((at) => !/\d$/.test(text.slice(0, at))).map((at) => [text.slice(0, at), text.slice(at + 1)] as const)
  const [best] = ways.sort((a, b) => Math.max(...a.map(wide)) - Math.max(...b.map(wide)))
  return { text: best?.join('\n') ?? text, hand }
}

function made(look: WindowLook): Sink {
  const s = new Sink(), W = (look.wide / look.high) * H, [a, b] = [W / 2, H / 2], all = parts(look)
  // The frame is a hand thick, and its lower edge a little more: it is a thing.
  cutout(s, at(-0.1), oblong(0, 0, a, b, ROUND, 7), { thick: 0.62, front: INK, edge: INK, holes: [oblong(0, 0, a - EDGE, b - EDGE, ROUND - EDGE * 0.7, 7)], bevel: 0.08, lip: hex(0x4a3a52), stuff: screen, side: screen })
  // The sheet between it.
  const [low, high] = [-b + EDGE - 0.05, b - EDGE - BAR]
  const sheet = (v0: number, v1: number, w: number, tint: RGB, stuff: number): void =>
    s.quad([-a + EDGE - 0.05, v0, w], [a - EDGE + 0.05, v0, w], [a - EDGE + 0.05, v1, w], [-a + EDGE - 0.05, v1, w], [0, 0, 1], tint, stuff)
  sheet(low, high, 0, glass, look.thick ? screen : pane)
  const tone = shaded(yellow, (high + b - EDGE) / 2, (b - EDGE - high) / 2)
  s.room(6)
  for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]] as const) {
    const v = y ? b - EDGE + 0.05 : high
    s.corner(x * (a - EDGE + 0.05), v, 0.06, 0, 0, 1, tone(0, v), screen)
  }
  sheet(high - 0.17, high, 0.09, INK, screen)
  const label = { high: 0.95, wobble: 0.35, fat: 0.72, colour: INK, stuff: screen }
  const name = -a + (look.knobs ? KNOB.from + 2 * KNOB.by + KNOB.r + 0.7 : EDGE + 0.85)
  write(s, on(name + measure(look.title, label).w / 2, high + BAR / 2, 0.12), look.title, label)
  if (look.track) track(s, a - EDGE, low, b - EDGE)
  if (look.knobs) knobs(s, all, look.pressed)
  else cross(s, all.x!, look.pressed === 'x')
  look.buttons.forEach((name, i) => {
    const p = all[name]!, down = look.pressed === name
    const over = look.over === name, tint = i ? foot : yellow
    // Whoever is pointed at comes towards one.
    button(s, over ? { ...p, a: p.a + 0.13, b: p.b + 0.1 } : p, over ? mix3(tint, white, 0.45) : tint, down)
    write(s, on(p.u, p.v - (down ? 0.13 : 0), down ? 0.45 : 0.54), name, label)
  })
  if (!look.plain) warning(s, -a + EDGE + 2.35, high - 2.35, 1.6)
  const page = PAGE(look)
  let v = page.v
  look.text.forEach((_, i) => {
    const { text, hand } = written(look, i)
    const how = { ...hand, wobble: 0.35, fat: i ? 0.6 : 0.76, colour: INK, stuff: screen, seed: 3 + i }
    // What runs out over the frame has the night behind it and no sheet: a pale line round each letter.
    if (look.runs && i === look.text.length - 1) write(s, on(page.u, v, 0.05), text, { ...how, fat: 1.25, colour: white })
    v -= write(s, on(page.u, v, 0.1), text, how).h + GAP
  })
  return s
}
function bar(s: Sink, f: Frame, a: number, b: number, c: RGB): void {
  const p = (x: number, y: number): V3 => atIn(f, [x, y, 0])
  s.quad(p(-a, -b), p(a, -b), p(a, b), p(-a, b), f.z, c, screen)
}

const kept = new Map<string, Sink>()
export function window(sink: Sink, f: Frame, look: WindowLook): void {
  const key = JSON.stringify([look.title, look.text, look.buttons, (look.wide / look.high).toFixed(3), look.pressed, look.runs, look.plain, look.thick, look.knobs, look.track, look.over, look.single])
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
  for (let i = 0; i < line; i++) {
    const { text, hand } = written(look, i)
    v -= measure(text, hand).h + GAP
  }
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
